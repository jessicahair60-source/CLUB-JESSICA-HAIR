import { describe, it, expect, beforeAll } from 'vitest';
import { setup, cliente } from './helpers.js';
import { cupomRecompensa } from '../src/clube.js';

describe('cartão fidelidade no ar', () => {
  let ctx: Awaited<ReturnType<typeof setup>>;
  let cliId = '';

  beforeAll(async () => {
    ctx = await setup();
    await cliente(ctx.app, '37966665555');
    cliId = (await ctx.db.query<{ id: string }>(`select id from users where phone = '37966665555'`)).rows[0]!.id;
  });

  it('benefício ativo na configuração pública', async () => {
    const c = (await ctx.app.inject({ url: '/api/config' })).json();
    expect(c.fidelidadeAtiva).toBe(true);
    expect(c.loyaltyStampsRequired).toBe(10);
    expect(c.loyaltyDiscountPercent).toBe(50);
  });

  it('cartão completo gera cupom de recompensa uma vez só', async () => {
    await ctx.db.query(
      `insert into loyalty_cycles (user_id, number, reward_status, completed_at) values ($1, 1, 'disponivel', now())`, [cliId]);
    let criados = 0;
    const nsFalso: any = { criarCupomPercentual: async () => { criados++; return 'cupom-1'; } };
    const r1 = await cupomRecompensa(ctx.db, nsFalso, cliId);
    expect(r1?.percentual).toBe(50);
    expect(r1?.codigo).toMatch(/^FIDELIDADE/);
    const r2 = await cupomRecompensa(ctx.db, nsFalso, cliId);
    expect(r2?.codigo).toBe(r1?.codigo);
    expect(criados).toBe(1);
  });
});
