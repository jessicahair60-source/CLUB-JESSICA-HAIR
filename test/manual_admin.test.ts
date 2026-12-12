import { describe, it, expect, beforeAll } from 'vitest';
import { setup, createStaff, login, cliente, multipart, PNG } from './helpers.js';

let ctx: Awaited<ReturnType<typeof setup>>;
beforeAll(async () => { ctx = await setup(); });

describe('manual de cuidados e painel', () => {
  it('lista as 10 categorias para a cliente cadastrada, sem conteúdo inventado', async () => {
    expect((await ctx.app.inject({ method: 'GET', url: '/api/manual' })).statusCode).toBe(401);
    const r = await ctx.app.inject({ method: 'GET', url: '/api/manual', headers: await cliente(ctx.app) });
    expect(r.statusCode).toBe(200);
    expect(r.json().categorias).toHaveLength(10);
    expect(r.json().categorias.every((c: any) => c.artigos === 0)).toBe(true);
    // As 8 aulas em vídeo da Jessica, na ordem: 4 no passo 1 e 4 no passo 2.
    const v = r.json().videos;
    expect(v).toHaveLength(9);
    expect(v.filter((x: any) => x.passo === 1).map((x: any) => x.youtube)).toEqual(['in0BagvzHKk', 'UqNP1R6jgHY', 'FDL83gxUhdQ', 'FqjdN2AqhW8', 'lkiG7zsXVhs']);
    expect(v[8]).toMatchObject({ passo: 2, titulo: 'Fibra lisa', youtube: 'RClYwVD1S18' });
    // Cada fibra tem passo a passo curto com desenho; as aulas do passo 1 não têm.
    expect(v.filter((x: any) => x.passo === 2).every((x: any) => x.passoAPasso.filter((e: any) => e.secao).length >= 4 && x.passoAPasso.every((e: any) => e.secao || (e.desenho && e.texto)))).toBe(true);
    expect(v[0].passoAPasso).toEqual([]);
    expect(v[2].apoio).toContain('100 ml de queratina líquida');
    expect(v[4].apoio).toContain('pelo menos 2 vezes por semana');
    expect(v[3].apoio).toContain('faça uma trança');
    expect(v[2].produtos).toHaveLength(7);
    expect(r.json().produtos).toHaveLength(6);
    for (const p of r.json().produtos) expect((await ctx.app.inject({ url: p.foto })).statusCode).toBe(200);
    for (const p of v[2].produtos) expect((await ctx.app.inject({ url: p.foto })).statusCode).toBe(200);
    expect(r.json().dicas.length).toBe(8);
  });

  it('painel exige login e papel certo', async () => {
    expect((await ctx.app.inject({ method: 'GET', url: '/api/admin/manual/categorias' })).statusCode).toBe(401);
    const cliente = await login(ctx.app, await createStaff(ctx.db, 'cliente'));
    expect((await ctx.app.inject({ method: 'GET', url: '/api/admin/resumo', headers: cliente })).statusCode).toBe(403);
    const atendente = await login(ctx.app, await createStaff(ctx.db, 'atendente'));
    expect((await ctx.app.inject({ method: 'GET', url: '/api/admin/manual/categorias', headers: atendente })).statusCode).toBe(403);
    expect((await ctx.app.inject({ method: 'GET', url: '/api/admin/resumo', headers: atendente })).statusCode).toBe(200);
  });

  it('senha errada não entra', async () => {
    const r = await ctx.app.inject({ method: 'POST', url: '/api/auth/entrar', payload: { email: 'admin@x.com', senha: 'errada' } });
    expect(r.statusCode).toBe(401);
  });

  it('admin cadastra, publica, edita e exclui conteúdo com auditoria', async () => {
    const admin = await login(ctx.app, await createStaff(ctx.db, 'admin'));
    const cats = (await ctx.app.inject({ method: 'GET', url: '/api/admin/manual/categorias', headers: admin })).json().categorias;
    const lisos = cats.find((c: any) => c.slug === 'cabelos-lisos');

    const mp = multipart({}, [{ name: 'f', filename: 'capa.png', type: 'image/png', data: PNG }]);
    const up = await ctx.app.inject({ method: 'POST', url: '/api/admin/midia', headers: { ...admin, ...mp.headers }, payload: mp.payload });
    expect(up.statusCode).toBe(200);

    const rascunho = await ctx.app.inject({ method: 'POST', url: '/api/admin/manual/artigos', headers: admin, payload: { categoriaId: lisos.id, titulo: 'Como lavar', texto: '', status: 'rascunho', capaId: up.json().id } });
    expect(rascunho.statusCode).toBe(201);
    // Rascunho não aparece para as clientes.
    expect((await ctx.app.inject({ method: 'GET', url: '/api/manual/cabelos-lisos' , headers: admin })).json().artigos).toHaveLength(0);

    const semTexto = await ctx.app.inject({ method: 'PUT', url: `/api/admin/manual/artigos/${rascunho.json().id}`, headers: admin, payload: { categoriaId: lisos.id, titulo: 'Como lavar', texto: '', status: 'publicado' } });
    expect(semTexto.statusCode).toBe(400);

    const pub = await ctx.app.inject({ method: 'PUT', url: `/api/admin/manual/artigos/${rascunho.json().id}`, headers: admin, payload: { categoriaId: lisos.id, titulo: 'Como lavar', texto: 'Use água morna e shampoo sem sulfato, sempre da raiz para as pontas.', status: 'publicado', capaId: up.json().id } });
    expect(pub.statusCode).toBe(200);
    const pubList = (await ctx.app.inject({ method: 'GET', url: '/api/manual/cabelos-lisos' , headers: admin })).json();
    expect(pubList.artigos[0]).toMatchObject({ slug: 'como-lavar', titulo: 'Como lavar' });
    const art = await ctx.app.inject({ method: 'GET', url: '/api/manual/cabelos-lisos/como-lavar' , headers: admin });
    expect(art.json().artigo.capa).toMatch(/^\/midia\//);
    expect((await ctx.app.inject({ method: 'GET', url: art.json().artigo.capa , headers: admin })).statusCode).toBe(200);

    const link = await ctx.app.inject({ method: 'PUT', url: `/api/admin/manual/artigos/${rascunho.json().id}`, headers: admin, payload: { categoriaId: lisos.id, titulo: 'Como lavar', texto: 'x'.repeat(30), status: 'publicado', videoLink: 'javascript:alert(1)' } });
    expect(link.statusCode).toBe(400);

    const catComConteudo = await ctx.app.inject({ method: 'DELETE', url: `/api/admin/manual/categorias/${lisos.id}`, headers: admin });
    expect(catComConteudo.statusCode).toBe(409);

    expect((await ctx.app.inject({ method: 'DELETE', url: `/api/admin/manual/artigos/${rascunho.json().id}`, headers: admin })).statusCode).toBe(200);
    const acoes = (await ctx.db.query(`select action from audit_log where entity = 'manual_articles' order by id`)).rows.map((r: any) => r.action);
    expect(acoes).toEqual(['manual.artigo.criar', 'manual.artigo.editar', 'manual.artigo.excluir']);
  });

  it('bloqueia pedido de alteração vindo de outro site', async () => {
    const r = await ctx.app.inject({ method: 'POST', url: '/api/vip/interesse', headers: { origin: 'https://site-malicioso.com', host: 'localhost' }, payload: { nome: 'Ana', whatsapp: '11987654321', consentimento: true } });
    expect(r.statusCode).toBe(403);
  });

  it('lista de interesse VIP e progresso do sorteio usam números reais', async () => {
    expect((await ctx.app.inject({ method: 'POST', url: '/api/vip/interesse', payload: { nome: 'Ana', whatsapp: '11987654321', consentimento: true } })).statusCode).toBe(401);
    const cli = await cliente(ctx.app, '11911112222');
    const r = await ctx.app.inject({ method: 'POST', url: '/api/vip/interesse', headers: cli, payload: { nome: 'Ana', whatsapp: '11987654321', consentimento: true } });
    expect(r.statusCode).toBe(200);
    await ctx.app.inject({ method: 'POST', url: '/api/vip/interesse', headers: cli, payload: { nome: 'Ana', whatsapp: '11987654321', consentimento: true } });
    expect((await ctx.db.query('select count(*)::int n from vip_waitlist')).rows[0].n).toBe(1);
    const p = await ctx.app.inject({ method: 'GET', url: '/api/clube/progresso', headers: cli });
    expect(p.json()).toEqual({ ativas: 0, meta: 50 });
    const cfg = await ctx.app.inject({ method: 'GET', url: '/api/config' });
    // Com o checkout da Kiwify configurado (padrão), a assinatura fica aberta.
    expect(cfg.json().subscriptionsOpen).toBe(true);
    expect(cfg.json().checkoutUrl).toMatch(/^https:\/\/pay\.kiwify\.com\.br\//);
    expect(cfg.json().whatsapp).toBe('37999529778');
  });
});
