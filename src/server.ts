import Fastify, { type FastifyInstance } from 'fastify';
import cookie from '@fastify/cookie';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Db } from './db.js';
import type { Env } from './env.js';
import { loadUser, SESSION_COOKIE } from './auth.js';
import { publicRoutes } from './routes/public.js';
import { adminRoutes } from './routes/admin.js';
import { gestaoRoutes } from './routes/gestao.js';
import { Nuvemshop } from './nuvemshop.js';

export interface AppDeps {
  db: Db;
  env: Env;
  /** Só para testes: substitui o fetch usado para falar com a Frenet. */
  fetchFrenet?: typeof fetch;
  /** Só para testes: substitui o fetch usado para falar com a Nuvemshop. */
  fetchNuvemshop?: typeof fetch;
  /** Preenchido pelo buildApp quando há token da Nuvemshop no .env. */
  nuvemshop?: Nuvemshop | null;
}

const PUBLIC_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "style-src-attr 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data: blob: https://*.mitiendanube.com https://*.nuvemshop.com.br",
  "media-src 'self' blob:",
  "connect-src 'self'",
  'frame-src https://www.youtube-nocookie.com https://player.vimeo.com',
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

export async function buildApp(deps: AppDeps): Promise<FastifyInstance> {
  const { env, db } = deps;
  if (deps.nuvemshop === undefined) {
    deps.nuvemshop = env.NUVEMSHOP_TOKEN && env.NUVEMSHOP_LOJA_ID
      ? new Nuvemshop({ token: env.NUVEMSHOP_TOKEN, lojaId: env.NUVEMSHOP_LOJA_ID, fetch: deps.fetchNuvemshop })
      : null;
  }
  const app = Fastify({
    logger: env.NODE_ENV === 'test' ? false : { level: 'info', redact: ['req.headers.cookie', 'req.headers.authorization'] },
    trustProxy: (_endereco: string, salto: number) => salto < env.TRUST_PROXY, // só o(s) proxy(s) HTTPS da frente (Dokploy/Traefik); impede falsificar o IP
    bodyLimit: 256 * 1024,
  });

  await app.register(cookie, { secret: env.SESSION_SECRET || undefined });
  await app.register(multipart);
  await app.register(rateLimit, { global: true, max: 300, timeWindow: '1 minute' });

  const publicHost = (() => { try { return new URL(env.PUBLIC_URL).host; } catch { return ''; } })();
  app.decorateRequest('user', null);
  app.addHook('onRequest', async (req, reply) => {
    // Proteção contra envio de formulário por outro site (CSRF): pedidos que alteram dados precisam vir do próprio app.
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.url.startsWith('/api/')) {
      const origin = req.headers.origin;
      const host = env.NODE_ENV === 'production' ? publicHost : (req.headers['x-forwarded-host'] ?? req.headers.host);
      if (origin && (() => { try { return new URL(origin).host !== host; } catch { return true; } })()) {
        return reply.code(403).send({ erro: 'Origem não permitida.' });
      }
      if (req.headers['sec-fetch-site'] === 'cross-site') return reply.code(403).send({ erro: 'Origem não permitida.' });
    }
    req.user = await loadUser(db, req.cookies[SESSION_COOKIE]);
  });

  app.addHook('onSend', async (req, reply, payload) => {
    reply.header('x-content-type-options', 'nosniff');
    reply.header('referrer-policy', 'strict-origin-when-cross-origin');
    reply.header('permissions-policy', 'camera=(), microphone=(), geolocation=()');
    if (env.NODE_ENV === 'production') reply.header('strict-transport-security', 'max-age=31536000; includeSubDomains');
    const type = String(reply.getHeader('content-type') ?? '');
    if (type.startsWith('text/html')) reply.header('content-security-policy', CSP);
    if (req.url.startsWith('/api/')) reply.header('cache-control', 'no-store');
    // Páginas da equipe não aparecem no Google.
    if (/^\/(admin|gestao)(\/|$|\?)/.test(req.url)) reply.header('x-robots-tag', 'noindex, nofollow');
    return payload;
  });

  app.setErrorHandler((err: any, req, reply) => {
    if (err.statusCode === 429) return reply.code(429).send({ erro: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.' });
    if (err.validation || err.statusCode === 400) return reply.code(400).send({ erro: 'Dados inválidos.' });
    if (err.statusCode === 413) return reply.code(413).send({ erro: 'Arquivo ou envio grande demais.' });
    req.log.error(err);
    return reply.code(500).send({ erro: 'Algo deu errado do nosso lado. Tente de novo em instantes.' });
  });

  // Vídeo de boas-vindas da página inicial (guardado em base64 no repositório).
  let videoBoasVindas: Buffer | null = null;
  app.get('/videos/boas-vindas.mp4', async (req, reply) => {
    if (!videoBoasVindas) {
      const { readFile } = await import('node:fs/promises');
      const { join } = await import('node:path');
      const b64 = (await readFile(join(PUBLIC_DIR, 'videos', 'boas-vindas-1.b64'), 'utf8')) + (await readFile(join(PUBLIC_DIR, 'videos', 'boas-vindas-2.b64'), 'utf8'));
      videoBoasVindas = Buffer.from(b64.replace(/\s/g, ''), 'base64');
    }
    const total = videoBoasVindas.length;
    const range = req.headers.range;
    reply.header('accept-ranges', 'bytes').header('content-type', 'video/mp4').header('cache-control', 'public, max-age=86400');
    const m = range ? /bytes=(\d+)-(\d*)/.exec(range) : null;
    if (m) {
      const ini = Number(m[1]); const fim = m[2] ? Math.min(Number(m[2]), total - 1) : total - 1;
      return reply.code(206).header('content-range', `bytes ${ini}-${fim}/${total}`).header('content-length', String(fim - ini + 1)).send(videoBoasVindas.subarray(ini, fim + 1));
    }
    return reply.header('content-length', String(total)).send(videoBoasVindas);
  });

  // Saúde pública (sem dado sensível): confirma que o servidor e o banco respondem
  // e qual versão está no ar — manter igual à VERSAO do public/sw.js.
  app.get('/saude', async (req, reply) => {
    try {
      await Promise.race([
        db.query('select 1'),
        new Promise((_, rejeitar) => setTimeout(() => rejeitar(new Error('banco lento')), 3_000)),
      ]);
      return { ok: true, versao: 'jh-v168' };
    } catch {
      return reply.code(503).send({ ok: false, versao: 'jh-v168' });
    }
  });

  await publicRoutes(app, deps);
  await adminRoutes(app, deps);
  await gestaoRoutes(app, deps);

  await app.register(fastifyStatic, {
    root: PUBLIC_DIR,
    index: false,
    wildcard: false,
    setHeaders(res: any, path: string) {
      if (path.endsWith('sw.js') || path.endsWith('app.js') || path.endsWith('app.css') || path.endsWith('.html') || path.endsWith('manifest.webmanifest')) res.header('cache-control', 'no-cache');
      else res.header('cache-control', 'public, max-age=3600');
    },
  });
  // Arquivos da pasta public (css, js, ícones...).
  app.get('/*', async (req, reply) => {
    const path = (req.params as any)['*'] as string;
    if ((/^[\w./-]+\.(js|css|png|webp|jpg|svg|webmanifest|ico|txt|woff2)$/.test(path) || /^legal\/[\w-]+\.html$/.test(path)) && !path.includes('..')) {
      return reply.sendFile(path);
    }
    if (path.startsWith('api/')) return reply.code(404).send({ erro: 'Não encontrado.' });
    // Painel da equipe e app das clientes são páginas separadas.
    if (path === 'admin' || path.startsWith('admin/')) return reply.type('text/html').sendFile('admin.html');
    if (path === 'gestao' || path === 'gestao/') return reply.type('text/html').sendFile('gestao.html');
    return reply.type('text/html').sendFile('index.html');
  });

  return app;
}
