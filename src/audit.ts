import type { Db } from './db.js';

export interface AuditInput {
  actorUserId: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  reason?: string | null;
  ip?: string | null;
}

/** Registra uma ação manual da equipe. Chame dentro da mesma transação da alteração. */
export async function audit(db: Db, a: AuditInput): Promise<void> {
  await db.query(
    `insert into audit_log (actor_user_id, action, entity, entity_id, before_data, after_data, reason, ip)
     values ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      a.actorUserId,
      a.action,
      a.entity,
      a.entityId ?? null,
      a.before === undefined ? null : JSON.stringify(a.before),
      a.after === undefined ? null : JSON.stringify(a.after),
      a.reason ?? null,
      a.ip ?? null,
    ],
  );
}
