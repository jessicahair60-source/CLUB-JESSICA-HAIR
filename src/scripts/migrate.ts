import { loadEnv } from '../env.js';
import { openDb, migrate } from '../db.js';

const env = loadEnv();
const db = await openDb(env.DATABASE_URL);
const applied = await migrate(db);
console.log(applied.length ? `Aplicado: ${applied.join(', ')}` : 'Banco já está atualizado.');
await db.close();
