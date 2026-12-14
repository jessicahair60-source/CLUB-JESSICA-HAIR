import type { Db } from './db.js';
import type { Nuvemshop, PedidoLoja } from './nuvemshop.js';
import { getSettings } from './settings.js';
import { randomCode } from './security.js';
import { normalizePhone } from './util.js';

/** Fim do VIP em vigor da cliente, ou null. */
export async function vipAte(db: Db, userId: string): Promise<Date | null> {
  const r = await db.query<{ ate: string }>(
    `select current_period_end as ate from subscriptions
      where user_id = $1 and status in ('ativa', 'cancelada') and current_period_end > now() order by current_period_end desc limit 1`, [userId]);
  return r.rows[0] ? new Date(r.rows[0].ate) : null;
}
// Assinatura cancelada continua valendo até o fim do período já pago (estorno e cancelamento pela equipe encerram na hora).

/** Usos do cupom VIP no mês. 0 = sem limite (decisão da Jessica em 13/12/2026: R$ 10 em todo pedido). */
export function usosCupomMes(v: unknown): number {
  if (v === 0 || v === '0') return 0;
  return Number(v) || 2;
}

/**
 * Cartão fidelidade: quando a assinatura termina, os pontos ficam guardados por loyalty_grace_days (hoje 90) dias.
 * Se ela voltar a ser VIP nesse prazo, continua de onde parou; depois disso, os pontos do cartão aberto são zerados.
 */
export async function expirarPontosFidelidade(db: Db, userId: string, agora = new Date()): Promise<number> {
  if (await vipAte(db, userId)) return 0;
  const fim = (await db.query<{ fim: string | null }>('select max(current_period_end) as fim from subscriptions where user_id = $1', [userId])).rows[0]?.fim;
  if (!fim) return 0;
  const s = await getSettings(db, ['loyalty_grace_days']);
  const dias = Math.max(0, Number(s.loyalty_grace_days ?? 90) || 0);
  if (new Date(fim).getTime() + dias * 86400000 > agora.getTime()) return 0;
  const r = await db.query(
    `update loyalty_stamps set status = 'removido', removed_reason = $2
      where user_id = $1 and status = 'valido' and cycle_id in (select id from loyalty_cycles where user_id = $1 and completed_at is null)`,
    [userId, `assinatura encerrada há mais de ${dias} dias`]);
  return r.rowCount ?? 0;
}

/** Código de indicação da cliente (criado na primeira vez). */
export async function codigoIndicacao(db: Db, userId: string): Promise<string> {
  for (let i = 0; i < 5; i++) {
    const atual = (await db.query<{ referral_code: string | null }>('select referral_code from users where id = $1', [userId])).rows[0]?.referral_code;
    if (atual) return atual;
    await db.query(`update users set referral_code = $2 where id = $1 and referral_code is null
                     and not exists (select 1 from users where referral_code = $2)`, [userId, randomCode(6)]);
  }
  throw new Error('não foi possível criar o código de indicação');
}

/** Mês corrente no horário de Brasília (AAAA-MM) e o último dia dele. */
function mesBrasilia(agora: Date): { mes: string; fim: Date } {
  const br = new Date(agora.getTime() - 3 * 3600000);
  const ano = br.getUTCFullYear();
  const m = br.getUTCMonth();
  return { mes: `${ano}-${String(m + 1).padStart(2, '0')}`, fim: new Date(Date.UTC(ano, m + 1, 0, 12)) };
}

/**
 * Cupom VIP pessoal na Nuvemshop: R$ de desconto, no máximo vip_kits_per_month usos, válido até o fim do mês
 * (ou do VIP, o que vier antes). Na virada do mês, o cupom antigo é apagado e um novo é criado.
 */
