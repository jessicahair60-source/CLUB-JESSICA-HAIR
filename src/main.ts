import { loadEnv } from './env.js';
import { openDb, migrate } from './db.js';
import { buildApp } from './server.js';

const env = loadEnv();
const db = await openDb(env.DATABASE_URL);
const applied = await migrate(db);
if (applied.length) console.log('Banco atualizado:', applied.join(', '));
if (env.DATABASE_URL === 'memory') console.warn('Atenção: usando banco em memória. Nada será salvo ao desligar.');
const app = await buildApp({ db, env });
await app.listen({ port: env.PORT, host: env.HOST });

const stop = async () => {
  await app.close();
  await db.close();
  process.exit(0);
};
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
