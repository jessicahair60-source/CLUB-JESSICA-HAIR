import { describe, it, expect } from 'vitest';
import { setup, createStaff, login, cliente, multipart, PNG } from './helpers.js';

describe('carrossel de banners', () => {
  it('mostra os banners iniciais na ordem e respeita o público', async () => {
    const { app, db } = await setup();
    const gratuita = await cliente(app, '37911112222');
    const r = (await app.inject({ url: '/api/banners', headers: gratuita })).json();
    expect(r.banners.map((b: any) => b.titulo)).toEqual(['Clube VIP Jessica Hair', 'Seja Influencer Jessica Hair', 'Descontos exclusivos', 'Sorteios mensais', 'Cartão fidelidade']);
    expect(r.banners[0].imagem).toBe('/inicio/banners/bem-vinda-clube-vip.webp');
    expect(r.banners[0].link).toBe('/vip');

    const vip = await cliente(app, '37933334444');
    const u = (await db.query<any>("select id from users where phone = '37933334444'")).rows[0];
    await db.query(`insert into subscriptions (user_id, provider, provider_subscription_id, status, amount_cents, current_period_end) values ($1, 'mercadopago', 'b1', 'ativa', 1490, now() + interval '20 days')`, [u.id]);
    const rv = (await app.inject({ url: '/api/banners', headers: vip })).json();
    expect(rv.banners.map((b: any) => b.titulo)).not.toContain('Clube VIP Jessica Hair');
  });

  it('painel cria, edita, agenda e exclui banners; o app recebe na hora', async () => {
    const { app, db } = await setup();
    const admin = await login(app, await createStaff(db, 'admin'));
    const cli = await cliente(app, '37955556666');
    expect((await app.inject({ url: '/api/admin/banners', headers: cli })).statusCode).toBe(403);

    const mp = multipart({}, [{ name: 'f', filename: 'natal.png', type: 'image/png', data: PNG }]);
    const up = (await app.inject({ method: 'POST', url: '/api/admin/midia', headers: { ...admin, ...mp.headers }, payload: mp.payload })).json();
    const base = { titulo: 'Natal', midiaId: up.id, link: '/promocao', linkVip: '', publico: 'todas', posicao: 0, ativo: true, inicio: null, fim: null };
    expect((await app.inject({ method: 'POST', url: '/api/admin/banners', headers: admin, payload: { ...base, link: 'javascript:alert(1)' } })).statusCode).toBe(400);
    const criado = await app.inject({ method: 'POST', url: '/api/admin/banners', headers: admin, payload: base });
    expect(criado.statusCode).toBe(201);
    const id = criado.json().id;
    let lista = (await app.inject({ url: '/api/banners', headers: cli })).json().banners;
    expect(lista[0]).toMatchObject({ titulo: 'Natal', link: '/promocao', imagem: `/midia/${up.id}` });

    // Agendado para o futuro: some do app.
    const futuro = new Date(Date.now() + 86_400_000).toISOString();
    expect((await app.inject({ method: 'PUT', url: `/api/admin/banners/${id}`, headers: admin, payload: { ...base, midiaId: null, inicio: futuro } })).statusCode).toBe(200);
    lista = (await app.inject({ url: '/api/banners', headers: cli })).json().banners;
    expect(lista.map((b: any) => b.titulo)).not.toContain('Natal');
    // Sem imagem nova, mantém a imagem.
    expect((await app.inject({ url: '/api/admin/banners', headers: admin })).json().banners.find((b: any) => b.id === id).imagem).toBe(`/midia/${up.id}`);

    expect((await app.inject({ method: 'DELETE', url: `/api/admin/banners/${id}`, headers: admin })).statusCode).toBe(200);
    expect((await app.inject({ url: '/api/admin/banners', headers: admin })).json().banners).toHaveLength(5);
  });
});
