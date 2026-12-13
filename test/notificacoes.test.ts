import { describe, it, expect, beforeAll } from 'vitest';
import { setup, createStaff, login, cliente } from './helpers.js';
import { verificarRastreiosSalvos, boasVindas, verificarConvitesVip, mensagensPush } from '../src/push.js';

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

  it('boas-vindas: pendente sem notificação, sai ao ativar; reinstalar deseja de novo', async () => {
    await ctx.db.query('delete from push_assinaturas where user_id = $1', [cliId]);
    await ctx.db.query('update users set boas_vindas_em = null, boas_vindas_pendente = false where id = $1', [cliId]);
    await boasVindas(ctx.db, ctx.env, cliId);
    let u = (await ctx.db.query<any>('select boas_vindas_em, boas_vindas_pendente from users where id = $1', [cliId])).rows[0];
    expect(u.boas_vindas_em).toBeNull();
    expect(u.boas_vindas_pendente).toBe(true);
    const sub = { endpoint: 'https://push.exemplo.com/xyz', keys: { p256dh: 'chave-p256dh-exemplo', auth: 'auth-exemplo' }, aparelho: 'iPhone' };
    await ctx.app.inject({ method: 'POST', url: '/api/push/assinar', headers: cli, payload: sub });
    u = (await ctx.db.query<any>('select boas_vindas_em, boas_vindas_pendente from users where id = $1', [cliId])).rows[0];
    expect(u.boas_vindas_em).toBeTruthy();
    expect(u.boas_vindas_pendente).toBe(false);
  });

  it('convite VIP: depois das horas, 1x por dia, nunca pra quem já é VIP', async () => {
    await ctx.db.query(`update users set boas_vindas_em = now() - interval '5 hours', convite_vip_em = null where id = $1`, [cliId]);
    expect(await verificarConvitesVip(ctx.db, ctx.env)).toBe(1);
    expect(await verificarConvitesVip(ctx.db, ctx.env)).toBe(0); // não repete no mesmo dia
    await ctx.db.query(`update users set convite_vip_em = now() - interval '25 hours' where id = $1`, [cliId]);
    expect(await verificarConvitesVip(ctx.db, ctx.env)).toBe(1); // dia seguinte chama de novo
    await ctx.db.query(`insert into subscriptions (user_id, provider, status, amount_cents, current_period_end) values ($1, 'manual', 'ativa', 1490, now() + interval '30 days')`, [cliId]);
    await ctx.db.query(`update users set convite_vip_em = now() - interval '25 hours' where id = $1`, [cliId]);
    expect(await verificarConvitesVip(ctx.db, ctx.env)).toBe(0);
  });

  it('mensagens editáveis no ADM', async () => {
    const put = await ctx.app.inject({ method: 'PUT', url: '/api/admin/config', headers: admin, payload: {
      store_url: '', whatsapp_number: '', support_response_hours: 24, home_hero_media_id: null,
      push_mensagens: { boasVindasTitulo: 'Oi, bem-vinda!', boasVindasTexto: 'Texto dela', conviteTitulo: 'Vem ser VIP', conviteTexto: 'Texto convite', conviteHorasDepois: 2, conviteDiario: false },
    } });
    expect(put.statusCode).toBe(200);
    const m = await mensagensPush(ctx.db);
    expect(m.boasVindasTitulo).toBe('Oi, bem-vinda!');
    expect(m.conviteHorasDepois).toBe(2);
    expect(m.conviteDiario).toBe(false);
  });
});
