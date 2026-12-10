import { describe, it, expect } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadEnv } from '../src/env.js';
import { openDb, migrate } from '../src/db.js';
import { buildApp } from '../src/server.js';
import { setup, cliente, createStaff } from './helpers.js';

const PROD = { NODE_ENV: 'production', DATABASE_URL: 'postgres://x', PUBLIC_URL: 'https://app.jessicahair.com.br', SESSION_SECRET: 'k'.repeat(48) };

describe('segurança para subir no ar', () => {
  it('produção não liga sem banco, https e segredo de verdade', () => {
    expect(() => loadEnv({ NODE_ENV: 'production' })).toThrow(/DATABASE_URL/);
    expect(() => loadEnv({ ...PROD, PUBLIC_URL: 'http://app.jessicahair.com.br' })).toThrow(/https/);
    expect(() => loadEnv({ ...PROD, SESSION_SECRET: 'curto' })).toThrow(/SESSION_SECRET/);
    expect(() => loadEnv({ ...PROD, SESSION_SECRET: 'troque-este-texto-'.repeat(3) })).toThrow(/exemplo/);
    expect(loadEnv(PROD).TRUST_PROXY).toBe(1);
  });

  it('em produção só aceita pedidos vindos do próprio endereço do app, com cabeçalhos de proteção', async () => {
    const env = loadEnv({ ...PROD, DATA_DIR: mkdtempSync(join(tmpdir(), 'jh-')) });
    const db = await openDb('memory');
    await migrate(db);
    const app = await buildApp({ db, env: { ...env, DATABASE_URL: 'memory' } });
    const corpo = { whatsapp: '37900001111', senha: 'x' };
    const falso = await app.inject({ method: 'POST', url: '/api/auth/entrar', headers: { origin: 'https://golpe.com', 'x-forwarded-host': 'golpe.com', host: 'golpe.com' }, payload: corpo });
    expect(falso.statusCode).toBe(403);
    const cruzado = await app.inject({ method: 'POST', url: '/api/auth/entrar', headers: { 'sec-fetch-site': 'cross-site' }, payload: corpo });
    expect(cruzado.statusCode).toBe(403);
    const certo = await app.inject({ method: 'POST', url: '/api/auth/entrar', headers: { origin: 'https://app.jessicahair.com.br' }, payload: corpo });
    expect(certo.statusCode).toBe(401);

    const pagina = await app.inject({ url: '/' });
    expect(pagina.headers['strict-transport-security']).toContain('max-age');
    expect(pagina.headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(pagina.headers['x-content-type-options']).toBe('nosniff');
    expect((await app.inject({ url: '/gestao' })).headers['x-robots-tag']).toContain('noindex');
    await app.close();
  });

  it('cookie de login protegido em produção', async () => {
    const env = loadEnv({ ...PROD, DATA_DIR: mkdtempSync(join(tmpdir(), 'jh-')) });
    const db = await openDb('memory');
    await migrate(db);
    const app = await buildApp({ db, env: { ...env, DATABASE_URL: 'memory' } });
    const r = await app.inject({ method: 'POST', url: '/api/clientes/cadastro', payload: { nome: 'Cliente Teste', whatsapp: '37911119999', senha: 'minhasenha', aceite: true } });
    const c = r.cookies.find((x) => x.name === 'jh_sessao')!;
    expect(c).toMatchObject({ httpOnly: true, secure: true, sameSite: 'Lax' });
    await app.close();
  });

  it('trocar a senha desconecta os outros aparelhos', async () => {
    const { app } = await setup();
    const celular = await cliente(app, '37922223333');
    const outro = await app.inject({ method: 'POST', url: '/api/auth/entrar', payload: { whatsapp: '37922223333', senha: 'minhasenha' } });
    const computador = { cookie: `jh_sessao=${outro.cookies.find((x) => x.name === 'jh_sessao')!.value}` };
    expect((await app.inject({ url: '/api/auth/eu', headers: computador })).json().usuario).not.toBeNull();
    const t = await app.inject({ method: 'POST', url: '/api/clientes/senha', headers: celular, payload: { atual: 'minhasenha', nova: 'novasenha1' } });
    expect(t.statusCode).toBe(200);
    expect((await app.inject({ url: '/api/auth/eu', headers: computador })).json().usuario).toBeNull();
    expect((await app.inject({ url: '/api/auth/eu', headers: celular })).json().usuario).not.toBeNull();
  });

  it('muitas senhas erradas travam a conta, mesmo vindo de aparelhos diferentes', async () => {
    const { app, db } = await setup();
    const email = await createStaff(db, 'admin', 'trava@teste.com');
    for (let i = 0; i < 10; i++) {
      const r = await app.inject({ method: 'POST', url: '/api/auth/entrar', remoteAddress: `10.0.0.${i + 1}`, payload: { email, senha: 'errada' } });
      expect(r.statusCode).toBe(401);
    }
    const certa = await app.inject({ method: 'POST', url: '/api/auth/entrar', remoteAddress: '10.0.1.1', payload: { email, senha: 'senha-forte-123' } });
    expect(certa.statusCode).toBe(429);
  });

  it('não dá para fingir outro IP para escapar do limite de tentativas', async () => {
    const { app } = await setup();
    let ultimo = 0;
    for (let i = 0; i < 9; i++) {
      const r = await app.inject({ method: 'POST', url: '/api/auth/entrar', remoteAddress: '10.9.9.9',
        headers: { 'x-forwarded-for': `1.2.3.${i}, 9.9.9.9` }, payload: { whatsapp: `3790000${String(i).padStart(4, '0')}`, senha: 'x' } });
      ultimo = r.statusCode;
    }
    expect(ultimo).toBe(429);
  });
});
