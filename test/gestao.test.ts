import { describe, it, expect, beforeAll } from 'vitest';
import { setup, createStaff, login, cliente } from './helpers.js';

describe('área administrativa (/gestao)', () => {
  let ctx: Awaited<ReturnType<typeof setup>>;
  let admin: { cookie: string };
  let idMaria = '';
  let idAna = '';

  beforeAll(async () => {
    ctx = await setup();
    admin = await login(ctx.app, await createStaff(ctx.db, 'admin', 'adm@gestao.com'));
    await cliente(ctx.app, '37911112222');
    await ctx.db.query(`update users set name = 'Maria Souza' where phone = '37911112222'`);
    await cliente(ctx.app, '37933334444');
    await ctx.db.query(`update users set name = 'Ana Lima' where phone = '37933334444'`);
    idMaria = (await ctx.db.query<{ id: string }>(`select id from users where phone = '37911112222'`)).rows[0]!.id;
    idAna = (await ctx.db.query<{ id: string }>(`select id from users where phone = '37933334444'`)).rows[0]!.id;
    await ctx.db.query('update users set referred_by = $1 where id = $2', [idMaria, idAna]);
  });

  it('abre a página separada', async () => {
    const r = await ctx.app.inject({ url: '/gestao' });
    expect(r.statusCode).toBe(200);
    expect(r.body).toContain('/gestao.js');
  });

  it('só a administração vê os dados', async () => {
    expect((await ctx.app.inject({ url: '/api/gestao/clientes' })).statusCode).toBe(401);
    const c = await cliente(ctx.app, '37955556666');
    expect((await ctx.app.inject({ url: '/api/gestao/clientes', headers: c })).statusCode).toBe(403);
    const at = await login(ctx.app, await createStaff(ctx.db, 'atendente', 'at@gestao.com'));
    expect((await ctx.app.inject({ url: '/api/gestao/clientes', headers: at })).statusCode).toBe(403);
  });

  it('lista nome, WhatsApp e indicações', async () => {
    const r = (await ctx.app.inject({ url: '/api/gestao/clientes?busca=maria', headers: admin })).json();
    expect(r.clientes).toHaveLength(1);
    expect(r.clientes[0]).toMatchObject({ nome: 'Maria Souza', whatsapp: '37911112222', vip: null, indicou: 1 });
    const ana = (await ctx.app.inject({ url: '/api/gestao/clientes?busca=3333', headers: admin })).json().clientes[0];
    expect(ana.indicadaPor).toBe('Maria Souza');
    const ind = (await ctx.app.inject({ url: `/api/gestao/clientes/${idMaria}/indicacoes`, headers: admin })).json();
    expect(ind.pessoas).toEqual([expect.objectContaining({ nome: 'Ana Lima', whatsapp: '37933334444' })]);
    expect(ind.comissoes).toEqual([]);
  });

  it('ativa e desativa o VIP, com auditoria, e lista as membros', async () => {
    const at = await ctx.app.inject({ method: 'POST', url: `/api/gestao/clientes/${idMaria}/vip`, headers: admin, payload: { meses: 3 } });
    expect(at.statusCode).toBe(200);
    const dias = (new Date(at.json().ate).getTime() - Date.now()) / 86400000;
    expect(dias).toBeGreaterThan(85);
    expect(dias).toBeLessThan(95);
    expect((await ctx.app.inject({ method: 'POST', url: `/api/gestao/clientes/${idMaria}/vip`, headers: admin, payload: { meses: 1 } })).statusCode).toBe(409);

    const vip = (await ctx.app.inject({ url: '/api/gestao/clientes?filtro=vip', headers: admin })).json();
    expect(vip.vip).toBe(1);
    expect(vip.clientes.map((c: any) => c.nome)).toEqual(['Maria Souza']);
    expect(vip.clientes[0].vip.manual).toBe(true);

    const des = await ctx.app.inject({ method: 'DELETE', url: `/api/gestao/clientes/${idMaria}/vip`, headers: admin });
    expect(des.statusCode).toBe(200);
    expect((await ctx.app.inject({ url: '/api/gestao/clientes?filtro=vip', headers: admin })).json().clientes).toEqual([]);
    expect((await ctx.app.inject({ method: 'DELETE', url: `/api/gestao/clientes/${idMaria}/vip`, headers: admin })).statusCode).toBe(409);

    const log = await ctx.db.query<{ action: string }>(`select action from audit_log where action like 'vip.%' order by created_at`);
    expect(log.rows.map((x) => x.action)).toEqual(['vip.ativar_manual', 'vip.desativar_manual']);
    // Pode ativar de novo depois de desativar.
    expect((await ctx.app.inject({ method: 'POST', url: `/api/gestao/clientes/${idMaria}/vip`, headers: admin, payload: { meses: 1 } })).statusCode).toBe(200);
  });

  it('cartão VIP: a cliente vê desde quando é membro', async () => {
    const c = await cliente(ctx.app, '37977778888');
    const antes = (await ctx.app.inject({ url: '/api/clube/meu', headers: c })).json();
    expect(antes).toMatchObject({ vip: false, vipDesde: null });
    const id = (await ctx.db.query<{ id: string }>(`select id from users where phone = '37977778888'`)).rows[0]!.id;
    expect((await ctx.app.inject({ method: 'POST', url: `/api/gestao/clientes/${id}/vip`, headers: admin, payload: { meses: 1 } })).statusCode).toBe(200);
    const meu = (await ctx.app.inject({ url: '/api/clube/meu', headers: c })).json();
    expect(meu.vip).toBe(true);
    expect(Math.abs(new Date(meu.vipDesde).getTime() - Date.now())).toBeLessThan(60_000);
  });

  it('não desativa assinatura paga por aqui', async () => {
    await ctx.db.query(`insert into subscriptions (user_id, provider, provider_subscription_id, status, amount_cents, current_period_end) values ($1, 'mercadopago', 'x1', 'ativa', 1490, now() + interval '20 days')`, [idAna]);
    const r = await ctx.app.inject({ method: 'DELETE', url: `/api/gestao/clientes/${idAna}/vip`, headers: admin });
    expect(r.statusCode).toBe(409);
    expect(r.json().erro).toMatch(/provedor de pagamento/);
  });
});
