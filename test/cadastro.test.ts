import { describe, it, expect, beforeAll } from 'vitest';
import { setup, createStaff, login } from './helpers.js';

const cadastro = (zap: string, extra: Record<string, unknown> = {}) => ({ nome: 'Maria Souza', whatsapp: zap, senha: 'segredo1', aceite: true, ...extra });

describe('cadastro obrigatório das clientes (WhatsApp + senha)', () => {
  let ctx: Awaited<ReturnType<typeof setup>>;
  beforeAll(async () => { ctx = await setup(); });

  it('sem cadastro, o conteúdo do app fica fechado; a tela de entrar continua abrindo', async () => {
    for (const url of ['/api/manual', '/api/faq', '/api/clube/progresso']) expect((await ctx.app.inject({ url })).statusCode).toBe(401);
    expect((await ctx.app.inject({ url: '/api/config' })).statusCode).toBe(200);
    expect((await ctx.app.inject({ url: '/entrar' })).statusCode).toBe(200);
  });

  it('valida nome, WhatsApp, senha e aceite dos termos', async () => {
    const r = (p: object) => ctx.app.inject({ method: 'POST', url: '/api/clientes/cadastro', payload: p });
    expect((await r(cadastro('123'))).json().erro).toMatch(/WhatsApp válido/);
    expect((await r(cadastro('37999998888', { senha: '123' }))).json().erro).toMatch(/6 caracteres/);
    expect((await r(cadastro('37999998888', { aceite: false }))).json().erro).toMatch(/termos/);
    expect((await r(cadastro('37999998888', { nome: 'A' }))).statusCode).toBe(400);
  });

  it('cria o cadastro, já entra, e a senha fica protegida', async () => {
    const r = await ctx.app.inject({ method: 'POST', url: '/api/clientes/cadastro', payload: cadastro('(37) 99999-1234') });
    expect(r.statusCode).toBe(201);
    const cookie = `jh_sessao=${r.cookies.find((c) => c.name === 'jh_sessao')!.value}`;
    const eu = (await ctx.app.inject({ url: '/api/auth/eu', headers: { cookie } })).json().usuario;
    expect(eu).toMatchObject({ name: 'Maria Souza', role: 'cliente', whatsapp: '37999991234', trocarSenha: false });
    expect((await ctx.app.inject({ url: '/api/manual', headers: { cookie } })).statusCode).toBe(200);
    const u = (await ctx.db.query<any>(`select password_hash, terms_accepted_at from users where phone = '37999991234'`)).rows[0];
    expect(u.password_hash).not.toContain('segredo1');
    expect(u.terms_accepted_at).not.toBeNull();
    // cliente não entra no painel
    expect((await ctx.app.inject({ url: '/api/admin/resumo', headers: { cookie } })).statusCode).toBe(403);
  });

  it('o mesmo WhatsApp não cadastra duas vezes', async () => {
    const r = await ctx.app.inject({ method: 'POST', url: '/api/clientes/cadastro', payload: cadastro('5537999991234') });
    expect(r.statusCode).toBe(409);
    expect(r.json().erro).toMatch(/já tem cadastro/);
  });

  it('entra com WhatsApp e senha (com ou sem máscara); senha errada não entra', async () => {
    const ok = await ctx.app.inject({ method: 'POST', url: '/api/auth/entrar', payload: { whatsapp: '37 99999 1234', senha: 'segredo1' } });
    expect(ok.statusCode).toBe(200);
    const errada = await ctx.app.inject({ method: 'POST', url: '/api/auth/entrar', payload: { whatsapp: '37999991234', senha: 'outra' } });
    expect(errada.statusCode).toBe(401);
    expect(errada.json().erro).toBe('WhatsApp ou senha incorretos.');
  });

  it('cliente troca a própria senha', async () => {
    const ok = await ctx.app.inject({ method: 'POST', url: '/api/auth/entrar', payload: { whatsapp: '37999991234', senha: 'segredo1' } });
    const cookie = `jh_sessao=${ok.cookies.find((c) => c.name === 'jh_sessao')!.value}`;
    expect((await ctx.app.inject({ method: 'POST', url: '/api/clientes/senha', headers: { cookie }, payload: { atual: 'errada', nova: 'novasenha' } })).statusCode).toBe(400);
    expect((await ctx.app.inject({ method: 'POST', url: '/api/clientes/senha', headers: { cookie }, payload: { atual: 'segredo1', nova: 'novasenha' } })).statusCode).toBe(200);
    expect((await ctx.app.inject({ method: 'POST', url: '/api/auth/entrar', payload: { whatsapp: '37999991234', senha: 'novasenha' } })).statusCode).toBe(200);
  });

  it('esqueceu a senha: a equipe gera uma provisória, a cliente entra e precisa criar outra', async () => {
    const admin = await login(ctx.app, await createStaff(ctx.db, 'admin', 'adm@cad.com'));
    const lista = (await ctx.app.inject({ url: '/api/admin/clientes?busca=99999', headers: admin })).json();
    expect(lista.clientes).toHaveLength(1);
    const id = lista.clientes[0].id;
    const r = await ctx.app.inject({ method: 'POST', url: `/api/admin/clientes/${id}/senha-provisoria`, headers: admin, payload: {} });
    expect(r.statusCode).toBe(200);
    const { senha } = r.json();
    expect(senha).toHaveLength(8);
    expect((await ctx.app.inject({ method: 'POST', url: '/api/auth/entrar', payload: { whatsapp: '37999991234', senha: 'novasenha' } })).statusCode).toBe(401);
    const ok = await ctx.app.inject({ method: 'POST', url: '/api/auth/entrar', payload: { whatsapp: '37999991234', senha } });
    const cookie = `jh_sessao=${ok.cookies.find((c) => c.name === 'jh_sessao')!.value}`;
    expect((await ctx.app.inject({ url: '/api/auth/eu', headers: { cookie } })).json().usuario.trocarSenha).toBe(true);
    const aud = (await ctx.db.query<any>(`select count(*)::int n from audit_log where action = 'cliente.senha_provisoria'`)).rows[0];
    expect(aud.n).toBe(1);
  });
});