export async function cupomVip(db: Db, ns: Nuvemshop, userId: string, agora = new Date()): Promise<string | null> {
  const ate = await vipAte(db, userId);
  if (!ate) return null;
  const { mes, fim } = mesBrasilia(agora);
  const u = (await db.query<{ vip_coupon_code: string | null; vip_coupon_id: string | null; vip_coupon_month: string | null }>(
    'select vip_coupon_code, vip_coupon_id, vip_coupon_month from users where id = $1', [userId])).rows[0];
  if (u?.vip_coupon_code && u.vip_coupon_month === mes) return u.vip_coupon_code;
  if (u?.vip_coupon_id) await ns.apagarCupom(u.vip_coupon_id).catch(() => {});
  const s = await getSettings(db, ['vip_discount_cents', 'vip_kits_per_month']);
  const codigo = 'VIP' + randomCode(7);
  const id = await ns.criarCupom(codigo, Number(s.vip_discount_cents) || 1000, ate < fim ? ate : fim, usosCupomMes(s.vip_kits_per_month));
  await db.query('update users set vip_coupon_code = $2, vip_coupon_id = $3, vip_coupon_month = $4 where id = $1', [userId, codigo, id, mes]);
  return codigo;
}

/**
 * Cupom do app: toda cliente logada ganha percentual OFF (settings app_coupon_percent,
 * hoje 10%) com código pessoal de 1 uso, válido por app_coupon_days dias (hoje 7).
 * Ao expirar — ou se a Jessica trocar o percentual — o antigo é apagado e nasce outro,
 * então cada entrada no app já encontra um cupom válido para aplicar na loja.
 */
export async function cupomApp(db: Db, ns: Nuvemshop, userId: string, agora = new Date()): Promise<{ codigo: string; percentual: number; expiraEm: Date } | null> {
  const s = await getSettings(db, ['app_coupon_percent', 'app_coupon_days']);
  const percentual = Math.min(90, Math.max(0, Number(s.app_coupon_percent ?? 10) || 0));
  if (!percentual) return null;
  const dias = Math.max(1, Number(s.app_coupon_days) || 7);
  const u = (await db.query<{ app_coupon_code: string | null; app_coupon_id: string | null; app_coupon_percent: number | null; app_coupon_expires_at: string | null }>(
    'select app_coupon_code, app_coupon_id, app_coupon_percent, app_coupon_expires_at from users where id = $1', [userId])).rows[0];
  const expira = u?.app_coupon_expires_at ? new Date(u.app_coupon_expires_at) : null;
  if (u?.app_coupon_code && u.app_coupon_percent === percentual && expira && expira > agora) {
    return { codigo: u.app_coupon_code, percentual, expiraEm: expira };
  }
  if (u?.app_coupon_id) await ns.apagarCupom(u.app_coupon_id).catch(() => {});
  const fim = new Date(agora.getTime() + dias * 86400000);
  const codigo = 'CLUBE' + randomCode(6);
  const id = await ns.criarCupomPercentual(codigo, percentual, fim);
  await db.query('update users set app_coupon_code = $2, app_coupon_id = $3, app_coupon_percent = $4, app_coupon_expires_at = $5 where id = $1',
    [userId, codigo, id, percentual, fim.toISOString()]);
  return { codigo, percentual, expiraEm: fim };
}

/** Recompensa do cartão fidelidade completo: cupom pessoal de % OFF, 1 uso, válido por 90 dias. */
export async function cupomRecompensa(db: Db, ns: Nuvemshop, userId: string): Promise<{ codigo: string; percentual: number } | null> {
  const ciclo = (await db.query<{ id: string; reward_coupon_code: string | null }>(
    `select id, reward_coupon_code from loyalty_cycles where user_id = $1 and reward_status = 'disponivel' order by completed_at limit 1`, [userId])).rows[0];
  if (!ciclo) return null;
  const s = await getSettings(db, ['loyalty_discount_percent']);
  const percentual = Number(s.loyalty_discount_percent) || 50;
  if (ciclo.reward_coupon_code) return { codigo: ciclo.reward_coupon_code, percentual };
  const codigo = 'FIDELIDADE' + randomCode(6);
  const fim = new Date(Date.now() + 90 * 86400000);
  const id = await ns.criarCupomPercentual(codigo, percentual, fim);
  await db.query('update loyalty_cycles set reward_coupon_code = $2, reward_coupon_id = $3 where id = $1', [ciclo.id, codigo, id]);
  return { codigo, percentual };
}

