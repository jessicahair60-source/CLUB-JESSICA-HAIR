import { describe, it, expect } from 'vitest';
import { setup, createStaff, login, cliente } from './helpers.js';

const idDe = async (db: any, fone: string) => (await db.query("select id from users where phone = $1", [fone])).rows[0].id as string;

describe('páginas dos benefícios', () => {
  it('lista os benefícios e abre cada página com os valores das configurações e o banner cadastrado', async () => {
    const { app } = await setup();
    const cli = await cliente(app, '37910001000');
    const lista = (await app.inject({ url: '/api/beneficios', headers: cli })).json();
    expect(lista.vip).toBe(false);
    expect(lista.beneficios.map((b: any) => b.slug)).toEqual(['descontos', 'influencer', 'carteira', 'fidelidade', 'cupons', 'sorteios']);

    const inf = (await app.inject({ url: '/api/beneficios/influencer', headers: cli })).json().beneficio;
    expect(inf.titulo).toBe('Indique nossos cabelos e ganhe dinheiro!');
    expect(inf.comoFunciona).toHaveLength(5);
    expect(inf.comoFunciona[2]).toBe('Ganhe R$ 10,00 por pedido elegível.');
    expect(inf.regulamento).toContain('A comissão será liberada 7 dias após a confirmação do pagamento do pedido indicado.');
    expect(inf.banner.imagem).toBe('/inicio/banners/influencer.webp');
    expect(inf.botao).toEqual({ texto: 'Quero ser influencer', link: '/indicar' });

    const sort = (await app.inject({ url: '/api/beneficios/sorteios', headers: cli })).json().beneficio;
    expect(sort.status).toBe('em_breve');
    expect(sort.botao).toBeNull();
    expect((await app.inject({ url: '/api/beneficios/fidelidade', headers: cli })).json().beneficio.status).toBe('em_breve');
    expect((await app.inject({ url: '/api/config' })).json().fidelidadeAtiva).toBe(false);

    const reg = (await app.inject({ url: '/api/beneficios/assinatura', headers: cli })).json().beneficio;
    expect(reg.regulamento[0]).toBe('Mensalidade de R$ 14,90.');
    expect(reg.descricao[0]).toBe('Sentiremos sua falta! 💕');
    expect(reg.descricao.join(' ')).toContain('até 90 dias');

    // Banners do carrossel abrem as mesmas páginas.
    const ban = (await app.inject({ url: '/api/banners', headers: cli })).json().banners;
    expect(ban.map((b: any) => b.link)).toEqual(['/vip', '/beneficios/influencer', '/beneficios/descontos', '/beneficios/sorteios', '/beneficios/fidelidade']);
    expect((await app.inject({ url: '/api/beneficios/fidelidade', headers: cli })).json().beneficio.banner.imagem).toBe('/inicio/banners/cartao-fidelidade.webp');
    expect((await app.inject({ url: '/api/beneficios/descontos', headers: cli })).json().beneficio.banner.imagem).toBe('/inicio/banners/descontos-exclusivos.webp');
    expect((await app.inject({ url: '/api/beneficios/nao-existe', headers: cli })).statusCode).toBe(404);
  });

  it('painel edita textos, situação e valores; só admin', async () => {
    const { app, db } = await setup();
    const admin = await login(app, await createStaff(db, 'admin'));
    const cli = await cliente(app, '37910002000');
    expect((await app.inject({ url: '/api/admin/beneficios', headers: cli })).statusCode).toBe(403);
    const { beneficios } = (await app.inject({ url: '/api/admin/beneficios', headers: admin })).json();
    const cup = beneficios.find((b: any) => b.slug === 'cupons');
    const base = { nome: cup.nome, titulo: cup.titulo, descricao: cup.descricao, comoFunciona: 'Assine e veja seus cupons.', regulamento: cup.regulamento,
      botaoTexto: cup.botaoTexto, botaoDestino: cup.botaoDestino, bannerId: null, posicao: cup.posicao, visivel: true, status: 'ativo' };
    expect((await app.inject({ method: 'PUT', url: '/api/admin/beneficios/cupons', headers: admin, payload: { ...base, botaoDestino: '' } })).statusCode).toBe(400);
    expect((await app.inject({ method: 'PUT', url: '/api/admin/beneficios/cupons', headers: admin, payload: { ...base, botaoDestino: 'javascript:alert(1)' } })).statusCode).toBe(400);
    expect((await app.inject({ method: 'PUT', url: '/api/admin/beneficios/cupons', headers: admin, payload: base })).statusCode).toBe(200);
    expect((await app.inject({ url: '/api/beneficios/cupons', headers: cli })).json().beneficio.comoFunciona).toEqual(['Assine e veja seus cupons.']);

    expect((await app.inject({ method: 'PUT', url: '/api/admin/beneficios/cupons', headers: admin, payload: { ...base, status: 'inativo' } })).statusCode).toBe(200);
    expect((await app.inject({ url: '/api/beneficios/cupons', headers: cli })).statusCode).toBe(404);

    const cfg = (await app.inject({ url: '/api/admin/config', headers: admin })).json().config;
    expect(cfg.vip_kits_per_month).toBe(0);
    expect(cfg.payout_min_cents).toBe(0);
    expect(cfg.loyalty_grace_days).toBe(90);
    const put = await app.inject({ method: 'PUT', url: '/api/admin/config', headers: admin, payload: { store_url: '', whatsapp_number: '', support_response_hours: 24, home_hero_media_id: null, referral_commission_cents: 1500 } });
    expect(put.statusCode).toBe(200);
    expect((await app.inject({ url: '/api/beneficios/influencer', headers: cli })).json().beneficio.comoFunciona[2]).toBe('Ganhe R$ 15,00 por pedido elegível.');
  });
});

