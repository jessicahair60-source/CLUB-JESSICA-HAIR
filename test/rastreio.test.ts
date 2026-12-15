import { describe, it, expect } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadEnv } from '../src/env.js';
import { openDb, migrate } from '../src/db.js';
import { buildApp } from '../src/server.js';
import { cliente } from './helpers.js';
import { classificarRastreio, classificarEvento, classificarEventoDetalhado, identificarTransportadora, ordenarEventos, rastrearFrenet, comTeto } from '../src/frenet.js';

const ev = (descricao: string, data = '10/12/2026 14:30') => ({ data, local: 'Divinópolis - MG', descricao });

async function montar(token: string, fetchFrenet?: typeof fetch, servicos = '03298,03220') {
  const env = loadEnv({ NODE_ENV: 'test', DATABASE_URL: 'memory', DATA_DIR: mkdtempSync(join(tmpdir(), 'jh-')), FRENET_TOKEN: token, FRENET_SERVICOS: servicos });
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
    expect(r.json()).toEqual({ ativo: true, codigo: 'AB123456789BR', encontrado: true, servico: 'SEDEX', status: 'postado', etapa: 1, categoria: 'postado', transportadora: 'correios', descricaoAtual: 'Objeto postado', ultimaAtualizacao: '10/12/2026 14:30', eventos: [{ data: '10/12/2026 14:30', local: 'Divinópolis - MG', descricao: 'Objeto postado', categoria: 'postado' }] });
    // Consulta em paralelo: todos os serviços Correios saem juntos e vence o primeiro da ordem com movimentação.
    expect(chamadas.map((c) => c.corpo.ShippingServiceCode)).toEqual(['03298', '03220', '04227']);
    expect(chamadas.every((c) => c.token === 'tok-secreto' && c.corpo.TrackingNumber === 'AB123456789BR')).toBe(true);
  });

  it('código sem movimentação: encontrado falso, sem inventar nada', async () => {
    const falso = (async () => new Response(JSON.stringify({ TrackingEvents: null }), { status: 200 })) as unknown as typeof fetch;
    const app = await montar('tok', falso);
    const r = await app.inject({ url: '/api/rastreio/AB123456789BR', headers: await cliente(app) });
    expect(r.json()).toEqual({ ativo: true, codigo: 'AB123456789BR', encontrado: false, eventos: [], categoria: 'indisponivel', transportadora: 'correios' });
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
    expect(classificarRastreio([ev('Objeto postado')])).toMatchObject({ status: 'postado', etapa: 1, categoria: 'postado' });
    expect(classificarRastreio([ev('Objeto encaminhado'), ev('Objeto postado')])).toMatchObject({ status: 'em_transito', etapa: 2, categoria: 'transferencia' });
    expect(classificarRastreio([ev('Objeto saiu para entrega ao destinatário'), ev('Objeto encaminhado')])).toMatchObject({ status: 'saiu_para_entrega', etapa: 3, categoria: 'saiu_para_entrega' });
    expect(classificarRastreio([ev('Objeto entregue ao destinatário'), ev('Objeto saiu para entrega')])).toMatchObject({ status: 'entregue', etapa: 4, categoria: 'entregue' });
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
      .toMatchObject({ status: 'problema', etapa: 3, categoria: 'tentativa_sem_sucesso' });
    expect(classificarRastreio([ev('Objeto em devolução ao remetente'), ev('Objeto postado')]))
      .toMatchObject({ status: 'problema', etapa: 2, categoria: 'devolucao' });
  });

  it('descrição desconhecida com movimentação conta como em trânsito', () => {
    expect(classificarRastreio([ev('Movimentação registrada')])).toMatchObject({ status: 'em_transito', etapa: 2, categoria: 'desconhecido', descricaoAtual: 'Movimentação registrada' });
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
      EstimatedDeliveryDate: '2099-12-15T00:00:00',
      TrackingEvents: [
        { EventDateTime: '08/12/2026 09:00', EventLocation: 'Divinópolis - MG', EventDescription: 'Objeto postado' },
        { EventDateTime: '10/12/2026 14:30', EventLocation: 'Belo Horizonte - MG', EventDescription: 'Objeto encaminhado' },
      ],
    }), { status: 200 })) as unknown as typeof fetch;
    const app = await montar('tok', comPrevisao);
    const r = await app.inject({ url: '/api/rastreio/AB123456789BR', headers: await cliente(app) });
    expect(r.json()).toMatchObject({
      encontrado: true, status: 'em_transito', etapa: 2,
      previsao: '2099-12-15T00:00:00', ultimaAtualizacao: '10/12/2026 14:30',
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

describe('mensagens humanizadas por categoria', () => {
  it('classifica cada etapa principal, com variações de escrita', () => {
    const casos: [string, string][] = [
      ['Pedido em preparação', 'preparacao'],
      ['Etiqueta de envio gerada', 'etiqueta_emitida'],
      ['Objeto postado', 'postado'],
      ['Objeto em transferência - por favor aguarde', 'transferencia'],
      ['Objeto recebido na unidade de distribuição', 'unidade_distribuicao'],
      ['Objeto saiu para entrega ao destinatário', 'saiu_para_entrega'],
      ['Objeto entregue ao destinatário', 'entregue'],
      ['Destinatário ausente', 'destinatario_ausente'],
      ['Tentativa de entrega não realizada', 'tentativa_sem_sucesso'],
      ['Objeto aguardando retirada no endereço indicado', 'aguardando_retirada'],
      ['Endereço insuficiente para entrega', 'endereco_incorreto'],
      ['Objeto em devolução ao remetente', 'devolucao'],
      ['Objeto devolvido ao remetente', 'devolvido'],
      ['Objeto extraviado', 'extraviado'],
      ['Objeto roubado', 'extraviado'],
    ];
    for (const [descricao, categoria] of casos) {
      expect(classificarEventoDetalhado(descricao), descricao).toBe(categoria);
      expect(classificarRastreio([ev(descricao)]).categoria, descricao).toBe(categoria);
    }
  });

  it('etiqueta emitida não é postagem: etapa 0 e status de preparação', () => {
    expect(classificarRastreio([ev('Etiqueta emitida')]))
      .toMatchObject({ status: 'preparacao', etapa: 0, categoria: 'etiqueta_emitida' });
    expect(classificarRastreio([ev('Pedido em separação')]))
      .toMatchObject({ status: 'preparacao', etapa: 0, categoria: 'preparacao' });
  });

  it('atraso somente com previsão real vencida, sem entrega e sem problema específico', () => {
    const agora = new Date('2026-12-12T12:00:00Z');
    expect(classificarRastreio([ev('Objeto encaminhado')], { previsao: '2026-12-10T00:00:00Z', agora }))
      .toMatchObject({ status: 'problema', categoria: 'atraso', etapa: 2 });
    // Sem previsão, ausência de atualização não vira atraso.
    expect(classificarRastreio([ev('Objeto encaminhado', '01/12/2026 09:00')], { agora }).categoria)
      .toBe('transferencia');
    // Previsão futura também não.
    expect(classificarRastreio([ev('Objeto encaminhado')], { previsao: '2026-12-20T00:00:00Z', agora }).categoria)
      .toBe('transferencia');
    // Entregue e problema específico vencem o atraso genérico.
    expect(classificarRastreio([ev('Objeto entregue ao destinatário')], { previsao: '2026-12-10T00:00:00Z', agora }).categoria)
      .toBe('entregue');
    expect(classificarRastreio([ev('Destinatário ausente')], { previsao: '2026-12-10T00:00:00Z', agora }).categoria)
      .toBe('destinatario_ausente');
  });

  it('identifica Correios pelo serviço, nome ou código UPU; senão transportadora genérica', () => {
    expect(identificarTransportadora({ servicoCodigo: '03298', codigo: '123456789' })).toBe('correios');
    expect(identificarTransportadora({ servicoNome: 'Correios PAC', codigo: '123456789' })).toBe('correios');
    expect(identificarTransportadora({ servicoNome: 'SEDEX 10', codigo: '123456789' })).toBe('correios');
    expect(identificarTransportadora({ codigo: 'AB123456789BR' })).toBe('correios');
    expect(identificarTransportadora({ servicoCodigo: 'JADLOG', servicoNome: 'Expresso', codigo: '123456789012' })).toBe('transportadora');
    expect(identificarTransportadora({ codigo: 'ABC123456789' })).toBe('transportadora');
  });

  it('status desconhecido preserva a descrição original', () => {
    const r = classificarRastreio([ev('Movimentação especial registrada no centro operacional')]);
    expect(r).toMatchObject({
      categoria: 'desconhecido',
      descricaoAtual: 'Movimentação especial registrada no centro operacional',
    });
  });

  it('transportadora genérica volta na resposta quando o serviço não é dos Correios', async () => {
    const falso = (async (_url: string, init: RequestInit) => {
      const corpo = JSON.parse(String(init.body));
      const eventos = corpo.ShippingServiceCode === 'F_3'
        ? [{ EventDateTime: '10/12/2026 14:30', EventLocation: 'São Paulo - SP', EventDescription: 'Etiqueta emitida' }]
        : [];
      return new Response(JSON.stringify({ TrackingEvents: eventos, ServiceDescrition: 'Expresso' }), { status: 200 });
    }) as unknown as typeof fetch;
    const app = await montar('tok', falso, 'JADLOG');
    const r = await app.inject({ url: '/api/rastreio/123456789012', headers: await cliente(app) });
    expect(r.json()).toMatchObject({
      encontrado: true, status: 'preparacao', etapa: 0,
      categoria: 'etiqueta_emitida', transportadora: 'transportadora', descricaoAtual: 'Etiqueta emitida',
    });
  });
});

describe('rastreio Jadlog e Correios (só essas duas por enquanto)', () => {
  it('só Jadlog e Correios: código numérico não tenta Correios nem serviços descobertos', async () => {
    const tentados: string[] = [];
    const falso = (async (url: string, init: RequestInit) => {
      if (String(url).endsWith('/shipping/info')) {
        return new Response(JSON.stringify({ ShippingSeviceAvailableArray: [{ ServiceCode: 'JAD1', Carrier: 'Jadlog' }, { ServiceCode: 'LOG1', Carrier: 'Loggi' }] }), { status: 200 });
      }
      const corpo = JSON.parse(String(init.body));
      tentados.push(corpo.ShippingServiceCode);
      return new Response(JSON.stringify({ TrackingEvents: [] }), { status: 200 });
    }) as unknown as typeof fetch;
    const app = await montar('tok', falso, '03298,03220,04510,04014');
    const r = await app.inject({ url: '/api/rastreio/641886179', headers: await cliente(app) });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ encontrado: false, eventos: [] });
    // Só a Jadlog (F_3): nada de Correios, nada de descoberta de outros serviços.
    expect(tentados).toEqual(['F_3']);
  });

  it('código Jadlog de 9 dígitos (o que a loja usa) é reconhecido via F_3, mesmo sem /shipping/info', async () => {
    const { limparCacheServicosLoja } = await import('../src/frenet.js');
    limparCacheServicosLoja();
    const tentados: string[] = [];
    const falso = (async (url: string, init: RequestInit) => {
      if (String(url).endsWith('/shipping/info')) return new Response('x', { status: 500 });
      const corpo = JSON.parse(String(init.body));
      tentados.push(corpo.ShippingServiceCode);
      const eventos = corpo.ShippingServiceCode === 'F_3'
        ? [{ EventDateTime: '14/11/2026 18:55', EventLocation: 'Contagem - MG', EventDescription: 'Em transferência' }]
        : [];
      return new Response(JSON.stringify({ TrackingEvents: eventos, ServiceDescrition: 'Jadlog.Package' }), { status: 200 });
    }) as unknown as typeof fetch;
    const app = await montar('tok', falso, '03298,03220,04510,04014');
    const r = await app.inject({ url: '/api/rastreio/632744339', headers: await cliente(app) });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ encontrado: true, transportadora: 'transportadora', status: 'em_transito' });
    expect(tentados).toEqual(['F_3']);
  });

  it('código numérico inexistente: encontrado falso, sem 502, mesmo com /shipping/info fora do ar', async () => {
    const { limparCacheServicosLoja } = await import('../src/frenet.js');
    limparCacheServicosLoja();
    const falso = (async (url: string) => {
      if (String(url).endsWith('/shipping/info')) return new Response('x', { status: 500 });
      return new Response(JSON.stringify({ TrackingEvents: [] }), { status: 200 });
    }) as unknown as typeof fetch;
    const app = await montar('tok', falso, '03298,03220');
    const r = await app.inject({ url: '/api/rastreio/999999999', headers: await cliente(app) });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ encontrado: false, eventos: [] });
  });
});

