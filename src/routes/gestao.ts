import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { AppDeps } from '../server.js';
import { requireRole } from '../auth.js';
import { audit } from '../audit.js';
import { getSettings } from '../settings.js';
import { apagarCupomVip, sincronizarPedidos } from '../clube.js';

/**
 * Área administrativa da Jessica (página /gestao, pedido em 10/12/2026):
 * clientes com nome e WhatsApp, ativar/desativar o VIP, ver indicações e ver as membros VIP.
 * Ativar aqui é uma liberação MANUAL feita pela equipe (provider 'manual'): não registra pagamento.
 */
const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(s);

export async function gestaoRoutes(app: FastifyInstance, deps: AppDeps) {
  const { db } = deps;
  const soAdmin = { preHandler: requireRole('admin') };
  const actor = (req: FastifyRequest) => ({ actorUserId: req.user!.id, ip: req.ip });

  app.get<{ Querystring: { busca?: string; filtro?: string } }>('/api/gestao/clientes', soAdmin, async (req) => {
    const busca = String(req.query.busca ?? '').trim().slice(0, 80);
    const dig = busca.replace(/\D/g, '');
    const soVip = req.query.filtro === 'vip';
    const r = await db.query<any>(
      `select u.id, u.name, u.phone, u.created_at,
              s.status as vip_status, s.provider as vip_origem, s.current_period_end as vip_ate,
              (select count(*)::int from users x where x.referred_by = u.id and x.deleted_at is null) as indicou,
              ind.name as indicada_por
         from users u
         left join lateral (
           select status, provider, current_period_end from subscriptions
            where user_id = u.id and status in ('pendente', 'ativa', 'inadimplente')
            order by created_at desc limit 1) s on true
         left join users ind on ind.id = u.referred_by
        where u.role = 'cliente' and u.deleted_at is null
          and ($1 = '' or u.name ilike '%' || $1 || '%' or ($2 <> '' and u.phone like '%' || $2 || '%'))
          and (not $3 or (s.status = 'ativa' and s.current_period_end > now()))
        order by u.created_at desc limit 500`,
      [busca, dig.length >= 4 ? dig : '', soVip],
    );
    const n = await db.query<{ total: number; vip: number }>(
      `select (select count(*)::int from users where role = 'cliente' and deleted_at is null) as total,
              (select count(distinct s.user_id)::int from subscriptions s join users u on u.id = s.user_id
                where s.status = 'ativa' and s.current_period_end > now() and u.deleted_at is null) as vip`,
    );
    const { nuvemshop_sync_at } = await getSettings(db, ['nuvemshop_sync_at']);
    return {
      nuvemshop: { conectada: !!deps.nuvemshop, ultimaSincronizacao: nuvemshop_sync_at ?? null },
      total: n.rows[0]!.total,
      vip: n.rows[0]!.vip,
      clientes: r.rows.map((c) => ({
        id: c.id,
        nome: c.name,
        whatsapp: c.phone,
        desde: c.created_at,
        vip: c.vip_status === 'ativa' && c.vip_ate && new Date(c.vip_ate) > new Date()
          ? { ate: c.vip_ate, manual: c.vip_origem === 'manual' }
          : null,
        indicou: c.indicou,
        indicadaPor: c.indicada_por ?? null,
      })),
    };
  });

  const ativarBody = z.object({ meses: z.coerce.number().int().min(1).max(12) });

  app.post<{ Params: { id: string } }>('/api/gestao/clientes/:id/vip', soAdmin, async (req, reply) => {
    const p = ativarBody.safeParse(req.body ?? {});
    if (!p.success || !isUuid(req.params.id)) return reply.code(400).send({ erro: 'Escolha de 1 a 12 meses.' });
    const { vip_price_cents } = await getSettings(db, ['vip_price_cents']);
    const res = await db.tx(async (t) => {
      const u = await t.query(`select 1 from users where id = $1 and role = 'cliente' and deleted_at is null`, [req.params.id]);
      if (!u.rows.length) return 'nao_existe' as const;
      // Assinatura vencida que ficou como "ativa" é encerrada antes de abrir outra.
      await t.query(`update subscriptions set status = 'encerrada', updated_at = now() where user_id = $1 and status = 'ativa' and current_period_end <= now()`, [req.params.id]);
      const viva = await t.query(`select 1 from subscriptions where user_id = $1 and status in ('pendente', 'ativa', 'inadimplente')`, [req.params.id]);
      if (viva.rows.length) return 'ja_vip' as const;
      const s = await t.query<{ id: string; current_period_end: string }>(
        `insert into subscriptions (user_id, provider, status, amount_cents, current_period_end)
         values ($1, 'manual', 'ativa', $2, now() + make_interval(months => $3)) returning id, current_period_end`,
        [req.params.id, Number(vip_price_cents) || 1490, p.data.meses],
      );
      await audit(t, { ...actor(req), action: 'vip.ativar_manual', entity: 'subscriptions', entityId: s.rows[0]!.id, after: { user_id: req.params.id, meses: p.data.meses } });
      return s.rows[0]!;
    });
    if (res === 'nao_existe') return reply.code(404).send({ erro: 'Cliente não encontrada.' });
    if (res === 'ja_vip') return reply.code(409).send({ erro: 'Esta cliente já é VIP.' });
    return { ok: true, ate: res.current_period_end };
  });

  app.delete<{ Params: { id: string } }>('/api/gestao/clientes/:id/vip', soAdmin, async (req, reply) => {
    if (!isUuid(req.params.id)) return reply.code(404).send({ erro: 'Cliente não encontrada.' });
    const res = await db.tx(async (t) => {
      const s = await t.query<{ id: string; provider: string }>(
        `select id, provider from subscriptions where user_id = $1 and status in ('pendente', 'ativa', 'inadimplente') for update`, [req.params.id]);
      const viva = s.rows[0];
      if (!viva) return 'nao_vip' as const;
      // Assinatura paga precisa ser cancelada no provedor de pagamento, senão a cobrança continua.
      if (viva.provider !== 'manual') return 'paga' as const;
      await t.query(`update subscriptions set status = 'cancelada', canceled_at = now(), current_period_end = least(current_period_end, now()), updated_at = now() where id = $1`, [viva.id]);
      await audit(t, { ...actor(req), action: 'vip.desativar_manual', entity: 'subscriptions', entityId: viva.id, after: { user_id: req.params.id } });
      return 'ok' as const;
    });
    if (res === 'nao_vip') return reply.code(409).send({ erro: 'Esta cliente não é VIP.' });
    if (res === 'paga') return reply.code(409).send({ erro: 'Esta assinatura é paga. Cancele no provedor de pagamento para parar a cobrança.' });
    await apagarCupomVip(db, deps.nuvemshop ?? null, req.params.id);
    return { ok: true };
  });

  app.post('/api/gestao/nuvemshop/sincronizar', { ...soAdmin, config: { rateLimit: { max: 6, timeWindow: '10 minutes' } } }, async (req, reply) => {
    if (!deps.nuvemshop) return reply.code(409).send({ erro: 'A Nuvemshop ainda não está conectada.' });
    try {
      return await sincronizarPedidos(db, deps.nuvemshop);
    } catch (e) {
      req.log.warn({ err: String(e) }, 'sincronização manual falhou');
      return reply.code(502).send({ erro: 'A Nuvemshop não respondeu. Tente de novo em alguns minutos.' });
    }
  });

  app.get<{ Params: { id: string } }>('/api/gestao/clientes/:id/indicacoes', soAdmin, async (req, reply) => {
    if (!isUuid(req.params.id)) return reply.code(404).send({ erro: 'Cliente não encontrada.' });
    const u = await db.query<{ name: string }>(`select name from users where id = $1 and role = 'cliente' and deleted_at is null`, [req.params.id]);
    if (!u.rows.length) return reply.code(404).send({ erro: 'Cliente não encontrada.' });
    const pessoas = await db.query<any>(
      `select name, phone, created_at from users where referred_by = $1 and deleted_at is null order by created_at desc limit 500`, [req.params.id]);
    const comissoes = await db.query<any>(
      `select r.amount_cents, r.status, r.release_at, r.created_at, x.name as indicada
         from referrals r left join users x on x.id = r.referred_user_id
        where r.referrer_id = $1 order by r.created_at desc limit 500`, [req.params.id]);
    return {
      nome: u.rows[0]!.name,
      pessoas: pessoas.rows.map((p) => ({ nome: p.name, whatsapp: p.phone, desde: p.created_at })),
      comissoes: comissoes.rows.map((c) => ({ valorCentavos: c.amount_cents, status: c.status, liberaEm: c.release_at, em: c.created_at, indicada: c.indicada })),
    };
  });
}
