import { describe, it, expect, beforeAll } from 'vitest';
import { setup, createStaff, login, cliente } from './helpers.js';
import { verificarRastreiosSalvos } from '../src/push.js';

describe('notificações push, rastreios salvos e app instalado', () => {
  let ctx: Awaited<ReturnType<typeof setup>>;
  let admin: { cookie: string };
  let cli: { cookie: string };
  let cliId = '';

  beforeAll(async () => {
    ctx = await setup();
    admin = await login(ctx.app, await createStaff(ctx.db, 'admin', 'adm@push.com'));
    cli = await cliente(ctx.app, '37977776666');
    cliId = (await ctx.db.query<{ id: string }>(`select id from users where phone = '37977776666'`)).rows[0]!.id;
  });

  it('chave pública nasce sozinha e fica guardada', async () => {
    const r = await ctx.app.inject({ url: '/api/push/chave-publica' });
    expect(r.statusCode).toBe(200);
    expect(r.json().chave.length).toBeGreaterThan(40);
    const r2 = await ctx.app.inject({ url: '/api/push/chave-publica' });
    expect(r2.json().chave).toBe(r.json().chave);
  });

  it('assina o aparelho e a gestão enxerga notificações + app instalado', async () => {
    const sub = { endpoint: 'https://push.exemplo.com/abc', keys: { p256dh: 'chave-p256dh-exemplo', auth: 'auth-exemplo' }, aparelho: 'Android' };
    expect((await ctx.app.inject({ method: 'POST', url: '/api/push/assinar', headers: cli, payload: sub })).statusCode).toBe(200);
    expect((await ctx.app.inject({ method: 'POST', url: '/api/app/instalado', headers: cli, payload: {} })).statusCode).toBe(200);
    const g = (await ctx.app.inject({ url: '/api/gestao/clientes?busca=7777', headers: admin })).json();
    expect(g.instalados).toBe(1);
    expect(g.comNotificacao).toBe(1);
    expect(g.aparelhos).toBe(1);
    expect(g.clientes[0].appInstalado).toBeTruthy();
    expect(g.clientes[0].notificacoes).toBe(true);
  });

  it('rastreios salvos: lista e apaga', async () => {
    await ctx.db.query(`insert into rastreios_salvos (user_id, codigo, ultimo_status) values ($1, 'AB123456789BR', 'em_transito'), ($1, '632744339', 'postado')`, [cliId]);
    const r = (await ctx.app.inject({ url: '/api/rastreios-salvos', headers: cli })).json();
    expect(r.rastreios).toHaveLength(2);
    await ctx.app.inject({ method: 'DELETE', url: '/api/rastreios-salvos/632744339', headers: cli });
    const r2 = (await ctx.app.inject({ url: '/api/rastreios-salvos', headers: cli })).json();
    expect(r2.rastreios.map((x: any) => x.codigo)).toEqual(['AB123456789BR']);
  });

  it('conferência avisa só quando o pedido anda', async () => {
    await ctx.db.query(`update rastreios_salvos set ultimo_evento = '2026-12-12 10:00|Postado|Pará de Minas', verificado_em = null where user_id = $1`, [cliId]);
    const fetchFalso = (async () => new Response(JSON.stringify({
      TrackingEvents: [{ EventDateTime: '2026-12-13 09:00', EventLocation: 'Belo Horizonte', EventDescription: 'Objeto em trânsito' }],
    }), { status: 200, headers: { 'content-type': 'application/json' } })) as any;
    const env = { ...ctx.env, FRENET_TOKEN: 'token-teste' };
    const r = await verificarRastreiosSalvos(ctx.db, env, fetchFalso);
    expect(r.conferidos).toBe(1);
    expect(r.avisos).toBe(1); // tentou avisar (endpoint falso falha no envio, mas conta a tentativa de aviso)
    const salvo = (await ctx.db.query<any>(`select ultimo_evento, verificado_em from rastreios_salvos where user_id = $1`, [cliId])).rows[0];
    expect(salvo.ultimo_evento).toContain('Belo Horizonte');
    // segunda rodada sem andar de novo: nenhum aviso
    await ctx.db.query(`update rastreios_salvos set verificado_em = null where user_id = $1`, [cliId]);
    const r2 = await verificarRastreiosSalvos(ctx.db, env, fetchFalso);
    expect(r2.avisos).toBe(0);
  });

  it('promoção pra todo mundo só pela gestão', async () => {
    const sem = await ctx.app.inject({ method: 'POST', url: '/api/gestao/notificacoes/enviar', headers: cli, payload: { titulo: 'Promo', texto: 'Só hoje' } });
    expect(sem.statusCode).toBe(403);
    const ok = await ctx.app.inject({ method: 'POST', url: '/api/gestao/notificacoes/enviar', headers: admin, payload: { titulo: 'Promo', texto: 'Só hoje', url: '/catalogo' } });
    expect(ok.statusCode).toBe(200);
    expect(ok.json()).toMatchObject({ ok: true }); // endpoint falso: enviados pode ser 0
  });
});