describe('teto total do rastreio (nunca fica carregando sem fim)', () => {
  it('comTeto desiste no prazo mesmo se a promessa nunca responder', async () => {
    const pendurada = new Promise<never>(() => { /* nunca resolve */ });
    await expect(comTeto(pendurada, 50)).rejects.toThrow('frenet_indisponivel');
  });

  it('fetch da Frenet pendurado: rastrearFrenet erra no teto, sem esperar para sempre', async () => {
    const pendurado = (() => new Promise<Response>(() => { /* nunca responde */ })) as unknown as typeof fetch;
    const inicio = Date.now();
    await expect(rastrearFrenet('AB123456789BR', { token: 'tok', servicos: ['03298'], fetch: pendurado, tetoMs: 150 }))
      .rejects.toThrow('frenet_indisponivel');
    expect(Date.now() - inicio).toBeLessThan(2_000);
  });

  it('Jadlog: página pública e API saem juntas e a página tem prioridade', async () => {
    const chamadas: string[] = [];
    const falso = (async (url: string) => {
      chamadas.push(String(url));
      if (String(url).includes('rastreio.frenet.com.br')) {
        return new Response('<div>ENTRADA — 11/12/2026 10:23:20 - CO SERRA 01</div>', { status: 200 });
      }
      return new Response(JSON.stringify({
        ServiceDescrition: 'Jadlog.Package',
        TrackingEvents: [{ EventDateTime: '10/12/2026 09:00', EventLocation: 'API', EventDescription: 'Objeto postado' }],
      }), { status: 200 });
    }) as unknown as typeof fetch;
    const r = await rastrearFrenet('641886179', { token: 'tok', servicos: ['03298'], fetch: falso });
    expect(r.encontrado).toBe(true);
    expect(r.eventos[0]?.local).toBe('CO SERRA 01');
    expect(chamadas.some((u) => u.includes('rastreio.frenet.com.br'))).toBe(true);
    expect(chamadas.some((u) => u.includes('/tracking/trackinginfo'))).toBe(true);
  });

  it('responde sem esperar salvar, mas o rastreio consultado fica salvo em seguida', async () => {
    const env = loadEnv({ NODE_ENV: 'test', DATABASE_URL: 'memory', DATA_DIR: mkdtempSync(join(tmpdir(), 'jh-')), FRENET_TOKEN: 'tok', FRENET_SERVICOS: '03298' });
    const db = await openDb('memory');
    await migrate(db);
    const falso = (async () => new Response(JSON.stringify({
      ServiceDescrition: 'PAC',
      TrackingEvents: [{ EventDateTime: '10/12/2026 14:30', EventLocation: 'Divinópolis - MG', EventDescription: 'Objeto postado' }],
    }), { status: 200 })) as unknown as typeof fetch;
    const app = await buildApp({ db, env, fetchFrenet: falso });
    const r = await app.inject({ url: '/api/rastreio/AB123456789BR', headers: await cliente(app) });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ encontrado: true, status: 'postado' });
    // Salvar roda em segundo plano: em instantes o código aparece nos salvos.
    let salvos = 0;
    for (let i = 0; i < 40 && !salvos; i++) {
      salvos = (await db.query('select 1 from rastreios_salvos where codigo = $1', ['AB123456789BR'])).rows.length;
      if (!salvos) await new Promise((res) => setTimeout(res, 50));
    }
    expect(salvos).toBe(1);
  });
});
