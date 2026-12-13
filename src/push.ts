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

/** Mensagens programadas, editáveis no painel ADM (Configurações). */
export interface MensagensPush {
  boasVindasTitulo: string; boasVindasTexto: string;
  conviteTitulo: string; conviteTexto: string;
  conviteHorasDepois: number; conviteDiario: boolean;
}
export const MENSAGENS_PADRAO: MensagensPush = {
  boasVindasTitulo: 'Seja bem-vinda ao Clube Jessica Hair! 💕',
  boasVindasTexto: 'Que bom ter você aqui! Já pensou em ser VIP e ter desconto em todo pedido? Toque pra conhecer os benefícios.',
  conviteTitulo: 'Você já conhece o Clube VIP? 👑',
  conviteTexto: 'Desconto em todo pedido, cartão fidelidade, sorteios e muito mais por R$ 14,90/mês. Toque pra ver os benefícios.',
  conviteHorasDepois: 4,
  conviteDiario: true,
};
export async function mensagensPush(db: Db): Promise<MensagensPush> {
  const r = await db.query<{ value: Partial<MensagensPush> }>(`select value from settings where key = 'push_mensagens'`);
  return { ...MENSAGENS_PADRAO, ...(r.rows[0]?.value ?? {}) };
}

/**
 * Boas-vindas quando instala o app ou salva o primeiro rastreio.
 * Se ela ainda não ativou as notificações, fica pendente e sai assim que ativar.
 * Reinstalar (apagar e instalar de novo) deseja boas-vindas de novo, como a Jessica pediu pra testar.
 */
export async function boasVindas(db: Db, env: Env, userId: string, deNovo = false): Promise<void> {
  const u = (await db.query<{ boas_vindas_em: string | null }>('select boas_vindas_em from users where id = $1', [userId])).rows[0];
  if (!u || (u.boas_vindas_em && !deNovo)) return;
  const temAssinatura = (await db.query('select 1 from push_assinaturas where user_id = $1 limit 1', [userId])).rows.length > 0;
  if (!temAssinatura) {
    await db.query('update users set boas_vindas_pendente = true where id = $1', [userId]);
    return;
  }
  const m = await mensagensPush(db);
  await avisarUsuario(db, env, userId, { titulo: m.boasVindasTitulo, texto: m.boasVindasTexto, url: '/beneficios' });
  await db.query('update users set boas_vindas_em = now(), boas_vindas_pendente = false, convite_vip_em = null where id = $1', [userId]);
}

/** Convite pra ser VIP: algumas horas depois das boas-vindas e depois 1x por dia (só quem não é VIP). */
export async function verificarConvitesVip(db: Db, env: Env): Promise<number> {
  const m = await mensagensPush(db);
  const r = await db.query<{ id: string }>(
    `select u.id from users u
      where u.role = 'cliente' and u.deleted_at is null and u.boas_vindas_em is not null
        and exists (select 1 from push_assinaturas pa where pa.user_id = u.id)
        and not exists (select 1 from subscriptions s where s.user_id = u.id and s.status = 'ativa' and s.current_period_end > now())
        and ((u.convite_vip_em is null and u.boas_vindas_em < now() - make_interval(hours => $1))
             or ($2 and u.convite_vip_em < now() - interval '24 hours'))
      limit 200`,
    [Math.max(0, Math.min(72, Number(m.conviteHorasDepois) || 0)), !!m.conviteDiario],
  );
  for (const u of r.rows) {
    await avisarUsuario(db, env, u.id, { titulo: m.conviteTitulo, texto: m.conviteTexto, url: '/beneficios' }).catch(() => 0);
    await db.query('update users set convite_vip_em = now() where id = $1', [u.id]);
  }
  return r.rows.length;
}
