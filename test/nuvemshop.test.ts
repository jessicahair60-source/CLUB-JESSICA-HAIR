import { describe, it, expect, beforeAll } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadEnv } from '../src/env.js';
import { openDb, migrate } from '../src/db.js';
import { buildApp } from '../src/server.js';
import { sincronizarPedidos, cupomVip } from '../src/clube.js';
import { createStaff, login, cliente } from './helpers.js';

/** Nuvemshop de mentira: guarda os cupons criados e devolve produtos e pedidos fixos. */
function lojaFalsa() {
  const cupons: Record<string, any> = {};
  const apagados: string[] = [];
  let pedidos: any[] = [];
  const chamadas: { metodo: string; url: string; auth: string }[] = [];
  const f = (async (url: string, init: RequestInit) => {
    const metodo = init.method ?? 'GET';
    chamadas.push({ metodo, url, auth: (init.headers as Record<string, string>).Authentication ?? '' });
    const u = new URL(url);
    if (u.pathname.endsWith('/products')) {
      const lista = u.searchParams.get('page') === '1' ? [
        { id: 1, created_at: '2026-12-01T10:00:00+0000', name: { pt: 'Kit Cacheado 70cm' }, handle: { pt: 'kit-cacheado-70' }, images: [{ src: 'https://cdn.exemplo/kit.jpg' }], variants: [{ id: 501, price: '199.90', promotional_price: null }] },
        { id: 2, name: { pt: 'Liso Orgânico' }, handle: { pt: 'liso-organico' }, images: [], variants: [{ price: '150.00', promotional_price: '129.90' }] },
      ] : [];
      return new Response(JSON.stringify(lista), { status: 200 });
    }
    if (u.pathname.endsWith('/coupons') && metodo === 'POST') {
      const corpo = JSON.parse(String(init.body));
      const id = String(Object.keys(cupons).length + 100);
      cupons[id] = corpo;
      return new Response(JSON.stringify({ id: Number(id), ...corpo }), { status: 201 });
    }
    if (/\/coupons\/\d+$/.test(u.pathname) && metodo === 'DELETE') {
      apagados.push(u.pathname.split('/').pop()!);
      return new Response(null, { status: 200 });
    }
    if (u.pathname.endsWith('/orders')) {
      return new Response(JSON.stringify(u.searchParams.get('page') === '1' ? pedidos : []), { status: 200 });
    }
    return new Response('{}', { status: 404 });
  }) as unknown as typeof fetch;
  return { f, cupons, apagados, chamadas, setPedidos: (p: any[]) => { pedidos = p; } };
}

