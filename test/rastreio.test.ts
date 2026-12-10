import { describe, it, expect } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadEnv } from '../src/env.js';
import { openDb, migrate } from '../src/db.js';
import { buildApp } from '../src/server.js';
import { cliente } from './helpers.js';

async function montar(token: string, fetchFrenet?: typeof fetch) {
  const env = loadEnv({ NODE_ENV: 'test', DATABASE_URL: 'memory', DATA_DIR: mkdtempSync(join(tmpdir(), 'jh-')), FRENET_TOKEN: token, FRENET_SERVICOS: '03298,03220' });
  const db = await openDb('memory');
  await migrate(db);
  return buildApp({ db, env, fetchFrenet });
}

describe('rastreio pela Frenet', () => {
  it('sem token: avisa que não está ativo (o app abre o site dos Correios)', async () => {
    const app = await montar('');
    const r = await app.inject({ url: '/api/rastreio/AB123456789BR', headers: await cliente(app) });
    expect(r.json()).toEqual({ ativo: false });
  });

  it('exige login', async () => {
    const app = await montar('tok');
    expect((await app.inject({ url: '/api/rastreio/AB123456789BR' })).statusCode).toBe(401);
  });

  it('tenta os serviços em ordem e mostra a movimentação', async () => {
    const chamadas: { token: string; corpo: { ShippingServiceCode: string; TrackingNumber: string } }[] = [];
    const falso = (async (_url: string, init: RequestInit) => {
      const corpo = JSON.parse(String(init.body));
      chamadas.push({ token: (init.headers as Record<string, string>).token ?? '', corpo });
      const eventos = corpo.ShippingServiceCode === '03220'
        ? [{ EventDateTime: '10/12/2026 14:30', EventLocation: 'Divinópolis - MG', EventDescription: 'Objeto postado' }]
        : [];
      return new Response(JSON.stringify({ TrackingEvents: eventos, ServiceDescrition: 'SEDEX' }), { status: 200 });
    }) as unknown as typeof fetch;
    const app = await montar('tok-secreto', falso);
    const r = await app.inject({ url: '/api/rastreio/ab 123456789 br', headers: await cliente(app) });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toEqual({ ativo: true, codigo: 'AB123456789BR', encontrado: true, servico: 'SEDEX', eventos: [{ data: '10/12/2026 14:30', local: 'Divinópolis - MG', descricao: 'Objeto postado' }] });
    expect(chamadas.map((c) => c.corpo.ShippingServiceCode)).toEqual(['03298', '03220']);
    expect(chamadas.every((c) => c.token === 'tok-secreto' && c.corpo.TrackingNumber === 'AB123456789BR')).toBe(true);
  });

  it('código sem movimentação: encontrado falso, sem inventar nada', async () => {
    const falso = (async () => new Response(JSON.stringify({ TrackingEvents: null }), { status: 200 })) as unknown as typeof fetch;
    const app = await montar('tok', falso);
    const r = await app.inject({ url: '/api/rastreio/AB123456789BR', headers: await cliente(app) });
    expect(r.json()).toEqual({ ativo: true, codigo: 'AB123456789BR', encontrado: false, eventos: [] });
  });

  it('Frenet fora do ar: erro claro', async () => {
    const falso = (async () => new Response('x', { status: 500 })) as unknown as typeof fetch;
    const app = await montar('tok', falso);
    const r = await app.inject({ url: '/api/rastreio/AB123456789BR', headers: await cliente(app) });
    expect(r.statusCode).toBe(502);
    expect(r.json().erro).toMatch(/fora do ar/);
  });

  it('código curto é recusado', async () => {
    const app = await montar('tok', (async () => new Response('{}')) as unknown as typeof fetch);
    const r = await app.inject({ url: '/api/rastreio/AB12', headers: await cliente(app) });
    expect(r.statusCode).toBe(400);
  });
});