/** Apaga o cupom VIP (quando o VIP é desativado). Se a Nuvemshop falhar, o cupom vence sozinho na data final. */
export async function apagarCupomVip(db: Db, ns: Nuvemshop | null, userId: string): Promise<void> {
  const u = (await db.query<{ vip_coupon_id: string | null }>('select vip_coupon_id from users where id = $1', [userId])).rows[0];
  if (!u?.vip_coupon_id) return;
  if (ns) await ns.apagarCupom(u.vip_coupon_id).catch(() => {});
  await db.query('update users set vip_coupon_code = null, vip_coupon_id = null, vip_coupon_month = null where id = $1', [userId]);
}

/**
 * Cupom pessoal de indicação da VIP na loja (decisão da Jessica em 13/12/2026):
 * a indicação é pra vender cabelo na loja, não pra cadastrar no app. O link dela abre a
 * loja com este cupom aplicado; o pedido pago com ele gera a comissão pra dona do cupom,
 * sem a amiga precisar do aplicativo e sem desconto pra amiga (cupom só de rastreio:
 * tenta valor zero e, se a Nuvemshop recusar, usa 1 centavo simbólico).
 */
export async function cupomIndicacao(db: Db, ns: Nuvemshop, userId: string): Promise<string | null> {
  if (!(await vipAte(db, userId))) return null;
  const u = (await db.query<{ referral_coupon_code: string | null }>(
    'select referral_coupon_code from users where id = $1', [userId])).rows[0];
  if (u?.referral_coupon_code) return u.referral_coupon_code;
  const nome=(await db.query<{name:string}>('select name from users where id=$1',[userId])).rows[0]?.name||'';
  const primeiro=nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z]/g,'').toUpperCase().slice(0,12);
  let codigo = 'INDICACAO' + (primeiro || await codigoIndicacao(db, userId));
  for (let i=2; (await db.query('select 1 from users where referral_coupon_code=$1',[codigo])).rows.length; i++) codigo='INDICACAO'+primeiro+i;
  let id: string;
  try {
    id = await ns.criarCupom(codigo, 0, null);
  } catch {
    id = await ns.criarCupom(codigo, 1, null);
  }
  await db.query('update users set referral_coupon_code = $2, referral_coupon_id = $3 where id = $1', [userId, codigo, id]);
  return codigo;
}

export interface ResultadoSync { pedidos: number; novasComissoes: number; liberadas: number; canceladas: number }

/**
 * Traz os pedidos da Nuvemshop e cuida das comissões de indicação:
 * - caminho principal (13/12/2026): a amiga comprou na loja com o cupom pessoal de
 *   indicação da VIP (users.referral_coupon_code), sem precisar do aplicativo;
 * - caminho antigo, mantido: a amiga se cadastrou no app pelo link da VIP (users.referred_by)
 *   e comprou com o mesmo WhatsApp;
 * - a cada compra paga, a VIP (se estiver com o VIP em dia) ganha a comissão, que fica pendente;
 * - depois do prazo de devolução (referral_release_days), a comissão é liberada;
 * - pedido cancelado ou devolvido antes disso cancela a comissão.
 * Um pedido gera no máximo UMA comissão, e autoindicação não gera nada.
 */
