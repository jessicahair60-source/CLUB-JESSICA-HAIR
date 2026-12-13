import type { Db } from './db.js';
import { getSettings } from './settings.js';
import { normalizePhone } from './util.js';

/** Saldo que a cliente pode sacar: tudo que está "disponível" na carteira (comissões − saques + estornos). */
export async function saldoDisponivel(db: Db, userId: string): Promise<number> {
  const r = await db.query<{ total: number }>(
    `select coalesce(sum(amount_cents), 0)::int as total from wallet_entries where user_id = $1 and status = 'disponivel'`, [userId]);
  return r.rows[0]?.total ?? 0;
}

export type TipoPix = 'cpf' | 'email' | 'telefone' | 'aleatoria';

function cpfValido(d: string): boolean {
  if (!/^\d{11}$/.test(d) || /^(\d)\1{10}$/.test(d)) return false;
  for (const t of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < t; i++) soma += Number(d[i]) * (t + 1 - i);
    if (((soma * 10) % 11) % 10 !== Number(d[t])) return false;
  }
  return true;
}

/** Confere e padroniza a chave Pix. Devolve null se não for válida para o tipo. */
export function chavePix(tipo: TipoPix, valor: string): string | null {
  const v = String(valor ?? '').trim();
  if (tipo === 'cpf') { const d = v.replace(/\D/g, ''); return cpfValido(d) ? d : null; }
  if (tipo === 'telefone') return normalizePhone(v);
  if (tipo === 'email') return /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(v) ? v.toLowerCase() : null;
  const a = v.toLowerCase();
  return /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/.test(a) ? a : null;
}

export class SaqueErro extends Error {}

/** Pede o saque de TODO o saldo disponível. O valor sai da carteira na hora; se a equipe recusar, volta. */
export async function pedirSaque(db: Db, userId: string, tipo: TipoPix, chave: string): Promise<{ id: string; valorCentavos: number; prazoDias: number }> {
  const s = await getSettings(db, ['payout_min_cents', 'payout_days']);
  const minimo = Math.max(0, Number(s.payout_min_cents ?? 2000) || 0);
  const prazoDias = Number(s.payout_days) || 5;
  return db.tx(async (t) => {
    // Trava a cliente para dois cliques seguidos não gerarem dois saques.
    const u = (await t.query<{ name: string }>('select name from users where id = $1 for update', [userId])).rows[0];
    if (!u) throw new SaqueErro('Cliente não encontrada.');
    const aberto = await t.query(`select 1 from payout_requests where user_id = $1 and status in ('solicitado', 'aprovado')`, [userId]);
    if (aberto.rows.length) throw new SaqueErro('Você já tem um saque em andamento. Aguarde o pagamento.');
    const saldo = await saldoDisponivel(t, userId);
    if (saldo <= 0) throw new SaqueErro('Você ainda não tem saldo disponível para resgate.');
    if (saldo < minimo) throw new SaqueErro(`O saque mínimo é de R$ ${(minimo / 100).toFixed(2).replace('.', ',')}.`);
    const p = await t.query<{ id: string }>(
      `insert into payout_requests (user_id, amount_cents, pix_key_type, pix_key, holder_name, holder_confirmed_at)
       values ($1, $2, $3, $4, $5, now()) returning id`, [userId, saldo, tipo, chave, u.name]);
    const id = p.rows[0]!.id;
    await t.query(
      `insert into wallet_entries (user_id, kind, amount_cents, status, payout_id, idempotency_key, note)
       values ($1, 'resgate_pix', $2, 'disponivel', $3, $4, 'Saque por Pix')`, [userId, -saldo, id, 'saque:' + id]);
    return { id, valorCentavos: saldo, prazoDias };
  });
}

/** Equipe pagou no banco: marca como pago. */
export async function marcarSaquePago(db: Db, id: string, adminId: string): Promise<boolean> {
  const r = await db.query(
    `update payout_requests set status = 'pago', paid_at = now(), decided_by = $2, decided_at = now()
      where id = $1 and status in ('solicitado', 'aprovado')`, [id, adminId]);
  return r.rowCount > 0;
}

/** Equipe recusou (ex.: chave não está no nome da cliente): o valor volta para o saldo dela. */
export async function recusarSaque(db: Db, id: string, adminId: string, motivo: string): Promise<boolean> {
  return db.tx(async (t) => {
    const r = await t.query<{ user_id: string; amount_cents: number }>(
      `update payout_requests set status = 'recusado', admin_note = $3, decided_by = $2, decided_at = now()
        where id = $1 and status in ('solicitado', 'aprovado') returning user_id, amount_cents`, [id, adminId, motivo]);
    const p = r.rows[0];
    if (!p) return false;
    await t.query(
      `insert into wallet_entries (user_id, kind, amount_cents, status, payout_id, idempotency_key, note, created_by)
       values ($1, 'estorno', $2, 'disponivel', $3, $4, $5, $6)`,
      [p.user_id, p.amount_cents, id, 'estorno-saque:' + id, 'Saque recusado: ' + motivo, adminId]);
    return true;
  });
}
