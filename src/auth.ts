import type { FastifyReply, FastifyRequest } from 'fastify';
import type { Db } from './db.js';
import { newToken, sha256 } from './security.js';

export const SESSION_COOKIE = 'jh_sessao';
const SESSION_DAYS = 14;

export type Role = 'cliente' | 'atendente' | 'admin';
export interface SessionUser {
  id: string;
  name: string;
  email: string | null;
  role: Role;
}

declare module 'fastify' {
  interface FastifyRequest {
    user: SessionUser | null;
  }
}

export async function createSession(db: Db, userId: string, req: FastifyRequest): Promise<{ token: string; expires: Date }> {
  const token = newToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await db.query('insert into sessions (id, user_id, expires_at, ip, user_agent) values ($1, $2, $3, $4, $5)', [
    sha256(token),
    userId,
    expires,
    req.ip,
    String(req.headers['user-agent'] ?? '').slice(0, 300),
  ]);
  return { token, expires };
}

export function setSessionCookie(reply: FastifyReply, token: string, expires: Date, secure: boolean) {
  reply.setCookie(SESSION_COOKIE, token, { path: '/', httpOnly: true, sameSite: 'lax', secure, expires });
}

export async function loadUser(db: Db, token: string | undefined): Promise<SessionUser | null> {
  if (!token || token.length > 100) return null;
  const r = await db.query<SessionUser>(
    `select u.id, u.name, u.email, u.role
       from sessions s join users u on u.id = s.user_id
      where s.id = $1 and s.expires_at > now() and u.blocked_at is null and u.deleted_at is null`,
    [sha256(token)],
  );
  return r.rows[0] ?? null;
}

export async function destroySession(db: Db, token: string | undefined) {
  if (token) await db.query('delete from sessions where id = $1', [sha256(token)]);
}

/** Bloqueia a rota para quem não tem um dos papéis. Sempre checado no servidor. */
export function requireRole(...roles: Role[]) {
  return async (req: FastifyRequest, reply: FastifyReply) => {
    if (!req.user) return reply.code(401).send({ erro: 'Entre na sua conta para continuar.' });
    if (!roles.includes(req.user.role)) return reply.code(403).send({ erro: 'Você não tem permissão para isso.' });
  };
}

/** Qualquer pessoa logada (cliente ou equipe). */
export async function requireLogin(req: FastifyRequest, reply: FastifyReply) {
  if (!req.user) return reply.code(401).send({ erro: 'Entre na sua conta para continuar.' });
}