export async function sincronizarPedidos(db: Db, ns: Nuvemshop, agora = new Date()): Promise<ResultadoSync> {
  const s = await getSettings(db, ['nuvemshop_sync_at', 'referral_commission_cents', 'referral_release_days']);
  const desde = s.nuvemshop_sync_at ? new Date(new Date(String(s.nuvemshop_sync_at)).getTime() - 60 * 60 * 1000) : new Date(agora.getTime() - 30 * 86400000);
  const pedidos = await ns.pedidosDesde(desde);
  const comissao = Number(s.referral_commission_cents) || 1000;
  const dias = Number(s.referral_release_days) || 7;
  let novasComissoes = 0;
  let canceladas = 0;
  for (const p of pedidos) {
    const r = await db.tx(async (t) => registrarPedido(t, p, comissao, dias));
    novasComissoes += r.nova ? 1 : 0;
    canceladas += r.cancelou ? 1 : 0;
  }
  const lib = await db.tx(async (t) => {
    const r = await t.query<{ id: string }>(
      `update referrals set status = 'liberada', updated_at = now() where status = 'pendente' and release_at <= $1 returning id`, [agora.toISOString()]);
    if (r.rows.length) await t.query(`update wallet_entries set status = 'disponivel' where status = 'pendente' and referral_id = any($1)`, [r.rows.map((x) => x.id)]);
    return r.rows.length;
  });
  await db.query(`update settings set value = $1::jsonb, updated_at = now() where key = 'nuvemshop_sync_at'`, [JSON.stringify(agora.toISOString())]);
  return { pedidos: pedidos.length, novasComissoes, liberadas: lib, canceladas };
}

