import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { AppDeps } from '../server.js';
import { requireRole, createSession, setSessionCookie, destroySession, SESSION_COOKIE } from '../auth.js';
import { verifyPassword, hashPassword, randomCode, sha256 } from '../security.js';
import { audit } from '../audit.js';
import { mediaUrl, saveUpload, UploadError } from '../uploads.js';
import { slugify, normalizePhone } from '../util.js';
import { CATEGORY_LABELS, STATUS_LABELS } from '../support.js';
import { countActiveVip } from './public.js';
import { MARCADORES, SELECT_BENEFICIO, imagemBanner, type LinhaBeneficio } from '../beneficios.js';

const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(s);
const uuidOrNull = z.string().regex(/^[0-9a-f-]{36}$/).nullable().optional();

// Senha falsa para gastar o mesmo tempo quando o e-mail não existe (não revela quais e-mails têm conta).
// Trava por conta: 10 senhas erradas em 15 minutos bloqueiam aquela conta por 15 minutos (mesmo vindo de vários aparelhos).
const erros = new Map<string, { n: number; desde: number }>();
const JANELA = 15 * 60_000;
function contaTravada(chave: string) {
  const e = erros.get(chave);
  if (e && Date.now() - e.desde > JANELA) { erros.delete(chave); return false; }
  return !!e && e.n >= 10;
}
function registrarErro(chave: string) {
  const e = erros.get(chave);
  if (!e || Date.now() - e.desde > JANELA) erros.set(chave, { n: 1, desde: Date.now() });
  else e.n++;
  if (erros.size > 50_000) erros.clear();
}

const DUMMY_HASH = 'scrypt$AAAAAAAAAAAAAAAAAAAAAA==$' + Buffer.alloc(64).toString('base64');

