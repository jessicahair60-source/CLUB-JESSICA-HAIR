import { describe, it, expect } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadEnv } from '../src/env.js';
import { openDb, migrate } from '../src/db.js';
import { buildApp } from '../src/server.js';
import { cliente } from './helpers.js';
import { classificarRastreio, classificarEvento, ordenarEventos } from '../src/frenet.js';

const ev = (descricao: string, data = '10/12/2026 14:30') => ({ data, local: 'Divinópolis - MG', descricao });

async function montar(token: string, fetchFrenet?: typeof fetch) {
  const env = loadEnv({ NODE_ENV: 'test', DATABASE_URL: 'memory', DATA_DIR: mkdtempSync(join(tmpdir(), 'jh-')), FRENET_TOKEN: token, FRENET_SERVICOS: '03298,03220' });
  const db = await openDb('memory');
  await migrate(db);
  return buildApp({ db, env, fetchFrenet });
}

describe('rastreio pela Frenet', () => {
  it('sem token: avisa que não está ativo (o app mostra aviso de indisponível)', async () => {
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
    expect(r.json()).toEqual({ ativo: true, codigo: 'AB123456789BR', encontrado: true, servico: 'SEDEX', status: 'postado', etapa: 1, ultimaAtualizacao: '10/12/2026 14:30', eventos: [{ data: '10/12/2026 14:30', local: 'Divinópolis - MG', descricao: 'Objeto postado' }] });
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

describe('status e etapa do rastreio', () => {
  it('classifica cada fase pela descrição do evento mais recente', () => {
    expect(classificarRastreio([ev('Objeto postado')])).toEqual({ status: 'postado', etapa: 1 });
    expect(classificarRastreio([ev('Objeto encaminhado'), ev('Objeto postado')])).toEqual({ status: 'em_transito', etapa: 2 });
    expect(classificarRastreio([ev('Objeto saiu para entrega ao destinatário'), ev('Objeto encaminhado')])).toEqual({ status: 'saiu_para_entrega', etapa: 3 });
    expect(classificarRastreio([ev('Objeto entregue ao destinatário'), ev('Objeto saiu para entrega')])).toEqual({ status: 'entregue', etapa: 4 });
  });

  it('entregue vale mesmo se não for o evento mais recente da lista', () => {
    expect(classificarRastreio([ev('Objeto entregue ao destinatário'), ev('Objeto encaminhado')]).status).toBe('entregue');
  });

  it('problema: tentativa, ausente, endereço, devolução e extravio', () => {
    for (const d of [
      'Tentativa de entrega não realizada',
      'Destinatário ausente',
      'Endereço insuficiente para entrega',
      'Objeto em devolução ao remetente',
      'Objeto extraviado',
    ]) expect(classificarEvento(d)).toBe('problema');
    // Problema na fase de entrega mantém a etapa 3; devolução fica na 2.
    expect(classificarRastreio([ev('Tentativa de entrega não realizada'), ev('Objeto encaminhado')]))
      .toEqual({ status: 'problema', etapa: 3 });
    expect(classificarRastreio([ev('Objeto em devolução ao remetente'), ev('Objeto postado')]))
      .toEqual({ status: 'problema', etapa: 2 });
  });

  it('descrição desconhecida com movimentação conta como em trânsito', () => {
    expect(classificarRastreio([ev('Movimentação registrada')])).toEqual({ status: 'em_transito', etapa: 2 });
  });

  it('ordena do mais recente para o mais antigo (ISO e dd/mm/aaaa)', () => {
    const ordenados = ordenarEventos([
      ev('Objeto postado', '08/12/2026 09:00'),
      ev('Objeto saiu para entrega', '2026-12-10T08:00:00'),
      ev('Objeto encaminhado', '09/12/2026 20:15'),
    ]);
    expect(ordenados.map((e) => e.descricao)).toEqual([
      'Objeto saiu para entrega', 'Objeto encaminhado', 'Objeto postado',
    ]);
  });

  it('data que não parseia: preserva a ordem recebida', () => {
    const lista = [ev('Objeto postado', 'sem data'), ev('Objeto encaminhado', '09/12/2026 20:15')];
    expect(ordenarEventos(lista)).toEqual(lista);
  });

  it('previsão: usa o campo da Frenet quando vem, e não inventa quando não vem', async () => {
    const comPrevisao = (async () => new Response(JSON.stringify({
      ServiceDescrition: 'PAC',
      EstimatedDeliveryDate: '2026-12-15T00:00:00',
      TrackingEvents: [
        { EventDateTime: '08/12/2026 09:00', EventLocation: 'Divinópolis - MG', EventDescription: 'Objeto postado' },
        { EventDateTime: '10/12/2026 14:30', EventLocation: 'Belo Horizonte - MG', EventDescription: 'Objeto encaminhado' },
      ],
    }), { status: 200 })) as unknown as typeof fetch;
    const app = await montar('tok', comPrevisao);
    const r = await app.inject({ url: '/api/rastreio/AB123456789BR', headers: await cliente(app) });
    expect(r.json()).toMatchObject({
      encontrado: true, status: 'em_transito', etapa: 2,
      previsao: '2026-12-15T00:00:00', ultimaAtualizacao: '10/12/2026 14:30',
    });
    // Eventos já vêm ordenados, mais recente primeiro.
    expect(r.json().eventos[0].descricao).toBe('Objeto encaminhado');

    const semPrevisao = (async () => new Response(JSON.stringify({
      TrackingEvents: [{ EventDateTime: '10/12/2026 14:30', EventLocation: 'MG', EventDescription: 'Objeto postado' }],
    }), { status: 200 })) as unknown as typeof fetch;
    const app2 = await montar('tok', semPrevisao);
    const r2 = await app2.inject({ url: '/api/rastreio/AB123456789BR', headers: await cliente(app2) });
    expect(r2.json().previsao).toBeUndefined();
  });
});
