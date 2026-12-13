import * as webpush from 'web-push';
import type { Db } from './db.js';
import type { Env } from './env.js';
import { rastrearFrenet } from './frenet.js';

/**
 * Notificações push (pedido da Jessica em 13/12/2026):
 * - cliente ativa no aparelho (Android no navegador ou app instalado; iPhone só com o app
 *   na tela inicial, limitação da Apple);
 * - rastreios salvos são conferidos de tempos em tempos e ela é avisada quando andar;
 * - a Jessica manda promoção/novidade pra todo mundo pela gestão.
 * As chaves VAPID nascem sozinhas na primeira vez e ficam guardadas no banco (settings),
 * nunca no código nem no GitHub.
 */
interface Vapid { publicKey: string; privateKey: string }
let vapidCache: Vapid | null = null;

export async function chavesVapid(db: Db): Promise<Vapid> {
  if (vapidCache) return vapidCache;
  const r = await db.query<{ value: Vapid }>(`select value from settings where key = 'vapid_keys'`);
  if (r.rows[0]?.value?.publicKey) { vapidCache = r.rows[0].value; return vapidCache; }
  const chaves = webpush.generateVAPIDKeys();
  await db.query(
    `insert into settings (key, value) values ('vapid_keys', $1::jsonb) on conflict (key) do nothing`,
    [JSON.stringify(chaves)],
  );
  const deNovo = await db.query<{ value: Vapid }>(`select value from settings where key = 'vapid_keys'`);
  vapidCache = deNovo.rows[0]!.value;
  return vapidCache;
}

export interface Aviso { titulo: string; texto: string; url?: string }

async function enviarPara(db: Db, env: Env, filtro: string, params: unknown[], aviso: Aviso): Promise<number> {
  const chaves = await chavesVapid(db);
  const r = await db.query<{ id: string; endpoint: string; p256dh: string; auth: string }>(
    `select id, endpoint, p256dh, auth from push_assinaturas where ${filtro}`, params,
  );
  let enviados = 0;
  for (const a of r.rows) {
    try {
      await webpush.sendNotification(
        { endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } },
        JSON.stringify({ titulo: aviso.titulo, texto: aviso.texto, url: aviso.url || '/' }),
        { vapidDetails: { subject: env.PUBLIC_URL, publicKey: chaves.publicKey, privateKey: chaves.privateKey }, TTL: 60 * 60 * 24 },
      );
      enviados++;
    } catch (e: any) {
      // Aparelho que desinstalou/revogou: some da lista pra não tentar de novo.
      if (e?.statusCode === 404 || e?.statusCode === 410) {
        await db.query('delete from push_assinaturas where id = $1', [a.id]).catch(() => {});
      }
    }
  }
  return enviados;
}

export const avisarUsuario = (db: Db, env: Env, userId: string, aviso: Aviso) =>
  enviarPara(db, env, 'user_id = $1', [userId], aviso);

export const avisarTodos = (db: Db, env: Env, aviso: Aviso) =>
  enviarPara(db, env, 'true', [], aviso);

/** Confere os rastreios salvos (não entregues) e avisa a dona quando o pedido andar. */
export async function verificarRastreiosSalvos(db: Db, env: Env, fetchFrenet?: typeof fetch): Promise<{ conferidos: number; avisos: number }> {
  if (!env.FRENET_TOKEN) return { conferidos: 0, avisos: 0 };
  const servicos = env.FRENET_SERVICOS.split(',').map((x) => x.trim()).filter(Boolean);
  const r = await db.query<{ id: string; user_id: string; codigo: string; ultimo_evento: string | null }>(
    `select id, user_id, codigo, ultimo_evento from rastreios_salvos
      where not entregue and (verificado_em is null or verificado_em < now() - interval '25 minutes')
      order by verificado_em nulls first limit 200`,
  );
  let avisos = 0;
  for (const salvo of r.rows) {
    try {
      const resultado = await rastrearFrenet(salvo.codigo, { token: env.FRENET_TOKEN, servicos, url: env.FRENET_URL, fetch: fetchFrenet });
      const evento = resultado.eventos[0];
      const marca = evento ? `${evento.data}|${evento.descricao}|${evento.local}` : null;
      const andou = !!marca && !!salvo.ultimo_evento && marca !== salvo.ultimo_evento;
      await db.query(
        `update rastreios_salvos set ultimo_evento = coalesce($2, ultimo_evento), ultimo_status = $3,
                entregue = $4, verificado_em = now() where id = $1`,
        [salvo.id, marca, resultado.status ?? null, resultado.status === 'entregue'],
      );
      if (andou) {
        const entregue = resultado.status === 'entregue';
        await avisarUsuario(db, env, salvo.user_id, {
          titulo: entregue ? 'Seu pedido foi entregue! 💕' : 'Seu pedido andou! 📦',
          texto: entregue
            ? 'Aproveite seu cabelo novo. Qualquer dúvida, chama a gente no app.'
            : 'Tem atualização nova no rastreio do seu pedido. Toque pra ver onde ele está.',
          url: '/rastreio?codigo=' + encodeURIComponent(salvo.codigo),
        });
        avisos++;
      }
    } catch { /* rastreio fora do ar: tenta na próxima rodada */ }
  }
  return { conferidos: r.rows.length, avisos };
}
