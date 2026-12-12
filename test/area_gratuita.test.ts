import { describe, it, expect, beforeAll } from 'vitest';
import { setup, createStaff, login, cliente } from './helpers.js';

let ctx: Awaited<ReturnType<typeof setup>>;
beforeAll(async () => { ctx = await setup(); });

describe('área gratuita: perguntas frequentes', () => {
  it('começa com as 4 perguntas escritas pela Jessica, na ordem dela', async () => {
    const p = (await ctx.app.inject({ url: '/api/faq', headers: await cliente(ctx.app) })).json().perguntas;
    expect(p.map((x: any) => x.pergunta)).toEqual(['Posso entrar no mar ou na piscina?', 'Posso passar tintura, botox ou progressiva?', 'Posso cortar a fibra?', 'Posso passar chapinha?', 'Quais são os métodos de colocação?', 'Com que frequência devo lavar a fibra?', 'O que é o revitalizado e quando usar?', 'Como desembaraçar a fibra?', 'Como dormir com a fibra?', 'Posso dormir com a fibra molhada?', 'Qual a temperatura máxima da chapinha e do babyliss?', 'Quanto tempo dura a fibra?', 'Quantos kits eu preciso?', 'Posso reaproveitar a fibra em outra colocação?']);
  });

  it('só admin cadastra; pergunta oculta não aparece; tudo vai para a auditoria', async () => {
    expect((await ctx.app.inject({ method: 'POST', url: '/api/admin/faq', payload: { pergunta: 'Qual o prazo?', resposta: 'x' } })).statusCode).toBe(401);
    const admin = await login(ctx.app, await createStaff(ctx.db, 'admin'));
    const a = await ctx.app.inject({ method: 'POST', url: '/api/admin/faq', headers: admin, payload: { pergunta: 'Vocês trocam o cabelo?', resposta: 'Sim, dentro do prazo de troca.', posicao: 1 } });
    expect(a.statusCode).toBe(201);
    const b = await ctx.app.inject({ method: 'POST', url: '/api/admin/faq', headers: admin, payload: { pergunta: 'Pergunta oculta aqui', resposta: 'Resposta', ativa: false } });
    expect(b.statusCode).toBe(201);
    const lista = (await ctx.app.inject({ url: '/api/faq', headers: await cliente(ctx.app, '37977776666') })).json().perguntas;
    expect(lista).toContainEqual({ pergunta: 'Vocês trocam o cabelo?', resposta: 'Sim, dentro do prazo de troca.' });
    expect(lista.some((x: any) => x.pergunta === 'Pergunta oculta aqui')).toBe(false);
    const ed = await ctx.app.inject({ method: 'PUT', url: `/api/admin/faq/${a.json().id}`, headers: admin, payload: { pergunta: 'Vocês trocam o cabelo?', resposta: 'Sim, em até 7 dias.', posicao: 1 } });
    expect(ed.statusCode).toBe(200);
    expect((await ctx.app.inject({ method: 'DELETE', url: `/api/admin/faq/${b.json().id}`, headers: admin })).statusCode).toBe(200);
    const acoes = (await ctx.db.query(`select action from audit_log where entity = 'faq_items' order by id`)).rows.map((r: any) => r.action);
    expect(acoes).toEqual(['faq.criar', 'faq.criar', 'faq.editar', 'faq.excluir']);
  });
});

describe('catálogo', () => {
  it('já vem com o link da loja que a Jessica mandou', async () => {
    const { app } = await setup();
    const r = await app.inject({ url: '/api/config' });
    expect(r.json().storeUrl).toBe('https://adm.jrferramentas.com/jessicahair');
  });
});

describe('avisos (sino do topo)', () => {
  it('pede login, mostra os avisos da cliente e do grupo dela, e marca como lidos', async () => {
    expect((await ctx.app.inject({ url: '/api/avisos' })).statusCode).toBe(401);
    const h = await cliente(ctx.app, '37966665555');
    const eu = (await ctx.app.inject({ url: '/api/auth/eu', headers: h })).json();
    const uid = eu.usuario?.id ?? eu.id ?? (await ctx.db.query(`select id from users where whatsapp like '%37966665555'`)).rows[0].id;
    await ctx.db.query(`insert into notifications (segment, title, body) values ('todas', 'Para todas', 'a'), ('vip', 'Só VIP', 'b')`);
    await ctx.db.query(`insert into notifications (user_id, title, body) values ($1, 'Só sua', 'c')`, [uid]);
    const lista = (await ctx.app.inject({ url: '/api/avisos', headers: h })).json().avisos;
    expect(lista.map((x: any) => x.titulo).sort()).toEqual(['Para todas', 'Só sua']);
    expect(lista.every((x: any) => !x.lido)).toBe(true);
    await ctx.app.inject({ method: 'POST', url: '/api/avisos/lidos', headers: h, payload: {} });
    expect((await ctx.app.inject({ url: '/api/avisos', headers: h })).json().avisos.every((x: any) => x.lido)).toBe(true);
  });
});
