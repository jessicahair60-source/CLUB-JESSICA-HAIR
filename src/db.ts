import pg from 'pg';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Interface única de acesso ao banco. Em produção usa pg (Postgres); nos testes, PGlite (Postgres em memória). */
export interface Db {
  query<T = any>(sql: string, params?: unknown[]): Promise<{ rows: T[]; rowCount: number }>;
  exec(sql: string): Promise<void>;
  /** Executa tudo dentro de uma transação: ou grava tudo, ou nada. */
  tx<T>(fn: (db: Db) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export async function openDb(url: string): Promise<Db> {
  if (url === 'memory') return openMemoryDb();
  // Tetos no banco: nenhuma query pode pendurar uma tela para sempre, e se o
  // pool encher de requisições travadas as próximas falham rápido em vez de enfileirar sem fim.
  const pool = new pg.Pool({
    connectionString: url,
    max: 15,
    connectionTimeoutMillis: 5_000,
    query_timeout: 15_000,
    statement_timeout: 15_000,
    idleTimeoutMillis: 30_000,
  });
  const wrap = (client: pg.Pool | pg.PoolClient, inTx: boolean): Db => ({
    async query(sql, params) {
      const r = await client.query(sql, params as any[]);
      return { rows: r.rows, rowCount: r.rowCount ?? 0 };
    },
    async exec(sql) {
      await client.query(sql);
    },
    async tx(fn) {
      if (inTx) return fn(wrap(client, true));
      const c = await pool.connect();
      try {
        await c.query('begin');
        const out = await fn(wrap(c, true));
        await c.query('commit');
        return out;
      } catch (e) {
        await c.query('rollback').catch(() => {});
        throw e;
      } finally {
        c.release();
      }
    },
    async close() {
      if (!inTx) await pool.end();
    },
  });
  return wrap(pool, false);
}

async function openMemoryDb(): Promise<Db> {
  const { PGlite } = await import('@electric-sql/pglite');
  const { pgcrypto } = await import('@electric-sql/pglite/contrib/pgcrypto');
  const lite = new PGlite({ extensions: { pgcrypto } });
  const wrap = (runner: any, inTx: boolean): Db => ({
    async query(sql, params) {
      const r = await runner.query(sql, params as any[]);
      return { rows: r.rows, rowCount: r.affectedRows ?? r.rows.length };
    },
    async exec(sql) {
      await runner.exec(sql);
    },
    async tx(fn) {
      if (inTx) return fn(wrap(runner, true));
      return lite.transaction((t: any) => fn(wrap(t, true)));
    },
    async close() {
      if (!inTx) await lite.close();
    },
  });
  return wrap(lite, false);
}

const MIGRATIONS_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'db', 'migrations');

/** Aplica, em ordem, os arquivos de db/migrations que ainda não foram aplicados. */
export async function migrate(db: Db, dir = MIGRATIONS_DIR): Promise<string[]> {
  await db.exec('create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())');
  const done = new Set((await db.query<{ name: string }>('select name from schema_migrations')).rows.map((r) => r.name));
  const files = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  const applied: string[] = [];
  for (const f of files) {
    if (done.has(f)) continue;
    const sql = readFileSync(join(dir, f), 'utf8');
    await db.tx(async (t) => {
      await t.exec(sql);
      await t.query('insert into schema_migrations (name) values ($1)', [f]);
    });
    applied.push(f);
  }
  return applied;
}
