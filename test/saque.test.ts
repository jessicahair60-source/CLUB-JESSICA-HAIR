import { describe, it, expect, beforeAll } from 'vitest';
import { setup, createStaff, login, cliente } from './helpers.js';
import { chavePix } from '../src/saque.js';

describe('saque das comissões por Pix', () => {
  let ctx: Awaited<ReturnType<typeof setup>>;
  let admin: { cookie: string };
  let vip: { cookie: string };
  let idVip = '';

  async function creditar(centavos: number, chave: string) {
    await ctx.db.query(
      `insert into wallet_entries (user_id, kind, amount_cents, status, idempotency_key) values ($1, 'comissao', $2, 'disponivel', $3)`,
      [idVip, centavos, chave]);
  }

  beforeAll(async () => {
    ctx = await setup();
    admin = await login(ctx.app, await createStaff(ctx.db, 'admin', 'adm@saque.com'));
    vip = await cliente(ctx.app, '37966660000');
    await ctx.db.query(`update users set name = 'Carla Mendes' where phone = '37966660000'`);
    idVip = (await ctx.db.query<{ id: string }>(`select id from users where phone = '37966660000'`)).rows[0]!.id;
    // Hoje não há mínimo (decisão de 13/12/2026), mas o painel pode definir um; aqui testamos com R$ 20.
    await ctx.db.query(`update settings set value = '2000'::jsonb where key = 'payout_min_cents'`);
  });

  it('confere as chaves Pix', () => {
    expect(chavePix('cpf', '529.982.247-25')).toBe('52998224725');
    expect(chavePix('cpf', '111.111.111-11')).toBeNull();
    expect(chavePix('telefone', '(37) 96666-0000')).toBe('37966660000');
    expect(chavePix('email', 'Carla@Exemplo.com')).toBe('carla@exemplo.com');
    expect(chavePix('email', 'carla@')).toBeNull();
    expect(chavePix('aleatoria', '123e4567-e89b-12d3-a456-426614174000')).toBe('123e4567-e89b-12d3-a456-426614174000');
  });

  it('não deixa sacar abaixo do mínimo nem sem confirmar que a chave é dela', async () => {
    await creditar(1000, 'c1');
    const pouco = await ctx.app.inject({ method: 'POST', url: '/api/indicacao/saque', headers: vip, payload: { tipo: 'cpf', chave: '52998224725', emMeuNome: true } });
    expect(pouco.statusCode).toBe(409);
    expect(pouco.json().erro).toMatch(/mínimo/);
    await creditar(1000, 'c2');
    const semConfirmar = await ctx.app.inject({ method: 'POST', url: '/api/indicacao/saque', headers: vip, payload: { tipo: 'cpf', chave: '52998224725' } });
    expect(semConfirmar.statusCode).toBe(400);
    expect(semConfirmar.json().erro).toMatch(/no seu nome/);
    const chaveRuim = await ctx.app.inject({ method: 'POST', url: '/api/indicacao/saque', headers: vip, payload: { tipo: 'cpf', chave: '123', emMeuNome: true } });
    expect(chaveRuim.statusCode).toBe(400);
  });

  it('saca todo o saldo, a equipe vê no painel com prazo de 5 dias e marca como pago', async () => {
    const r = await ctx.app.inject({ method: 'POST', url: '/api/indicacao/saque', headers: vip, payload: { tipo: 'cpf', chave: '529.982.247-25', emMeuNome: true } });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ valorCentavos: 2000, prazoDias: 5 });
    // Saldo zera na hora e não dá para pedir dois saques.
    const ind = (await ctx.app.inject({ url: '/api/indicacao', headers: vip })).json();
    expect(ind.saldoCentavos).toBe(0);
    expect(ind.saques[0]).toMatchObject({ valorCentavos: 2000, status: 'solicitado' });
    await creditar(3000, 'c3');
    expect((await ctx.app.inject({ method: 'POST', url: '/api/indicacao/saque', headers: vip, payload: { tipo: 'cpf', chave: '52998224725', emMeuNome: true } })).statusCode).toBe(409);

    const lista = (await ctx.app.inject({ url: '/api/gestao/saques', headers: admin })).json();
    expect(lista.saques).toHaveLength(1);
    const s = lista.saques[0];
    expect(s).toMatchObject({ cliente: 'Carla Mendes', titular: 'Carla Mendes', tipoPix: 'cpf', chavePix: '52998224725', valorCentavos: 2000, whatsapp: '37966660000' });
    const dias = (new Date(s.prazo).getTime() - new Date(s.pedidoEm).getTime()) / 86400000;
    expect(dias).toBe(5);

    expect((await ctx.app.inject({ method: 'POST', url: `/api/gestao/saques/${s.id}/pago`, headers: admin })).statusCode).toBe(200);
    expect((await ctx.app.inject({ method: 'POST', url: `/api/gestao/saques/${s.id}/pago`, headers: admin })).statusCode).toBe(409);
    expect((await ctx.app.inject({ url: '/api/gestao/saques', headers: admin })).json().saques).toHaveLength(0);
    expect((await ctx.app.inject({ url: '/api/indicacao', headers: vip })).json().saques[0].status).toBe('pago');
  });

  it('saque recusado devolve o valor para o saldo, com o motivo para a cliente', async () => {
    const r = await ctx.app.inject({ method: 'POST', url: '/api/indicacao/saque', headers: vip, payload: { tipo: 'email', chave: 'outra@pessoa.com', emMeuNome: true } });
    expect(r.json().valorCentavos).toBe(3000);
    const id = (await ctx.app.inject({ url: '/api/gestao/saques', headers: admin })).json().saques[0].id;
    expect((await ctx.app.inject({ method: 'POST', url: `/api/gestao/saques/${id}/recusar`, headers: admin, payload: { motivo: '' } })).statusCode).toBe(400);
    expect((await ctx.app.inject({ method: 'POST', url: `/api/gestao/saques/${id}/recusar`, headers: admin, payload: { motivo: 'A chave Pix está no nome de outra pessoa.' } })).statusCode).toBe(200);
    const ind = (await ctx.app.inject({ url: '/api/indicacao', headers: vip })).json();
    expect(ind.saldoCentavos).toBe(3000);
    expect(ind.saques[0]).toMatchObject({ status: 'recusado', motivo: 'A chave Pix está no nome de outra pessoa.' });
    const log = await ctx.db.query<{ action: string }>(`select action from audit_log where action like 'saque.%' order by created_at`);
    expect(log.rows.map((x) => x.action)).toEqual(['saque.pago', 'saque.recusado']);
  });

  it('cliente não mexe nos saques da administração', async () => {
    expect((await ctx.app.inject({ url: '/api/gestao/saques', headers: vip })).statusCode).toBe(403);
  });
});
