import { loadEnv } from './env.js';
import { openDb, migrate } from './db.js';
import { buildApp } from './server.js';
import { sincronizarPedidos } from './clube.js';
import { verificarRastreiosSalvos, verificarConvitesVip } from './push.js';

const env = loadEnv();
const db = await openDb(env.DATABASE_URL);
const applied = await migrate(db);
if (applied.length) console.log('Banco atualizado:', applied.join(', '));
if (env.DATABASE_URL === 'memory') console.warn('Atenção: usando banco em memória. Nada será salvo ao desligar.');
const deps = { db, env } as Parameters<typeof buildApp>[0];
const app = await buildApp(deps);
await app.listen({ port: env.PORT, host: env.HOST });

// Busca pedidos da Nuvemshop de tempos em tempos (comissões de indicação).
let sync: NodeJS.Timeout | undefined;
if (deps.nuvemshop && env.NUVEMSHOP_SYNC_MINUTOS > 0) {
  const ns = deps.nuvemshop;
  const rodar = () => sincronizarPedidos(db, ns).catch((e) => app.log.warn({ err: String(e) }, 'sincronização da Nuvemshop falhou'));
  setTimeout(rodar, 30_000);
  sync = setInterval(rodar, env.NUVEMSHOP_SYNC_MINUTOS * 60_000);
}

// Rastreios salvos: confere a cada 30 minutos e avisa a cliente quando o pedido andar.
let rastreios: NodeJS.Timeout | undefined;
{
  const conferir = () => {
    verificarRastreiosSalvos(db, env).catch((e) => app.log.warn({ err: String(e) }, 'conferência de rastreios falhou'));
    verificarConvitesVip(db, env).catch((e) => app.log.warn({ err: String(e) }, 'convites VIP falharam'));
  };
  setTimeout(conferir, 60_000);
  rastreios = setInterval(conferir, 30 * 60_000);
}

// Limpeza diária de logins vencidos.
const limpar = () => db.query('delete from sessions where expires_at < now()').catch(() => {});
setTimeout(limpar, 60_000);
const limpeza = setInterval(limpar, 24 * 60 * 60_000);

const stop = async () => {
  if (sync) clearInterval(sync);
  if (rastreios) clearInterval(rastreios);
  clearInterval(limpeza);
  await app.close();
  await db.close();
  process.exit(0);
};
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
