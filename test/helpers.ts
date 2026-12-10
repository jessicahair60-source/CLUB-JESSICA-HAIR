import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadEnv } from '../src/env.js';
import { openDb, migrate } from '../src/db.js';
import { buildApp } from '../src/server.js';
import { hashPassword } from '../src/security.js';

export async function setup() {
  const env = loadEnv({ NODE_ENV: 'test', DATABASE_URL: 'memory', DATA_DIR: mkdtempSync(join(tmpdir(), 'jh-')) });
  const db = await openDb('memory');
  await migrate(db);
  const app = await buildApp({ db, env });
  return { app, db, env };
}

export async function createStaff(db: Awaited<ReturnType<typeof setup>>['db'], role: 'admin' | 'atendente' | 'cliente', email = `${role}@teste.com`) {
  await db.query('insert into users (name, email, password_hash, role) values ($1, $2, $3, $4)', [role, email, await hashPassword('senha-forte-123'), role]);
  return email;
}

export async function login(app: Awaited<ReturnType<typeof setup>>['app'], email: string) {
  const r = await app.inject({ method: 'POST', url: '/api/auth/entrar', payload: { email, senha: 'senha-forte-123' } });
  if (r.statusCode !== 200) throw new Error('login falhou: ' + r.body);
  const c = r.cookies.find((x) => x.name === 'jh_sessao')!;
  return { cookie: `jh_sessao=${c.value}` };
}

/** Monta um corpo multipart/form-data. */
export function multipart(fields: Record<string, string>, files: { name: string; filename: string; type: string; data: Buffer }[] = []) {
  const boundary = '----jhteste' + Math.random().toString(16).slice(2);
  const parts: Buffer[] = [];
  for (const [k, v] of Object.entries(fields)) {
    parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`));
  }
  for (const f of files) {
    parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${f.name}"; filename="${f.filename}"\r\nContent-Type: ${f.type}\r\n\r\n`));
    parts.push(f.data, Buffer.from('\r\n'));
  }
  parts.push(Buffer.from(`--${boundary}--\r\n`));
  return { payload: Buffer.concat(parts), headers: { 'content-type': `multipart/form-data; boundary=${boundary}` } };
}

export const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 1)]);

/** Cria o cadastro de uma cliente (WhatsApp + senha) e devolve o cookie da sessão. */
export async function cliente(app: Awaited<ReturnType<typeof setup>>['app'], whatsapp = '37988887777') {
  const r = await app.inject({ method: 'POST', url: '/api/clientes/cadastro', payload: { nome: 'Cliente Teste', whatsapp, senha: 'minhasenha', aceite: true } });
  if (r.statusCode !== 201) throw new Error('cadastro falhou: ' + r.body);
  const c = r.cookies.find((x) => x.name === 'jh_sessao')!;
  return { cookie: `jh_sessao=${c.value}` };
}