describe('regras dos benefícios (13/12/2026)', () => {
  it('resgate sem valor mínimo, mas precisa ter saldo', async () => {
    const { app, db } = await setup();
    const cli = await cliente(app, '37910003000');
    const id = await idDe(db, '37910003000');
    const saque = { tipo: 'aleatoria', chave: '123e4567-e89b-12d3-a456-426614174000', emMeuNome: true };
    const vazio = await app.inject({ method: 'POST', url: '/api/indicacao/saque', headers: cli, payload: saque });
    expect(vazio.statusCode).toBe(409);
    expect(vazio.json().erro).toMatch(/ainda não tem saldo/);
    await db.query(`insert into wallet_entries (user_id, kind, amount_cents, status, idempotency_key, note) values ($1, 'comissao', 500, 'disponivel', 't1', 'teste')`, [id]);
    const ok = await app.inject({ method: 'POST', url: '/api/indicacao/saque', headers: cli, payload: saque });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().valorCentavos).toBe(500);
    const w = (await app.inject({ url: '/api/indicacao', headers: cli })).json();
    expect(w.saqueMinimoCentavos).toBe(0);
    expect(w.movimentos.map((m: any) => m.tipo)).toEqual(expect.arrayContaining(['comissao', 'resgate_pix']));
  });

  it('pontos do cartão ficam guardados por 90 dias depois do fim da assinatura e depois zeram', async () => {
    const { app, db } = await setup();
    const prepara = async (fone: string, diasDesdeFim: number) => {
      const cli = await cliente(app, fone);
      const id = await idDe(db, fone);
      await db.query(`insert into subscriptions (user_id, provider, provider_subscription_id, status, amount_cents, current_period_end)
                      values ($1, 'kiwify', $2, 'encerrada', 1490, now() - ($3 || ' days')::interval)`, [id, 'f' + fone, String(diasDesdeFim)]);
      const ciclo = (await db.query<any>(`insert into loyalty_cycles (user_id, number) values ($1, 1) returning id`, [id])).rows[0].id;
      for (let i = 0; i < 3; i++) {
        const o = (await db.query<any>(`insert into orders (source, external_id, user_id, payment_status) values ('manual', $1, $2, 'pago') returning id`, [fone + i, id])).rows[0].id;
        await db.query(`insert into loyalty_stamps (cycle_id, user_id, order_id) values ($1, $2, $3)`, [ciclo, id, o]);
      }
      return cli;
    };
    const recente = await prepara('37910004000', 30);
    expect((await app.inject({ url: '/api/clube/meu', headers: recente })).json().selos).toBe(3);
    const antiga = await prepara('37910005000', 100);
    expect((await app.inject({ url: '/api/clube/meu', headers: antiga })).json().selos).toBe(0);
  });

  it('cancelamento mantém o VIP até o fim do período pago; estorno encerra na hora', async () => {
    const { app, db } = await setup();
    const cli = await cliente(app, '37910006000');
    const ev = (tipo: string, pedido: string) => app.inject({ method: 'POST', url: '/api/webhooks/kiwify', payload: { webhook_event_type: tipo, order_id: pedido, Customer: { mobile: '5537910006000' } } });
    await ev('order_approved', 'k1');
    expect((await app.inject({ url: '/api/clube/meu', headers: cli })).json().vip).toBe(true);
    await ev('subscription_canceled', 'k1');
    expect((await app.inject({ url: '/api/clube/meu', headers: cli })).json().vip).toBe(true);
    await ev('order_refunded', 'k1');
    expect((await app.inject({ url: '/api/clube/meu', headers: cli })).json().vip).toBe(false);
  });
});
