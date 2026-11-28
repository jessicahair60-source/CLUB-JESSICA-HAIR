/**
 * Cria (ou troca a senha de) uma conta da equipe.
 * Uso: npm run criar-admin -- "Nome" email@exemplo.com [admin|atendente]
 * A senha é pedida de forma oculta (não fica no histórico do terminal).
 */
import { createInterface } from 'node:readline';
import { loadEnv } from '../env.js';
import { openDb, migrate } from '../db.js';
import { hashPassword } from '../security.js';

const [name, email, roleArg] = process.argv.slice(2);
const role = roleArg === 'atendente' ? 'atendente' : 'admin';
if (!name || !email || !/^\S+@\S+\.\S+$/.test(email)) {
  console.error('Uso: npm run criar-admin -- "Seu nome" seu@email.com [admin|atendente]');
  process.exit(1);
}

async function askHidden(q: string): Promise<string> {
  const fromEnv = process.env.ADMIN_PASSWORD;
  if (fromEnv) return fromEnv;
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  (rl as any)._writeToOutput = (s: string) => { if (s.includes(q)) process.stdout.write(s); };
  return new Promise((res) => rl.question(q, (a) => { rl.close(); process.stdout.write('\n'); res(a); }));
}

const password = await askHidden('Senha (mínimo 10 caracteres): ');
if (password.length < 10) {
  console.error('Senha muito curta.');
  process.exit(1);
}
const env = loadEnv();
const db = await openDb(env.DATABASE_URL);
await migrate(db);
const hash = await hashPassword(password);
const r = await db.query(
  `update users set name = $1, password_hash = $3, role = $4, updated_at = now() where lower(email) = lower($2) and deleted_at is null returning id`,
  [name, email, hash, role],
);
if (!r.rowCount) {
  await db.query(`insert into users (name, email, password_hash, role, terms_accepted_at, privacy_accepted_at) values ($1, lower($2), $3, $4, now(), now())`, [name, email, hash, role]);
  console.log(`Conta ${role} criada para ${email}.`);
} else {
  console.log(`Conta ${email} atualizada (papel: ${role}).`);
}
await db.close();