async function registrarPedido(t: Db, p: PedidoLoja, comissao: number, dias: number): Promise<{ nova: boolean; cancelou: boolean }> {
  const tel = p.telefone ? normalizePhone(p.telefone) : null;
  const dona = tel ? (await t.query<{ id: string; referred_by: string | null }>(
    `select id, referred_by from users where phone = $1 and deleted_at is null and role = 'cliente'`, [tel])).rows[0] : undefined;
  const status = p.cancelado ? 'cancelado' : p.pago ? 'pago' : 'pendente';
  const o = await t.query<{ id: string }>(
    `insert into orders (source, external_id, number, user_id, customer_email, customer_phone, total_cents, payment_status, referral_code, paid_at, cancelled_at)
     values ('nuvemshop', $1, $2, $3, $4, $5, $6, $7, $8, $9, case when $7 = 'cancelado' then now() end)
     on conflict (source, external_id) do update set
       user_id = coalesce(orders.user_id, excluded.user_id), total_cents = excluded.total_cents,
       payment_status = excluded.payment_status, paid_at = coalesce(orders.paid_at, excluded.paid_at),
       cancelled_at = case when excluded.payment_status = 'cancelado' then coalesce(orders.cancelled_at, now()) else orders.cancelled_at end,
       updated_at = now()
     returning id`,
    [p.id, p.numero, dona?.id ?? null, p.email, tel, p.totalCentavos, status, p.cupons[0] ?? null, p.pago ? (p.pagoEm ?? new Date().toISOString()) : null],
  );
  const orderId = o.rows[0]!.id;

  if (status === 'cancelado') {
    await t.query(`update loyalty_stamps set status='removido', removed_reason='pedido cancelado ou devolvido' where order_id=$1 and status='valido'`, [orderId]);
    const c = await t.query<{ id: string }>(
      `update referrals set status = 'cancelada', cancel_reason = 'pedido cancelado ou devolvido', updated_at = now()
        where order_id = $1 and status = 'pendente' returning id`, [orderId]);
    if (c.rows.length) await t.query(`update wallet_entries set status = 'cancelado' where referral_id = $1 and status = 'pendente'`, [c.rows[0]!.id]);
    return { nova: false, cancelou: c.rows.length > 0 };
  }
  // Cartão fidelidade: 1 coração por pedido pago da VIP (regra da Jessica: por pedido, não por quantidade).
  // Só conta compra a partir de 13/12/2026 (decisão da Jessica em 13/12/2026, no lançamento do Clube):
  // pedido pago antes dessa data NÃO marca coroinha, mesmo se o sync trouxer depois.
  const FIDELIDADE_DESDE = new Date('2026-12-13T00:00:00-03:00');
  const pagoEmFidelidade = p.pagoEm ? new Date(p.pagoEm) : new Date();
  if (status === 'pago' && dona && pagoEmFidelidade >= FIDELIDADE_DESDE) {
    const vipDona = await t.query(`select 1 from subscriptions where user_id=$1 and status in ('ativa','cancelada') and current_period_end > now()`, [dona.id]);
    if (vipDona.rows.length) {
      let ciclo = (await t.query<{ id: string }>(`select id from loyalty_cycles where user_id=$1 and completed_at is null`, [dona.id])).rows[0];
      if (!ciclo) {
        const num = (await t.query<{ n: number }>(`select coalesce(max(number),0)+1 as n from loyalty_cycles where user_id=$1`, [dona.id])).rows[0]!.n;
        ciclo = (await t.query<{ id: string }>(`insert into loyalty_cycles (user_id, number) values ($1,$2) returning id`, [dona.id, num])).rows[0];
      }
      await t.query(`insert into loyalty_stamps (cycle_id, user_id, order_id) values ($1,$2,$3) on conflict (order_id) do nothing`, [ciclo!.id, dona.id, orderId]);
      const cfg = await getSettings(t, ['loyalty_stamps_required']);
      const meta = Number(cfg.loyalty_stamps_required) || 10;
      const total = (await t.query<{ n: number }>(`select count(*)::int as n from loyalty_stamps where cycle_id=$1 and status='valido'`, [ciclo!.id])).rows[0]!.n;
      if (total >= meta) await t.query(`update loyalty_cycles set reward_status='disponivel', completed_at=now() where id=$1 and completed_at is null`, [ciclo!.id]);
    }
  }
  if (status === 'pago' && p.cupons.length) {
    await t.query(`update loyalty_cycles set reward_status = 'utilizado', reward_order_id = $2
                    where reward_coupon_code = any($1) and reward_status = 'disponivel'`, [p.cupons, orderId]);
  }
  if (status !== 'pago') return { nova: false, cancelou: false };

  // Quem indicou: primeiro o cupom pessoal usado na loja; senão, quem indicou no cadastro do app.
  let indicadora: string | null = null;
  if (p.cupons.length) {
    const donaCupom = (await t.query<{ id: string; phone: string | null }>(
      `select id, phone from users where referral_coupon_code = any($1) and deleted_at is null and role = 'cliente'`, [p.cupons])).rows[0];
    // Autoindicação não vale: compradora é a própria dona do cupom (mesmo WhatsApp ou mesmo usuário).
    if (donaCupom && donaCupom.id !== dona?.id && (!tel || donaCupom.phone !== tel)) indicadora = donaCupom.id;
  }
  if (!indicadora && dona?.referred_by) indicadora = dona.referred_by;
  if (!indicadora) return { nova: false, cancelou: false };

  // Cada compra paga da amiga gera comissão (pedido da Jessica: R$10 por cada cabelo indicado). Um pedido = uma comissão.
  const vip = await t.query(
    `select 1 from subscriptions where user_id = $1 and status in ('ativa', 'cancelada') and current_period_end > now()`, [indicadora]);
  if (!vip.rows.length) return { nova: false, cancelou: false };
  const pagoEm = new Date(p.pagoEm ?? Date.now());
  const ref = await t.query<{ id: string }>(
    `insert into referrals (referrer_id, referred_user_id, order_id, amount_cents, release_at)
     values ($1, $2, $3, $4, $5) on conflict (order_id) do nothing returning id`,
    [indicadora, dona && dona.id !== indicadora ? dona.id : null, orderId, comissao, new Date(pagoEm.getTime() + dias * 86400000).toISOString()],
  );
  if (!ref.rows.length) return { nova: false, cancelou: false };
  await t.query(
    `insert into wallet_entries (user_id, kind, amount_cents, status, referral_id, idempotency_key, note)
     values ($1, 'comissao', $2, 'pendente', $3, $4, $5) on conflict (idempotency_key) do nothing`,
    [indicadora, comissao, ref.rows[0]!.id, 'indicacao:' + ref.rows[0]!.id, 'Indicação: pedido ' + p.numero],
  );
  return { nova: true, cancelou: false };
}
