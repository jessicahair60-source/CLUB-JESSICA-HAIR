import type { Db } from './db.js';

export async function getSetting<T = unknown>(db: Db, key: string, fallback: T): Promise<T> {
  const r = await db.query<{ value: T }>('select value from settings where key = $1', [key]);
  return r.rows[0] ? r.rows[0].value : fallback;
}

export async function getSettings(db: Db, keys: string[]): Promise<Record<string, unknown>> {
  const r = await db.query<{ key: string; value: unknown }>('select key, value from settings where key = any($1)', [keys]);
  return Object.fromEntries(r.rows.map((x) => [x.key, x.value]));
}