describe('Nuvemshop: catálogo, cupom VIP e indicações', () => {
  const loja = lojaFalsa();
  let app: Awaited<ReturnType<typeof buildApp>>;
  let db: Awaited<ReturnType<typeof openDb>>;
  let deps: Parameters<typeof buildApp>[0];
  let admin: { cookie: string };
  let vip: { cookie: string };
  let idVip = '';

  beforeAll(async () => {
    const env = loadEnv({ NODE_ENV: 'test', DATABASE_URL: 'memory', DATA_DIR: mkdtempSync(join(tmpdir(), 'jh-')),
      NUVEMSHOP_TOKEN: 'tok-ns', NUVEMSHOP_LOJA_ID: '123', NUVEMSHOP_LOJA_URL: 'https://www.jessicahair.com.br', PUBLIC_URL: 'https://app.jessicahair.com.br' });
    db = await openDb('memory');
    await migrate(db);
    deps = { db, env, fetchNuvemshop: loja.f };
    app = await buildApp(deps);
    admin = await login(app, await createStaff(db, 'admin', 'adm@ns.com'));
    vip = await cliente(app, '37911110000');
    idVip = (await db.query<{ id: string }>(`select id from users where phone = '37911110000'`)).rows[0]!.id;
  });

  it('cliente comum vê o preço normal (cupom só para VIP) e o Comprar abre direto o checkout da loja', async () => {
    const r = (await app.inject({ url: '/api/catalogo', headers: vip })).json();
    expect(r.conectada).toBe(true);
    expect(r.vip).toBe(false);
    expect(r.cupomPercentual).toBe(0);
    expect(Object.keys(loja.cupons)).toHaveLength(0);
    expect(r.produtos[0]).toMatchObject({ id: 1, nome: 'Kit Cacheado 70cm', precoCentavos: 19990, precoVipCentavos: 18990, varianteId: 501,
      link: 'https://www.jessicahair.com.br/comprar/501-1/' });
    // Sem variante conhecida, abre a página do produto na loja.
    expect(r.produtos[1]).toMatchObject({ precoCentavos: 12990, precoAntigoCentavos: 15000, precoVipCentavos: 11990, link: 'https://www.jessicahair.com.br/produtos/liso-organico/' });
    expect(r.carrinho).toBe('https://www.jessicahair.com.br/comprar/');
    expect(r.favoritos).toEqual([]);
    expect(loja.chamadas[0]!.auth).toBe('bearer tok-ns');
  });

  it('VIP recebe cupom pessoal de R$10 e o link já abre com o desconto aplicado', async () => {
    await app.inject({ method: 'POST', url: `/api/gestao/clientes/${idVip}/vip`, headers: admin, payload: { meses: 1 } });
    const r = (await app.inject({ url: '/api/catalogo', headers: vip })).json();
    expect(r.vip).toBe(true);
    const cupom = (Object.values(loja.cupons) as any[]).find((c) => String(c.code).startsWith('VIP'));
    expect(cupom).toMatchObject({ type: 'absolute', value: '10.00' });
    expect(cupom.max_uses).toBeUndefined(); // R$ 10 em todo pedido, sem limite no mês (13/12/2026)
    expect(cupom.code).toMatch(/^VIP[A-Z0-9]{7}$/);
    expect(cupom.end_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(r.produtos[0].link).toBe(`https://www.jessicahair.com.br/discount/${cupom.code}?redirect_to=${encodeURIComponent('/comprar/501-1/')}`);
    // Abrir de novo no mesmo mês não cria outro cupom.
    await app.inject({ url: '/api/catalogo', headers: vip });
    expect((Object.values(loja.cupons) as any[]).filter((c) => String(c.code).startsWith('VIP'))).toHaveLength(1);
    // Vale até o fim do mês (o VIP de 1 mês vai além).
    const hoje = new Date(Date.now() - 3 * 3600000);
    const ultimo = new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth() + 1, 0)).toISOString().slice(0, 10);
    expect(cupom.end_date).toBe(ultimo);
    // Na virada do mês, o cupom antigo é apagado e nasce um novo com 2 usos.
    const proximo = new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth() + 1, 2, 15));
    const novo = await cupomVip(db, deps.nuvemshop!, idVip, proximo);
    expect(novo).not.toBe(cupom.code);
    expect(loja.apagados.length).toBeGreaterThanOrEqual(1);
    expect((Object.values(loja.cupons) as any[]).find((c) => c.code === novo)).toMatchObject({ type: 'absolute', value: '10.00' });
    await db.query(`update users set vip_coupon_month = to_char(now() - interval '3 hours', 'YYYY-MM') where id = $1`, [idVip]);
  });

  it('link de indicação: amiga se cadastra e a VIP ganha R$10 por cada compra dela', async () => {
    const ind = (await app.inject({ url: '/api/indicacao', headers: vip })).json();
    expect(ind.vip).toBe(true);
    // Link de indicação abre a LOJA com o cupom pessoal da VIP (13/12/2026), sem desconto pra amiga.
    expect(ind.link).toMatch(/^https:\/\/www\.jessicahair\.com\.br\/discount\/INDICA[A-Z0-9]+\?redirect_to=%2F$/);
    const cupomInd = (Object.values(loja.cupons) as any[]).find((c) => String(c.code).startsWith('INDICA'));
    expect(cupomInd).toMatchObject({ type: 'absolute', value: '0.00' });
    const codigo = (await db.query<{ referral_code: string }>('select referral_code from users where id = $1', [idVip])).rows[0]!.referral_code;

    const r = await app.inject({ method: 'POST', url: '/api/clientes/cadastro', payload: { nome: 'Bruna Alves', whatsapp: '37922220000', senha: 'minhasenha', aceite: true, indica: codigo.toLowerCase() } });
    expect(r.statusCode).toBe(201);

    loja.setPedidos([
      { id: 9001, number: 501, payment_status: 'paid', status: 'open', total: '199.90', contact_phone: '+55 37 92222-0000', paid_at: new Date().toISOString(), coupon: [] },
      { id: 9002, number: 502, payment_status: 'paid', status: 'open', total: '99.90', contact_phone: '5537922220000', paid_at: new Date().toISOString(), coupon: [] },
      { id: 9003, number: 503, payment_status: 'pending', status: 'open', total: '50.00', contact_phone: '37900000000', coupon: [] },
    ]);
    const s1 = await sincronizarPedidos(db, deps.nuvemshop!);
    expect(s1).toMatchObject({ pedidos: 3, novasComissoes: 2 });
    // Sincronizar de novo não duplica nada.
    expect((await sincronizarPedidos(db, deps.nuvemshop!)).novasComissoes).toBe(0);

    const depois = (await app.inject({ url: '/api/indicacao', headers: vip })).json();
    expect(depois.amigas).toEqual([expect.objectContaining({ nome: 'Bruna', comissao: 'pendente', compras: 2 })]);
    expect(depois.pendenteCentavos).toBe(2000);
    expect(depois.liberadaCentavos).toBe(0);

    // Passado o prazo de devolução, a comissão é liberada.
    const s3 = await sincronizarPedidos(db, deps.nuvemshop!, new Date(Date.now() + 8 * 86400000));
    expect(s3.liberadas).toBe(2);
    const fim = (await app.inject({ url: '/api/indicacao', headers: vip })).json();
    expect(fim.liberadaCentavos).toBe(2000);
    expect(fim.amigas[0].comissao).toBe('liberada');

    // A administração vê no painel.
    const g = (await app.inject({ url: '/api/gestao/clientes?busca=37911110000', headers: admin })).json();
    expect(g.nuvemshop.conectada).toBe(true);
    expect(g.clientes[0].indicou).toBe(1);
    const lista = (await app.inject({ url: `/api/gestao/clientes/${idVip}/indicacoes`, headers: admin })).json();
    expect(lista.comissoes).toHaveLength(2);
    expect(lista.comissoes[0]).toMatchObject({ valorCentavos: 1000, status: 'liberada', indicada: 'Bruna Alves' });
  });

  it('pedido cancelado antes do prazo cancela a comissão', async () => {
    await cliente(app, '37933330000');
    const codigo = (await db.query<{ referral_code: string }>('select referral_code from users where id = $1', [idVip])).rows[0]!.referral_code;
    await db.query(`update users set referred_by = $1 where phone = '37933330000'`, [idVip]);
    loja.setPedidos([{ id: 9100, number: 600, payment_status: 'paid', status: 'open', total: '80.00', contact_phone: '37933330000', paid_at: new Date().toISOString(), coupon: [] }]);
    expect((await sincronizarPedidos(db, deps.nuvemshop!)).novasComissoes).toBe(1);
    loja.setPedidos([{ id: 9100, number: 600, payment_status: 'refunded', status: 'cancelled', total: '80.00', contact_phone: '37933330000', coupon: [] }]);
    expect((await sincronizarPedidos(db, deps.nuvemshop!)).canceladas).toBe(1);
    expect(codigo).toBeTruthy();
  });

  it('amiga sem aplicativo compra na loja pelo cupom da VIP e gera comissão; autoindicação não gera', async () => {
    const cupom = (await db.query<{ referral_coupon_code: string }>('select referral_coupon_code from users where id = $1', [idVip])).rows[0]!.referral_coupon_code;
    expect(cupom).toMatch(/^INDICA/);
    loja.setPedidos([
      // Amiga que nunca se cadastrou no app, comprou pelo link/cupom da VIP.
      { id: 9200, number: 700, payment_status: 'paid', status: 'open', total: '179.90', contact_phone: '37955550000', paid_at: new Date().toISOString(), coupon: [{ code: cupom.toLowerCase() }] },
      // A própria VIP usando o link dela: não gera comissão.
      { id: 9201, number: 701, payment_status: 'paid', status: 'open', total: '179.90', contact_phone: '37911110000', paid_at: new Date().toISOString(), coupon: [{ code: cupom }] },
    ]);
    expect((await sincronizarPedidos(db, deps.nuvemshop!)).novasComissoes).toBe(1);
    expect((await sincronizarPedidos(db, deps.nuvemshop!)).novasComissoes).toBe(0);
    const ind = (await app.inject({ url: '/api/indicacao', headers: vip })).json();
    expect(ind.comprasLoja).toBe(1);
    const lista = (await app.inject({ url: `/api/gestao/clientes/${idVip}/indicacoes`, headers: admin })).json();
    expect(lista.comissoes.some((c: any) => c.indicada === null && c.valorCentavos === 1000)).toBe(true);
  });

  it('quem não é VIP não tem link de indicação nem gera comissão', async () => {
    const comum = await cliente(app, '37944440000');
    const r = (await app.inject({ url: '/api/indicacao', headers: comum })).json();
    expect(r).toMatchObject({ vip: false, link: null });
  });

  it('desativar o VIP apaga o cupom na Nuvemshop', async () => {
    await app.inject({ method: 'DELETE', url: `/api/gestao/clientes/${idVip}/vip`, headers: admin });
    expect(loja.apagados.length).toBeGreaterThanOrEqual(2);
    const r = (await app.inject({ url: '/api/catalogo', headers: vip })).json();
    expect(r.vip).toBe(false);
    expect(r.cupomPercentual).toBe(0); expect(r.produtos[0].link).toBe('https://www.jessicahair.com.br/comprar/501-1/');
  });
  it('favoritos: a cliente salva e tira produtos com o coração', async () => {
    const c = await cliente(app, '37944445555');
    expect((await app.inject({ method: 'POST', url: '/api/favoritos/2', headers: c })).statusCode).toBe(200);
    expect((await app.inject({ method: 'POST', url: '/api/favoritos/2', headers: c })).statusCode).toBe(200);
    expect((await app.inject({ url: '/api/catalogo', headers: c })).json().favoritos).toEqual([2]);
    expect((await app.inject({ method: 'POST', url: '/api/favoritos/abc', headers: c })).statusCode).toBe(400);
    expect((await app.inject({ method: 'POST', url: '/api/favoritos/2' })).statusCode).toBe(401);
    await app.inject({ method: 'DELETE', url: '/api/favoritos/2', headers: c });
    expect((await app.inject({ url: '/api/catalogo', headers: c })).json().favoritos).toEqual([]);
  });

  it('cupons: cliente comum não tem cupom (só VIP); VIP vê o dela', async () => {
    const c = await cliente(app, '37966667777');
    const comum = (await app.inject({ url: '/api/cupons', headers: c })).json();
    expect(comum.vip).toBe(false);
    expect(comum.cupons).toHaveLength(0);
    const id = (await db.query<{ id: string }>(`select id from users where phone = '37966667777'`)).rows[0]!.id;
    await app.inject({ method: 'POST', url: `/api/gestao/clientes/${id}/vip`, headers: admin, payload: { meses: 1 } });
    const r = (await app.inject({ url: '/api/cupons', headers: c })).json();
    expect(r.vip).toBe(true);
    expect(r.cupons).toHaveLength(1);
    expect(r.cupons[0].codigo).toMatch(/^VIP[A-Z0-9]{7}$/);
    expect(r.cupons[0].link).toBe(`https://www.jessicahair.com.br/discount/${r.cupons[0].codigo}?redirect_to=%2F`);
  });
});

describe('sem Nuvemshop conectada', () => {
  it('catálogo avisa que não está conectada e a sincronização recusa', async () => {
    const env = loadEnv({ NODE_ENV: 'test', DATABASE_URL: 'memory', DATA_DIR: mkdtempSync(join(tmpdir(), 'jh-')) });
    const db = await openDb('memory');
    await migrate(db);
    const app = await buildApp({ db, env });
    const c = await cliente(app, '37955550000');
    expect((await app.inject({ url: '/api/catalogo', headers: c })).json()).toMatchObject({ conectada: false, produtos: [] });
    const adm = await login(app, await createStaff(db, 'admin', 'a@sem.com'));
    expect((await app.inject({ method: 'POST', url: '/api/gestao/nuvemshop/sincronizar', headers: adm })).statusCode).toBe(409);
  });

});
