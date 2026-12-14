import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { AppDeps } from '../server.js';
import { requireRole } from '../auth.js';
import { audit } from '../audit.js';
import { getSettings } from '../settings.js';
import { apagarCupomVip, sincronizarPedidos } from '../clube.js';
import { marcarSaquePago, recusarSaque } from '../saque.js';
import { avisarTodos } from '../push.js';
import { hashPassword } from '../security.js';
import { normalizePhone } from '../util.js';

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
      `select u.id, u.name, u.phone, u.created_at, u.app_instalado_em,
              exists (select 1 from push_assinaturas pa where pa.user_id = u.id) as notificacoes,
              s.status as vip_status, s.provider as vip_origem, s.current_period_end as vip_ate,
              (select count(*)::int from users x where x.referred_by = u.id and x.deleted_at is null) as indicou,
              ind.name as indicada_por,
              (select a.tela from acessos a where a.user_id = u.id order by a.created_at desc limit 1) as ultima_tela,
              (select a.created_at from acessos a where a.user_id = u.id order by a.created_at desc limit 1) as ultimo_acesso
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
    const n = await db.query<{ total: number; vip: number; instalados: number; com_notificacao: number; aparelhos: number }>(
      `select (select count(*)::int from users where role = 'cliente' and deleted_at is null) as total,
              (select count(*)::int from users where role = 'cliente' and deleted_at is null and app_instalado_em is not null) as instalados,
              (select count(distinct user_id)::int from push_assinaturas where user_id is not null) as com_notificacao,
              (select count(*)::int from push_assinaturas) as aparelhos,
              (select count(distinct s.user_id)::int from subscriptions s join users u on u.id = s.user_id
                where s.status = 'ativa' and s.current_period_end > now() and u.deleted_at is null) as vip`,
    );
    const { nuvemshop_sync_at } = await getSettings(db, ['nuvemshop_sync_at']);
    return {
      nuvemshop: { conectada: !!deps.nuvemshop, ultimaSincronizacao: nuvemshop_sync_at ?? null },
      total: n.rows[0]!.total,
      vip: n.rows[0]!.vip,
      instalados: n.rows[0]!.instalados,
      comNotificacao: n.rows[0]!.com_notificacao,
      aparelhos: n.rows[0]!.aparelhos,
      clientes: r.rows.map((c) => ({
        id: c.id,
        nome: c.name,
        whatsapp: c.phone,
        desde: c.created_at,
        vip: c.vip_status === 'ativa' && c.vip_ate && new Date(c.vip_ate) > new Date()
          ? { ate: c.vip_ate, manual: c.vip_origem === 'manual' }
          : null,
        appInstalado: c.app_instalado_em ?? null,
        notificacoes: !!c.notificacoes,
        indicou: c.indicou,
        indicadaPor: c.indicada_por ?? null,
        ultimaTela: c.ultima_tela ?? null,
        ultimoAcesso: c.ultimo_acesso ?? null,
      })),
    };
  });


  // Adicionar cliente na mão (pedido da Jessica, 13/12/2026): senha provisória,
  // ela troca na primeira entrada.
  app.post('/api/gestao/clientes', soAdmin, async (req, reply) => {
    const p = z.object({ nome: z.string().trim().min(2).max(120), whatsapp: z.string().min(8).max(30), senha: z.string().min(6).max(200) }).safeParse(req.body);
    if (!p.success) return reply.code(400).send({ erro: 'Preencha nome, WhatsApp e uma senha de pelo menos 6 letras/números.' });
    const zap = normalizePhone(p.data.whatsapp);
    if (!zap) return reply.code(400).send({ erro: 'WhatsApp inválido. Confira o DDD e o número.' });
    const id = await db.query<{ id: string }>(
      `insert into users (name, phone, password_hash, role, must_change_password, terms_accepted_at, privacy_accepted_at)
       values ($1, $2, $3, 'cliente', true, now(), now()) on conflict do nothing returning id`,
      [p.data.nome, zap, await hashPassword(p.data.senha)],
    ).then((r) => r.rows[0]?.id);
    if (!id) return reply.code(409).send({ erro: 'Este WhatsApp já tem cadastro no Clube.' });
    await audit(db, { ...actor(req), action: 'cliente.adicionar', entity: 'users', entityId: id, after: { nome: p.data.nome } });
    return { ok: true, id };
  });

  // Excluir cliente (pedido da Jessica, 13/12/2026): some da lista e não entra mais.
  app.delete<{ Params: { id: string } }>('/api/gestao/clientes/:id', soAdmin, async (req, reply) => {
    if (!isUuid(req.params.id) || req.params.id === req.user!.id) return reply.code(400).send({ erro: 'Cliente inválida.' });
    const r = await db.tx(async (t) => {
      const u = await t.query(`update users set deleted_at = now(), updated_at = now() where id = $1 and role = 'cliente' and deleted_at is null returning name`, [req.params.id]);
      if (!u.rows.length) return null;
      await t.query('delete from sessions where user_id = $1', [req.params.id]).catch(() => {});
      await audit(t, { ...actor(req), action: 'cliente.excluir', entity: 'users', entityId: req.params.id, after: { nome: u.rows[0].name } });
      return u.rows[0].name as string;
    });
    if (!r) return reply.code(404).send({ erro: 'Cliente não encontrada.' });
    return { ok: true, nome: r };
  });

  app.get<{ Params: { id: string } }>('/api/gestao/clientes/:id/acessos', soAdmin, async (req, reply) => {
    if (!isUuid(req.params.id)) return reply.code(404).send({ erro: 'Cliente não encontrada.' });
    const u = await db.query<{ name: string }>('select name from users where id = $1', [req.params.id]);
    if (!u.rows.length) return reply.code(404).send({ erro: 'Cliente não encontrada.' });
    const r = await db.query<{ tela: string; caminho: string; created_at: string }>(
      'select tela, caminho, created_at from acessos where user_id = $1 order by created_at desc limit 50', [req.params.id]);
    return { nome: u.rows[0]!.name, acessos: r.rows.map((a) => ({ tela: a.tela, caminho: a.caminho, em: a.created_at })) };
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

  // Promoção/novidade pra todo mundo que ativou as notificações.
  app.post('/api/gestao/notificacoes/enviar', { ...soAdmin, config: { rateLimit: { max: 10, timeWindow: '1 hour' } } }, async (req, reply) => {
    const p = z.object({
      titulo: z.string().trim().min(3).max(45),
      texto: z.string().trim().min(3).max(110),
      url: z.string().trim().max(300).optional(),
    }).safeParse(req.body);
    if (!p.success) return reply.code(400).send({ erro: 'Título até 45 letras e texto até 110, pra não cortar no celular da cliente.' });
    const url = p.data.url && (p.data.url.startsWith('/') || p.data.url.startsWith('https://')) ? p.data.url : '/';
    const publico = (req.body as any)?.publico;
    const filtro = publico==='vip' ? `and exists(select 1 from subscriptions s where s.user_id=u.id and s.status='ativa' and s.current_period_end>now())` : publico==='gratis' ? `and not exists(select 1 from subscriptions s where s.user_id=u.id and s.status='ativa' and s.current_period_end>now())` : '';
    const clientes = await db.query<{id:string}>(`select u.id from users u where u.role='cliente' and u.deleted_at is null ${filtro}`);
    for (const cl of clientes.rows) await db.query(`insert into notificacoes(user_id,categoria,titulo,texto,url) values($1,'ofertas',$2,$3,$4)`,[cl.id,p.data.titulo,p.data.texto,url]);
    const enviados = await avisarTodos(db, deps.env, { titulo: p.data.titulo, texto: p.data.texto, url });
    await audit(db, { ...actor(req), action: 'notificacao.enviar', entity: 'push_assinaturas', after: { titulo: p.data.titulo, enviados } });
    return { ok: true, enviados };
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

  // ───── Saques por Pix ─────
  app.get<{ Querystring: { status?: string } }>('/api/gestao/saques', soAdmin, async (req) => {
    const abertos = req.query.status !== 'todos';
    const { payout_days } = await getSettings(db, ['payout_days']);
    const dias = Number(payout_days) || 5;
    const r = await db.query<any>(
      `select p.id, p.amount_cents, p.pix_key_type, p.pix_key, p.holder_name, p.status, p.admin_note, p.created_at, p.paid_at,
              u.name, u.phone
         from payout_requests p join users u on u.id = p.user_id
        where (not $1 or p.status in ('solicitado', 'aprovado'))
        order by p.created_at ${abertos ? 'asc' : 'desc'} limit 300`, [abertos]);
    return {
      prazoDias: dias,
      saques: r.rows.map((x) => ({
        id: x.id, cliente: x.name, whatsapp: x.phone, valorCentavos: x.amount_cents,
        tipoPix: x.pix_key_type, chavePix: x.pix_key, titular: x.holder_name,
        status: x.status, motivo: x.admin_note, pedidoEm: x.created_at, pagoEm: x.paid_at,
        prazo: new Date(new Date(x.created_at).getTime() + dias * 86400000).toISOString(),
      })),
    };
  });

  app.post<{ Params: { id: string } }>('/api/gestao/saques/:id/pago', soAdmin, async (req, reply) => {
    if (!isUuid(req.params.id)) return reply.code(404).send({ erro: 'Saque não encontrado.' });
    const ok = await db.tx(async (t) => {
      const feito = await marcarSaquePago(t, req.params.id, req.user!.id);
      if (feito) await audit(t, { ...actor(req), action: 'saque.pago', entity: 'payout_requests', entityId: req.params.id });
      return feito;
    });
    if (!ok) return reply.code(409).send({ erro: 'Este saque já foi resolvido.' });
    return { ok: true };
  });

  app.post<{ Params: { id: string } }>('/api/gestao/saques/:id/recusar', soAdmin, async (req, reply) => {
    const p = z.object({ motivo: z.string().trim().min(3, 'Escreva o motivo para a cliente.').max(300) }).safeParse(req.body ?? {});
    if (!p.success) return reply.code(400).send({ erro: p.error.issues[0]!.message });
    if (!isUuid(req.params.id)) return reply.code(404).send({ erro: 'Saque não encontrado.' });
    const ok = await db.tx(async (t) => {
      const feito = await recusarSaque(t, req.params.id, req.user!.id, p.data.motivo);
      if (feito) await audit(t, { ...actor(req), action: 'saque.recusado', entity: 'payout_requests', entityId: req.params.id, reason: p.data.motivo });
      return feito;
    });
    if (!ok) return reply.code(409).send({ erro: 'Este saque já foi resolvido.' });
    return { ok: true };
  });
}