export async function adminRoutes(app: FastifyInstance, deps: AppDeps) {
  const { db, env } = deps;
  const secure = env.NODE_ENV === 'production';
  const actor = (req: FastifyRequest) => ({ actorUserId: req.user!.id, ip: req.ip });

  // ───── Login (a mesma tela servirá para as clientes na etapa 2) ─────
  app.post('/api/auth/entrar', { config: { rateLimit: { max: 8, timeWindow: '15 minutes' } } }, async (req, reply) => {
    // A equipe entra com e-mail; as clientes, com o WhatsApp.
    const p = z.object({ email: z.string().trim().toLowerCase().optional(), whatsapp: z.string().optional(), senha: z.string().min(1).max(200) }).safeParse(req.body);
    if (!p.success) return reply.code(400).send({ erro: 'Informe seu WhatsApp e sua senha.' });
    const zap = p.data.whatsapp ? normalizePhone(p.data.whatsapp) : null;
    if (!zap && !p.data.email) return reply.code(400).send({ erro: 'Informe seu WhatsApp e sua senha.' });
    const u = (await db.query<any>(
      zap ? 'select id, password_hash, blocked_at from users where phone = $1 and deleted_at is null'
          : 'select id, password_hash, blocked_at from users where lower(email) = $1 and deleted_at is null',
      [zap ?? p.data.email],
    )).rows[0];
    const chave = zap ?? p.data.email!;
    if (contaTravada(chave)) return reply.code(429).send({ erro: 'Muitas tentativas nesta conta. Aguarde 15 minutos e tente de novo.' });
    const ok = await verifyPassword(p.data.senha, u?.password_hash ?? DUMMY_HASH);
    if (!u || !ok || u.blocked_at) {
      registrarErro(chave);
      return reply.code(401).send({ erro: zap ? 'WhatsApp ou senha incorretos.' : 'E-mail ou senha incorretos.' });
    }
    erros.delete(chave);
    const s = await createSession(db, u.id, req);
    setSessionCookie(reply, s.token, s.expires, secure);
    return { ok: true };
  });

  app.post('/api/clientes/cadastro', { config: { rateLimit: { max: 10, timeWindow: '1 hour' } } }, async (req, reply) => {
    const p = z.object({
      nome: z.string().trim().min(3, 'Informe seu nome completo.').max(120),
      whatsapp: z.string(),
      senha: z.string().min(6, 'A senha precisa ter pelo menos 6 caracteres.').max(200),
      aceite: z.literal(true, { message: 'Para criar o cadastro, aceite os termos de uso e a política de privacidade.' }),
      indica: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{4,12}$/).optional().catch(undefined),
    }).safeParse(req.body);
    if (!p.success) return reply.code(400).send({ erro: p.error.issues[0]!.message });
    const zap = normalizePhone(p.data.whatsapp);
    if (!zap) return reply.code(400).send({ erro: 'Informe um WhatsApp válido com DDD.' });
    const hash = await hashPassword(p.data.senha);
    const id = await db.query<{ id: string }>(
      `insert into users (name, phone, password_hash, role, terms_accepted_at, privacy_accepted_at)
       values ($1, $2, $3, 'cliente', now(), now()) on conflict do nothing returning id`,
      [p.data.nome, zap, hash],
    ).then((r) => r.rows[0]?.id);
    if (!id) return reply.code(409).send({ erro: 'Este WhatsApp já tem cadastro. Entre com a sua senha.' });
    // Veio pelo link de indicação de uma cliente: grava quem indicou (uma vez só, no cadastro).
    if (p.data.indica) {
      await db.query(`update users set referred_by = (select id from users where referral_code = $2 and deleted_at is null and id <> $1)
                       where id = $1 and referred_by is null`, [id, p.data.indica]);
    }
    const s = await createSession(db, id, req);
    setSessionCookie(reply, s.token, s.expires, secure);
    return reply.code(201).send({ ok: true });
  });

  app.post('/api/clientes/senha', { config: { rateLimit: { max: 8, timeWindow: '15 minutes' } } }, async (req, reply) => {
    if (!req.user) return reply.code(401).send({ erro: 'Entre na sua conta para continuar.' });
    const p = z.object({ atual: z.string().min(1).max(200), nova: z.string().min(6, 'A nova senha precisa ter pelo menos 6 caracteres.').max(200) }).safeParse(req.body);
    if (!p.success) return reply.code(400).send({ erro: p.error.issues[0]!.message });
    const u = (await db.query<any>('select password_hash from users where id = $1', [req.user.id])).rows[0];
    if (!(await verifyPassword(p.data.atual, u.password_hash))) return reply.code(400).send({ erro: 'Senha atual incorreta.' });
    await db.query('update users set password_hash = $2, must_change_password = false, updated_at = now() where id = $1', [req.user.id, await hashPassword(p.data.nova)]);
    // Trocou a senha: os outros aparelhos conectados saem da conta.
    await db.query('delete from sessions where user_id = $1 and id <> $2', [req.user.id, sha256(req.cookies[SESSION_COOKIE] ?? '')]);
    return { ok: true };
  });

  app.post('/api/auth/sair', async (req, reply) => {
    await destroySession(db, req.cookies[SESSION_COOKIE]);
    reply.clearCookie(SESSION_COOKIE, { path: '/' });
    return { ok: true };
  });

  app.get('/api/auth/eu', async (req) => {
    if (!req.user) return { usuario: null };
    const u = (await db.query<any>('select phone, must_change_password from users where id = $1', [req.user.id])).rows[0];
    return { usuario: { ...req.user, whatsapp: u?.phone ?? null, trocarSenha: !!u?.must_change_password } };
  });

  // ───── Tudo abaixo exige equipe logada ─────
  const equipe = { preHandler: requireRole('admin', 'atendente') };
  const soAdmin = { preHandler: requireRole('admin') };

  app.get('/api/admin/resumo', equipe, async () => {
    const q = async (sql: string) => Number((await db.query<{ n: string }>(sql)).rows[0]?.n ?? 0);
    return {
      chamadosAbertos: await q(`select count(*)::text n from support_tickets where status in ('aberto', 'em_atendimento')`),
      chamadosHoje: await q(`select count(*)::text n from support_tickets where created_at > now() - interval '24 hours'`),
      interessadasVip: await q('select count(*)::text n from vip_waitlist'),
      artigosPublicados: await q(`select count(*)::text n from manual_articles where status = 'publicado'`),
      assinantesAtivas: await countActiveVip(db),
      clientes: Number((await db.query(`select count(*)::int n from users where role='cliente' and deleted_at is null`)).rows[0].n),
      clientesHoje: Number((await db.query(`select count(*)::int n from users where role='cliente' and deleted_at is null and created_at >= date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo'`)).rows[0].n),
      instalaram: Number((await db.query(`select count(*)::int n from users where role='cliente' and deleted_at is null and app_instalado_em is not null`)).rows[0].n),
      comNotificacoes: Number((await db.query(`select count(distinct user_id)::int n from push_subscriptions`)).rows[0].n),
    };
  });

  // ───── Envio de foto/vídeo para o manual e banners (arquivos públicos) ─────
  app.post('/api/admin/midia', soAdmin, async (req, reply) => {
    if (!req.isMultipart()) return reply.code(415).send({ erro: 'Envie um arquivo.' });
    const maxBytes = env.MANUAL_MAX_VIDEO_MB * 1024 * 1024;
    const file = await req.file({ limits: { fileSize: maxBytes, files: 1 } });
    if (!file) return reply.code(400).send({ erro: 'Envie um arquivo.' });
    const buffer = await file.toBuffer().catch(() => null);
    if (!buffer || file.file.truncated) return reply.code(413).send({ erro: `Arquivo maior que ${env.MANUAL_MAX_VIDEO_MB} MB.` });
    try {
      const m = await saveUpload(db, env.DATA_DIR, { buffer, originalName: file.filename, scope: 'publico', allowed: ['imagem', 'video'], maxBytes, createdBy: req.user!.id });
      return { id: m.id, url: m.url, tipo: m.mime };
    } catch (e) {
      if (e instanceof UploadError) return reply.code(400).send({ erro: e.message });
      throw e;
    }
  });

  // ───── Manual: categorias ─────
  app.get('/api/admin/manual/categorias', soAdmin, async () => {
    const r = await db.query(
      `select c.*, count(a.id)::int as total, count(a.id) filter (where a.status = 'publicado')::int as publicados
         from manual_categories c left join manual_articles a on a.category_id = c.id
        group by c.id order by c.position, c.title`,
    );
    return { categorias: r.rows.map((c: any) => ({ id: c.id, slug: c.slug, titulo: c.title, descricao: c.description, capaId: c.cover_media_id, capa: mediaUrl(c.cover_media_id), posicao: c.position, ativa: c.active, total: c.total, publicados: c.publicados })) };
  });

  const categoriaBody = z.object({
    titulo: z.string().trim().min(2).max(80),
    descricao: z.string().trim().max(240).default(''),
    capaId: uuidOrNull,
    posicao: z.coerce.number().int().min(0).max(999).default(0),
    ativa: z.boolean().default(true),
  });

  app.post('/api/admin/manual/categorias', soAdmin, async (req, reply) => {
    const p = categoriaBody.safeParse(req.body);
    if (!p.success) return reply.code(400).send({ erro: 'Confira o título da categoria.' });
    const slug = slugify(p.data.titulo);
    if (!slug) return reply.code(400).send({ erro: 'Título inválido.' });
    const out = await db.tx(async (t) => {
      const r = await t.query<any>(
        `insert into manual_categories (slug, title, description, cover_media_id, position, active) values ($1, $2, $3, $4, $5, $6)
         on conflict (slug) do nothing returning *`,
        [slug, p.data.titulo, p.data.descricao, p.data.capaId ?? null, p.data.posicao, p.data.ativa],
      );
      if (!r.rows[0]) return null;
      await audit(t, { ...actor(req), action: 'manual.categoria.criar', entity: 'manual_categories', entityId: r.rows[0].id, after: r.rows[0] });
      return r.rows[0];
    });
    if (!out) return reply.code(409).send({ erro: 'Já existe uma categoria com esse nome.' });
    return reply.code(201).send({ id: out.id });
  });

  app.put<{ Params: { id: string } }>('/api/admin/manual/categorias/:id', soAdmin, async (req, reply) => {
    const p = categoriaBody.safeParse(req.body);
    if (!p.success || !isUuid(req.params.id)) return reply.code(400).send({ erro: 'Confira os dados da categoria.' });
    const ok = await db.tx(async (t) => {
      const before = (await t.query<any>('select * from manual_categories where id = $1 for update', [req.params.id])).rows[0];
      if (!before) return false;
      const after = (await t.query<any>(
        `update manual_categories set title = $2, description = $3, cover_media_id = $4, position = $5, active = $6, updated_at = now()
          where id = $1 returning *`,
        [req.params.id, p.data.titulo, p.data.descricao, p.data.capaId ?? null, p.data.posicao, p.data.ativa],
      )).rows[0];
      await audit(t, { ...actor(req), action: 'manual.categoria.editar', entity: 'manual_categories', entityId: req.params.id, before, after });
      return true;
    });
    if (!ok) return reply.code(404).send({ erro: 'Categoria não encontrada.' });
    return { ok: true };
  });

  app.delete<{ Params: { id: string } }>('/api/admin/manual/categorias/:id', soAdmin, async (req, reply) => {
    if (!isUuid(req.params.id)) return reply.code(404).send({ erro: 'Categoria não encontrada.' });
    const res = await db.tx(async (t) => {
      const before = (await t.query<any>('select * from manual_categories where id = $1 for update', [req.params.id])).rows[0];
      if (!before) return 404;
      const n = (await t.query<{ n: number }>('select count(*)::int n from manual_articles where category_id = $1', [req.params.id])).rows[0]!.n;
      if (n > 0) return 409;
      await t.query('delete from manual_categories where id = $1', [req.params.id]);
      await audit(t, { ...actor(req), action: 'manual.categoria.excluir', entity: 'manual_categories', entityId: req.params.id, before });
      return 200;
    });
    if (res === 404) return reply.code(404).send({ erro: 'Categoria não encontrada.' });
    if (res === 409) return reply.code(409).send({ erro: 'Exclua ou mova os conteúdos desta categoria antes. Se quiser só esconder, desative a categoria.' });
    return { ok: true };
  });

  // ───── Manual: conteúdos ─────
  const artigoView = (a: any) => ({
    id: a.id, categoriaId: a.category_id, slug: a.slug, titulo: a.title, resumo: a.summary, texto: a.body,
    capaId: a.cover_media_id, capa: mediaUrl(a.cover_media_id), videoId: a.video_media_id, video: mediaUrl(a.video_media_id),
    videoLink: a.video_url, status: a.status, posicao: a.position, publicadoEm: a.published_at, atualizadoEm: a.updated_at,
  });

  app.get<{ Querystring: { categoria?: string } }>('/api/admin/manual/artigos', soAdmin, async (req) => {
    const cat = req.query.categoria && isUuid(req.query.categoria) ? req.query.categoria : null;
    const r = await db.query(`select * from manual_articles where ($1::uuid is null or category_id = $1) order by position, created_at`, [cat]);
    return { artigos: r.rows.map(artigoView) };
  });

  app.get<{ Params: { id: string } }>('/api/admin/manual/artigos/:id', soAdmin, async (req, reply) => {
    if (!isUuid(req.params.id)) return reply.code(404).send({ erro: 'Conteúdo não encontrado.' });
    const a = (await db.query('select * from manual_articles where id = $1', [req.params.id])).rows[0];
    if (!a) return reply.code(404).send({ erro: 'Conteúdo não encontrado.' });
    return { artigo: artigoView(a) };
  });

  const videoLink = z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === '' || /^https:\/\/(www\.)?(youtube\.com|youtu\.be|instagram\.com|vimeo\.com)\//.test(v), 'O link do vídeo precisa ser do YouTube, Instagram ou Vimeo, começando com https://')
    .transform((v) => v || null);

  const artigoBody = z.object({
    categoriaId: z.string().regex(/^[0-9a-f-]{36}$/),
    titulo: z.string().trim().min(3, 'Título muito curto.').max(120),
    resumo: z.string().trim().max(300).default(''),
    texto: z.string().trim().max(30000).default(''),
    capaId: uuidOrNull,
    videoId: uuidOrNull,
    videoLink: videoLink.optional().default(''),
    status: z.enum(['rascunho', 'publicado']),
    posicao: z.coerce.number().int().min(0).max(999).default(0),
  });

  const saveArtigo = async (req: FastifyRequest, id: string | null) => {
    const p = artigoBody.safeParse(req.body);
    if (!p.success) return { code: 400, body: { erro: p.error.issues[0]!.message } };
    const d = p.data;
    if (d.status === 'publicado' && d.texto.length < 20 && !d.videoId && !d.videoLink) {
      return { code: 400, body: { erro: 'Para publicar, escreva o texto ou adicione um vídeo.' } };
    }
    return db.tx(async (t) => {
      const cat = (await t.query('select id from manual_categories where id = $1', [d.categoriaId])).rows[0];
      if (!cat) return { code: 400, body: { erro: 'Categoria não encontrada.' } };
      let base = slugify(d.titulo) || 'conteudo';
      let slug = base;
      for (let i = 2; ; i++) {
        const clash = (await t.query('select 1 from manual_articles where category_id = $1 and slug = $2 and ($3::uuid is null or id <> $3)', [d.categoriaId, slug, id])).rows[0];
        if (!clash) break;
        slug = `${base}-${i}`;
      }
      if (id) {
        const before = (await t.query<any>('select * from manual_articles where id = $1 for update', [id])).rows[0];
        if (!before) return { code: 404, body: { erro: 'Conteúdo não encontrado.' } };
        const after = (await t.query<any>(
          `update manual_articles set category_id = $2, slug = $3, title = $4, summary = $5, body = $6, cover_media_id = $7,
                  video_media_id = $8, video_url = $9, status = $10, position = $11, updated_at = now(),
                  published_at = case when $10 = 'publicado' then coalesce(published_at, now()) else published_at end
            where id = $1 returning *`,
          [id, d.categoriaId, slug, d.titulo, d.resumo, d.texto, d.capaId ?? null, d.videoId ?? null, d.videoLink, d.status, d.posicao],
        )).rows[0];
        await audit(t, { ...actor(req), action: 'manual.artigo.editar', entity: 'manual_articles', entityId: id, before, after });
        return { code: 200, body: { id } };
      }
      const created = (await t.query<any>(
        `insert into manual_articles (category_id, slug, title, summary, body, cover_media_id, video_media_id, video_url, status, position, published_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, case when $9 = 'publicado' then now() end) returning *`,
        [d.categoriaId, slug, d.titulo, d.resumo, d.texto, d.capaId ?? null, d.videoId ?? null, d.videoLink, d.status, d.posicao],
      )).rows[0];
      await audit(t, { ...actor(req), action: 'manual.artigo.criar', entity: 'manual_articles', entityId: created.id, after: created });
      return { code: 201, body: { id: created.id } };
    });
  };

  app.post('/api/admin/manual/artigos', soAdmin, async (req, reply) => {
    const r = await saveArtigo(req, null);
    return reply.code(r.code).send(r.body);
  });

  app.put<{ Params: { id: string } }>('/api/admin/manual/artigos/:id', soAdmin, async (req, reply) => {
    if (!isUuid(req.params.id)) return reply.code(404).send({ erro: 'Conteúdo não encontrado.' });
    const r = await saveArtigo(req, req.params.id);
    return reply.code(r.code).send(r.body);
  });

  app.delete<{ Params: { id: string } }>('/api/admin/manual/artigos/:id', soAdmin, async (req, reply) => {
    if (!isUuid(req.params.id)) return reply.code(404).send({ erro: 'Conteúdo não encontrado.' });
    const ok = await db.tx(async (t) => {
      const before = (await t.query<any>('delete from manual_articles where id = $1 returning *', [req.params.id])).rows[0];
      if (!before) return false;
      await audit(t, { ...actor(req), action: 'manual.artigo.excluir', entity: 'manual_articles', entityId: req.params.id, before });
      return true;
    });
    if (!ok) return reply.code(404).send({ erro: 'Conteúdo não encontrado.' });
    return { ok: true };
  });

  // ───── Suporte ─────
  app.get<{ Querystring: { status?: string; busca?: string } }>('/api/admin/suporte', equipe, async (req) => {
    const status = ['aberto', 'em_atendimento', 'respondido', 'finalizado'].includes(req.query.status ?? '') ? req.query.status : null;
    const busca = String(req.query.busca ?? '').trim().slice(0, 80);
    const digits = busca.replace(/\D/g, '');
    const r = await db.query(
      `select t.id, t.protocol, t.name, t.whatsapp, t.order_number, t.category, t.status, t.created_at, t.updated_at,
              (select count(*)::int from support_attachments a where a.ticket_id = t.id) as anexos
         from support_tickets t
        where ($1::text is null or t.status = $1)
          and ($2 = '' or t.protocol ilike '%' || $2 || '%' or t.name ilike '%' || $2 || '%' or t.order_number ilike '%' || $2 || '%'
               or ($3 <> '' and t.whatsapp like '%' || $3 || '%'))
        order by case t.status when 'aberto' then 0 when 'em_atendimento' then 1 when 'respondido' then 2 else 3 end, t.created_at desc
        limit 200`,
      [status, busca, digits.length >= 4 ? digits : ''],
    );
    return {
      chamados: r.rows.map((t: any) => ({
        id: t.id, protocolo: t.protocol, nome: t.name, whatsapp: t.whatsapp, pedido: t.order_number, motivo: CATEGORY_LABELS[t.category as keyof typeof CATEGORY_LABELS],
        status: t.status, statusTexto: STATUS_LABELS[t.status as keyof typeof STATUS_LABELS], criadoEm: t.created_at, atualizadoEm: t.updated_at, anexos: t.anexos,
      })),
    };
  });

  app.get<{ Params: { id: string } }>('/api/admin/suporte/:id', equipe, async (req, reply) => {
    if (!isUuid(req.params.id)) return reply.code(404).send({ erro: 'Chamado não encontrado.' });
    const t = (await db.query<any>('select * from support_tickets where id = $1', [req.params.id])).rows[0];
    if (!t) return reply.code(404).send({ erro: 'Chamado não encontrado.' });
    const msgs = await db.query<any>(
      `select m.author, m.body, m.created_at, u.name as autor_nome from support_messages m left join users u on u.id = m.author_user_id
        where m.ticket_id = $1 order by m.created_at`,
      [t.id],
    );
    const anexos = await db.query<any>(
      `select m.id, m.mime, m.original_name, m.size_bytes from support_attachments a join media m on m.id = a.media_id where a.ticket_id = $1`,
      [t.id],
    );
    return {
      chamado: {
        id: t.id, protocolo: t.protocol, nome: t.name, whatsapp: t.whatsapp, pedido: t.order_number,
        motivo: CATEGORY_LABELS[t.category as keyof typeof CATEGORY_LABELS], status: t.status, statusTexto: STATUS_LABELS[t.status as keyof typeof STATUS_LABELS],
        criadoEm: t.created_at, finalizadoEm: t.closed_at,
        mensagens: msgs.rows.map((m) => ({ autor: m.author, nomeAutor: m.autor_nome, texto: m.body, em: m.created_at })),
        anexos: anexos.rows.map((a) => ({ url: mediaUrl(a.id), tipo: a.mime, nome: a.original_name, tamanho: a.size_bytes })),
      },
    };
  });

  app.post<{ Params: { id: string } }>('/api/admin/suporte/:id/responder', equipe, async (req, reply) => {
    const p = z.object({ texto: z.string().trim().min(2).max(4000), finalizar: z.boolean().default(false) }).safeParse(req.body);
    if (!p.success || !isUuid(req.params.id)) return reply.code(400).send({ erro: 'Escreva a resposta.' });
    const ok = await db.tx(async (t) => {
      const before = (await t.query<any>('select id, status from support_tickets where id = $1 for update', [req.params.id])).rows[0];
      if (!before) return false;
      const status = p.data.finalizar ? 'finalizado' : 'respondido';
      await t.query(`insert into support_messages (ticket_id, author, author_user_id, body) values ($1, 'equipe', $2, $3)`, [req.params.id, req.user!.id, p.data.texto]);
      await t.query(`update support_tickets set status = $2, updated_at = now(), closed_at = case when $2 = 'finalizado' then now() else null end where id = $1`, [req.params.id, status]);
      await audit(t, { ...actor(req), action: 'suporte.responder', entity: 'support_tickets', entityId: req.params.id, before: { status: before.status }, after: { status } });
      return true;
    });
    if (!ok) return reply.code(404).send({ erro: 'Chamado não encontrado.' });
    return { ok: true };
  });

  app.post<{ Params: { id: string } }>('/api/admin/suporte/:id/status', equipe, async (req, reply) => {
    const p = z.object({ status: z.enum(['aberto', 'em_atendimento', 'respondido', 'finalizado']) }).safeParse(req.body);
    if (!p.success || !isUuid(req.params.id)) return reply.code(400).send({ erro: 'Status inválido.' });
    const ok = await db.tx(async (t) => {
      const before = (await t.query<any>('select status from support_tickets where id = $1 for update', [req.params.id])).rows[0];
      if (!before) return false;
      await t.query(`update support_tickets set status = $2, updated_at = now(), closed_at = case when $2 = 'finalizado' then now() else null end where id = $1`, [req.params.id, p.data.status]);
      await audit(t, { ...actor(req), action: 'suporte.status', entity: 'support_tickets', entityId: req.params.id, before, after: { status: p.data.status } });
      return true;
    });
    if (!ok) return reply.code(404).send({ erro: 'Chamado não encontrado.' });
    return { ok: true };
  });

  // ───── Perguntas frequentes ─────
  const faqBody = z.object({
    pergunta: z.string().trim().min(5, 'Escreva a pergunta.').max(200),
    resposta: z.string().trim().min(2, 'Escreva a resposta.').max(4000),
    posicao: z.coerce.number().int().min(0).max(999).default(0),
    ativa: z.boolean().default(true),
  });
  const faqView = (f: any) => ({ id: f.id, pergunta: f.question, resposta: f.answer, posicao: f.position, ativa: f.active });

  app.get('/api/admin/faq', soAdmin, async () => {
    const r = await db.query('select * from faq_items order by position, created_at');
    return { perguntas: r.rows.map(faqView) };
  });

  app.post('/api/admin/faq', soAdmin, async (req, reply) => {
    const p = faqBody.safeParse(req.body);
    if (!p.success) return reply.code(400).send({ erro: p.error.issues[0]!.message });
    const id = await db.tx(async (t) => {
      const f = (await t.query<any>('insert into faq_items (question, answer, position, active) values ($1, $2, $3, $4) returning *', [p.data.pergunta, p.data.resposta, p.data.posicao, p.data.ativa])).rows[0];
      await audit(t, { ...actor(req), action: 'faq.criar', entity: 'faq_items', entityId: f.id, after: f });
      return f.id as string;
    });
    return reply.code(201).send({ id });
  });

  app.put<{ Params: { id: string } }>('/api/admin/faq/:id', soAdmin, async (req, reply) => {
    const p = faqBody.safeParse(req.body);
    if (!p.success || !isUuid(req.params.id)) return reply.code(400).send({ erro: p.success ? 'Pergunta não encontrada.' : p.error.issues[0]!.message });
    const ok = await db.tx(async (t) => {
      const before = (await t.query<any>('select * from faq_items where id = $1 for update', [req.params.id])).rows[0];
      if (!before) return false;
      const after = (await t.query<any>('update faq_items set question = $2, answer = $3, position = $4, active = $5, updated_at = now() where id = $1 returning *', [req.params.id, p.data.pergunta, p.data.resposta, p.data.posicao, p.data.ativa])).rows[0];
      await audit(t, { ...actor(req), action: 'faq.editar', entity: 'faq_items', entityId: req.params.id, before, after });
      return true;
    });
    if (!ok) return reply.code(404).send({ erro: 'Pergunta não encontrada.' });
    return { ok: true };
  });

  app.delete<{ Params: { id: string } }>('/api/admin/faq/:id', soAdmin, async (req, reply) => {
    if (!isUuid(req.params.id)) return reply.code(404).send({ erro: 'Pergunta não encontrada.' });
    const ok = await db.tx(async (t) => {
      const before = (await t.query<any>('delete from faq_items where id = $1 returning *', [req.params.id])).rows[0];
      if (!before) return false;
      await audit(t, { ...actor(req), action: 'faq.excluir', entity: 'faq_items', entityId: req.params.id, before });
      return true;
    });
    if (!ok) return reply.code(404).send({ erro: 'Pergunta não encontrada.' });
    return { ok: true };
  });

  // ───── Banners do carrossel do início ─────
  // Link: caminho do app (ex.: /vip) ou endereço https. Período e público decidem quem vê.
  const linkBanner = z.string().trim().max(300).refine((v) => /^\/[\w\-/?=&.#]*$/.test(v) || /^https:\/\/[^\s"'<>]+$/.test(v), 'Link inválido. Use um caminho do app (ex.: /vip) ou um endereço https.');
  const bannerBody = z.object({
    titulo: z.string().trim().min(1, 'Dê um nome ao banner.').max(120),
    midiaId: uuidOrNull,
    link: linkBanner,
    linkVip: z.union([linkBanner, z.literal('')]).nullable().optional(),
    publico: z.enum(['todas', 'gratuitas', 'vip']),
    posicao: z.coerce.number().int().min(0).max(999),
    ativo: z.boolean(),
    inicio: z.string().datetime({ offset: true }).nullable().optional().or(z.literal('')),
    fim: z.string().datetime({ offset: true }).nullable().optional().or(z.literal('')),
  });
  const bannerView = (b: any) => ({
    id: b.id, titulo: b.title, midiaId: b.media_id, imagem: b.media_id ? mediaUrl(b.media_id) : b.image_path, link: b.link, linkVip: b.link_vip,
    publico: b.audience, posicao: b.position, ativo: b.active, inicio: b.starts_at, fim: b.ends_at,
  });
  const bannerValores = (d: z.infer<typeof bannerBody>) => [d.titulo, d.midiaId ?? null, d.link, d.linkVip || null, d.publico, d.posicao, d.ativo, d.inicio || null, d.fim || null];

  app.get('/api/admin/banners', soAdmin, async () => {
    const r = await db.query('select * from banners order by position, created_at');
    return { banners: r.rows.map(bannerView) };
  });

  app.post('/api/admin/banners', soAdmin, async (req, reply) => {
    const p = bannerBody.safeParse(req.body);
    if (!p.success) return reply.code(400).send({ erro: p.error.issues[0]!.message });
    if (!p.data.midiaId) return reply.code(400).send({ erro: 'Envie a imagem do banner.' });
    const id = await db.tx(async (t) => {
      const b = (await t.query<any>(
        `insert into banners (title, media_id, link, link_vip, audience, position, active, starts_at, ends_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning *`, bannerValores(p.data))).rows[0];
      await audit(t, { ...actor(req), action: 'banner.criar', entity: 'banners', entityId: b.id, after: b });
      return b.id as string;
    });
    return reply.code(201).send({ id });
  });

  app.put<{ Params: { id: string } }>('/api/admin/banners/:id', soAdmin, async (req, reply) => {
    const p = bannerBody.safeParse(req.body);
    if (!p.success || !isUuid(req.params.id)) return reply.code(400).send({ erro: p.success ? 'Banner não encontrado.' : p.error.issues[0]!.message });
    const ok = await db.tx(async (t) => {
      const before = (await t.query<any>('select * from banners where id = $1 for update', [req.params.id])).rows[0];
      if (!before) return false;
      // Sem imagem nova, mantém a atual (envio anterior ou arquivo do app).
      const v = bannerValores(p.data); if (!p.data.midiaId) v[1] = before.media_id;
      const after = (await t.query<any>(
        `update banners set title = $2, media_id = $3, link = $4, link_vip = $5, audience = $6, position = $7, active = $8, starts_at = $9, ends_at = $10,
                image_path = case when $3::uuid is not null and $3::uuid is distinct from media_id then null else image_path end, updated_at = now()
          where id = $1 returning *`, [req.params.id, ...v])).rows[0];
      await audit(t, { ...actor(req), action: 'banner.editar', entity: 'banners', entityId: req.params.id, before, after });
      return true;
    });
    if (!ok) return reply.code(404).send({ erro: 'Banner não encontrado.' });
    return { ok: true };
  });

  app.delete<{ Params: { id: string } }>('/api/admin/banners/:id', soAdmin, async (req, reply) => {
    if (!isUuid(req.params.id)) return reply.code(404).send({ erro: 'Banner não encontrado.' });
    const ok = await db.tx(async (t) => {
      const before = (await t.query<any>('delete from banners where id = $1 returning *', [req.params.id])).rows[0];
      if (!before) return false;
      await audit(t, { ...actor(req), action: 'banner.excluir', entity: 'banners', entityId: req.params.id, before });
      return true;
    });
    if (!ok) return reply.code(404).send({ erro: 'Banner não encontrado.' });
    return { ok: true };
  });

  // ───── Benefícios do Clube VIP (páginas individuais) ─────
  const textoLongo = (max: number) => z.string().max(max).transform((v) => v.replace(/\r/g, '').trim());
  const beneficioBody = z.object({
    nome: z.string().trim().min(2, 'Digite o nome do benefício.').max(80),
    titulo: z.string().trim().min(2, 'Digite o título.').max(120),
    descricao: textoLongo(2000),
    comoFunciona: textoLongo(2000),
    regulamento: textoLongo(4000),
    botaoTexto: z.string().trim().max(60),
    botaoDestino: z.union([linkBanner, z.literal('')]),
    bannerId: uuidOrNull,
    posicao: z.coerce.number().int().min(0).max(999),
    visivel: z.boolean(),
    status: z.enum(['ativo', 'inativo', 'em_breve']),
  }).refine((b) => !b.botaoTexto === !b.botaoDestino, { message: 'Preencha o texto e o destino do botão, ou deixe os dois vazios.' });

  app.get('/api/admin/beneficios', soAdmin, async () => {
    const r = await db.query<LinhaBeneficio>(`${SELECT_BENEFICIO} order by x.posicao, x.slug`);
    return {
      marcadores: MARCADORES,
      beneficios: r.rows.map((x) => ({
        slug: x.slug, nome: x.nome, titulo: x.titulo, descricao: x.descricao, comoFunciona: x.como_funciona, regulamento: x.regulamento,
        botaoTexto: x.botao_texto, botaoDestino: x.botao_destino, bannerId: x.banner_id, bannerImagem: imagemBanner(x),
        posicao: x.posicao, visivel: x.visivel, status: x.status,
      })),
    };
  });

  app.put<{ Params: { slug: string } }>('/api/admin/beneficios/:slug', soAdmin, async (req, reply) => {
    const p = beneficioBody.safeParse(req.body);
    if (!p.success) return reply.code(400).send({ erro: p.error.issues[0]!.message });
    const b = p.data;
    const r = await db.tx(async (t) => {
      const antes = (await t.query('select * from beneficios where slug = $1 for update', [req.params.slug])).rows[0];
      if (!antes) return null;
      await t.query(
        `update beneficios set nome=$2, titulo=$3, descricao=$4, como_funciona=$5, regulamento=$6, botao_texto=$7, botao_destino=$8,
                banner_id=$9, posicao=$10, visivel=$11, status=$12, updated_at=now() where slug=$1`,
        [req.params.slug, b.nome, b.titulo, b.descricao, b.comoFunciona, b.regulamento, b.botaoTexto, b.botaoDestino, b.bannerId ?? null, b.posicao, b.visivel, b.status]);
      await audit(t, { ...actor(req), action: 'beneficio.editar', entity: 'beneficios', entityId: req.params.slug, before: antes, after: b });
      return true;
    });
    if (!r) return reply.code(404).send({ erro: 'Benefício não encontrado.' });
    return { ok: true };
  });

  // ───── Clientes ─────
  app.get<{ Querystring: { busca?: string } }>('/api/admin/clientes', equipe, async (req) => {
    const busca = String(req.query.busca ?? '').trim().slice(0, 80);
    const dig = busca.replace(/\D/g, '');
    const r = await db.query<any>(
      `select id, name, phone, email, created_at, blocked_at from users
        where role = 'cliente' and deleted_at is null
          and ($1 = '' or name ilike '%' || $1 || '%' or lower(coalesce(email, '')) like '%' || lower($1) || '%' or ($2 <> '' and phone like '%' || $2 || '%'))
        order by created_at desc limit 200`,
      [busca, dig.length >= 4 ? dig : ''],
    );
    const total = Number((await db.query<{ n: string }>(`select count(*)::text n from users where role = 'cliente' and deleted_at is null`)).rows[0]!.n);
    return { total, clientes: r.rows.map((c) => ({ id: c.id, nome: c.name, whatsapp: c.phone, email: c.email, desde: c.created_at, bloqueada: !!c.blocked_at })) };
  });

  // Senha provisória para quem esqueceu: mostrada uma vez para a equipe mandar à cliente no WhatsApp.
  app.post<{ Params: { id: string } }>('/api/admin/clientes/:id/senha-provisoria', equipe, async (req, reply) => {
    if (!isUuid(req.params.id)) return reply.code(404).send({ erro: 'Cliente não encontrada.' });
    const senha = randomCode(8);
    const ok = await db.tx(async (t) => {
      const r = await t.query(`update users set password_hash = $2, must_change_password = true, updated_at = now() where id = $1 and role = 'cliente' and deleted_at is null`, [req.params.id, await hashPassword(senha)]);
      if (!r.rowCount) return false;
      await t.query('delete from sessions where user_id = $1', [req.params.id]);
      await audit(t, { ...actor(req), action: 'cliente.senha_provisoria', entity: 'users', entityId: req.params.id });
      return true;
    });
    if (!ok) return reply.code(404).send({ erro: 'Cliente não encontrada.' });
    return { senha };
  });

  // ───── Lista de interesse no VIP ─────
  app.get('/api/admin/vip-interesse', soAdmin, async () => {
    const r = await db.query('select name, whatsapp, created_at from vip_waitlist order by created_at desc limit 1000');
    return { pessoas: r.rows.map((x: any) => ({ nome: x.name, whatsapp: x.whatsapp, em: x.created_at })) };
  });

  // ───── Configurações gerais ─────
  const configBody = z.object({
    store_url: z.string().trim().max(200).refine((v) => v === '' || /^https:\/\/[^\s]+$/.test(v), 'O link da loja precisa começar com https://'),
    whatsapp_number: z.string().trim().max(20).refine((v) => v === '' || !!normalizePhone(v), 'WhatsApp inválido.'),
    support_response_hours: z.coerce.number().int().min(1).max(240),
    home_hero_media_id: uuidOrNull,
    video_vip_media_id: uuidOrNull.optional(),
    // Valores dos benefícios (usados nas regras e nos textos das páginas). Mudanças não alteram o que já foi conquistado:
    // cada comissão guarda o próprio valor e a própria data de liberação.
    vip_discount_cents: z.coerce.number().int().min(0).max(100000).optional(),
    vip_kits_per_month: z.coerce.number().int().min(0).max(100).optional(),
    referral_commission_cents: z.coerce.number().int().min(0).max(100000).optional(),
    referral_release_days: z.coerce.number().int().min(0).max(90).optional(),
    payout_min_cents: z.coerce.number().int().min(0).max(100000).optional(),
    payout_days: z.coerce.number().int().min(1).max(60).optional(),
    loyalty_stamps_required: z.coerce.number().int().min(1).max(50).optional(),
    loyalty_discount_percent: z.coerce.number().int().min(1).max(100).optional(),
    loyalty_grace_days: z.coerce.number().int().min(0).max(365).optional(),
    // Notificações programadas (boas-vindas + convite VIP), editáveis pela Jessica:
    push_mensagens: z.object({
      boasVindasTitulo: z.string().trim().min(3).max(45),
      boasVindasTexto: z.string().trim().min(3).max(110),
      conviteTitulo: z.string().trim().min(3).max(45),
      conviteTexto: z.string().trim().min(3).max(110),
      conviteHorasDepois: z.coerce.number().int().min(0).max(72),
      conviteDiario: z.boolean(),
    }).optional(),
  });

  app.get('/api/admin/config', soAdmin, async () => {
    const r = await db.query<{ key: string; value: unknown }>(`select key, value from settings where key = any($1)`, [Object.keys(configBody.shape)]);
    const c = Object.fromEntries(r.rows.map((x) => [x.key, x.value]));
    return { config: { ...c, home_hero_url: mediaUrl(c.home_hero_media_id as string | null), video_vip_url: mediaUrl(c.video_vip_media_id as string | null) } };
  });

  app.put('/api/admin/config', soAdmin, async (req, reply) => {
    const p = configBody.safeParse(req.body);
    if (!p.success) return reply.code(400).send({ erro: p.error.issues[0]!.message });
    const values = { ...p.data, whatsapp_number: p.data.whatsapp_number ? normalizePhone(p.data.whatsapp_number) : '', home_hero_media_id: p.data.home_hero_media_id ?? null };
    await db.tx(async (t) => {
      for (const [key, value] of Object.entries(values)) {
        if (value === undefined) continue;
        const before = (await t.query<any>('select value from settings where key = $1', [key])).rows[0]?.value;
        if (JSON.stringify(before) === JSON.stringify(value)) continue;
        await t.query(
          `insert into settings (key, value, updated_at, updated_by) values ($1, $2, now(), $3)
           on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by`,
          [key, JSON.stringify(value), req.user!.id],
        );
        await audit(t, { ...actor(req), action: 'config.alterar', entity: 'settings', entityId: key, before, after: value });
      }
    });
    return { ok: true };
  });

  // ───── Auditoria ─────
  app.get('/api/admin/auditoria', soAdmin, async () => {
    const r = await db.query(
      `select a.action, a.entity, a.entity_id, a.reason, a.created_at, u.name as quem
         from audit_log a left join users u on u.id = a.actor_user_id order by a.id desc limit 200`,
    );
    return { registros: r.rows };
  });
}
