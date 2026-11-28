import { describe, it, expect, beforeAll } from 'vitest';
import { setup, multipart, PNG, createStaff, login } from './helpers.js';

let ctx: Awaited<ReturnType<typeof setup>>;
beforeAll(async () => { ctx = await setup(); });

const valido = { nome: 'Maria da Silva', whatsapp: '(11) 98765-4321', pedido: '1234', motivo: 'rastreio', descricao: 'Meu pedido ainda não chegou, podem verificar?', consentimento: 'sim' };

describe('suporte', () => {
  it('abre chamado com anexo e gera protocolo', async () => {
    const body = multipart(valido, [{ name: 'anexos', filename: 'foto.png', type: 'image/png', data: PNG }]);
    const r = await ctx.app.inject({ method: 'POST', url: '/api/suporte', ...body });
    expect(r.statusCode).toBe(201);
    expect(r.json().protocolo).toMatch(/^JH-\d{8}-[A-Z2-9]{5}$/);
    const t = (await ctx.db.query('select * from support_tickets where protocol = $1', [r.json().protocolo])).rows[0];
    expect(t.whatsapp).toBe('11987654321');
    const a = await ctx.db.query('select count(*)::int n from support_attachments where ticket_id = $1', [t.id]);
    expect(a.rows[0].n).toBe(1);
  });

  it('não duplica o mesmo chamado enviado duas vezes', async () => {
    const dados = { ...valido, descricao: 'Quero trocar a cor do cabelo que comprei semana passada.' };
    const a = await ctx.app.inject({ method: 'POST', url: '/api/suporte', ...multipart(dados) });
    const b = await ctx.app.inject({ method: 'POST', url: '/api/suporte', ...multipart(dados) });
    expect(a.statusCode).toBe(201);
    expect(b.statusCode).toBe(200);
    expect(b.json().repetido).toBe(true);
    expect(b.json().protocolo).toBe(a.json().protocolo);
  });

  it('recusa dados inválidos, arquivo falso e falta de consentimento', async () => {
    const semZap = await ctx.app.inject({ method: 'POST', url: '/api/suporte', ...multipart({ ...valido, whatsapp: '123' }) });
    expect(semZap.statusCode).toBe(400);
    const semAceite = await ctx.app.inject({ method: 'POST', url: '/api/suporte', ...multipart({ ...valido, consentimento: '' }) });
    expect(semAceite.statusCode).toBe(400);
    const exe = await ctx.app.inject({ method: 'POST', url: '/api/suporte', ...multipart({ ...valido, descricao: 'arquivo esquisito enviado aqui' }, [{ name: 'a', filename: 'foto.png', type: 'image/png', data: Buffer.from('MZ' + 'x'.repeat(50)) }]) });
    expect(exe.statusCode).toBe(400);
    expect(exe.json().erro).toMatch(/Tipo de arquivo/);
  });

  it('consulta só com protocolo + WhatsApp certos', async () => {
    const r = await ctx.app.inject({ method: 'POST', url: '/api/suporte', ...multipart({ ...valido, descricao: 'Como faço para lavar o cabelo cacheado?' }) });
    const protocolo = r.json().protocolo;
    const errado = await ctx.app.inject({ method: 'POST', url: '/api/suporte/consultar', payload: { protocolo, whatsapp: '11911112222' } });
    expect(errado.statusCode).toBe(404);
    const certo = await ctx.app.inject({ method: 'POST', url: '/api/suporte/consultar', payload: { protocolo: protocolo.toLowerCase(), whatsapp: '5511987654321' } });
    expect(certo.statusCode).toBe(200);
    expect(certo.json().chamado.statusTexto).toBe('Recebido');
  });

  it('equipe responde, cliente vê a resposta, e anexo privado não é público', async () => {
    const body = multipart({ ...valido, descricao: 'Chegou com um defeito, segue foto.' }, [{ name: 'a', filename: 'f.png', type: 'image/png', data: PNG }]);
    const protocolo = (await ctx.app.inject({ method: 'POST', url: '/api/suporte', ...body })).json().protocolo;
    const atendente = await login(ctx.app, await createStaff(ctx.db, 'atendente'));
    const lista = await ctx.app.inject({ method: 'GET', url: `/api/admin/suporte?busca=${protocolo}`, headers: atendente });
    const id = lista.json().chamados[0].id;
    const det = await ctx.app.inject({ method: 'GET', url: `/api/admin/suporte/${id}`, headers: atendente });
    const anexo = det.json().chamado.anexos[0].url;
    expect((await ctx.app.inject({ method: 'GET', url: anexo })).statusCode).toBe(404);
    expect((await ctx.app.inject({ method: 'GET', url: anexo, headers: atendente })).statusCode).toBe(200);

    const resp = await ctx.app.inject({ method: 'POST', url: `/api/admin/suporte/${id}/responder`, headers: atendente, payload: { texto: 'Vamos trocar para você!', finalizar: true } });
    expect(resp.statusCode).toBe(200);
    const visto = await ctx.app.inject({ method: 'POST', url: '/api/suporte/consultar', payload: { protocolo, whatsapp: '11987654321' } });
    expect(visto.json().chamado.status).toBe('finalizado');
    expect(visto.json().chamado.mensagens.at(-1)).toMatchObject({ autor: 'equipe', texto: 'Vamos trocar para você!' });
    const log = await ctx.db.query(`select count(*)::int n from audit_log where action = 'suporte.responder' and entity_id = $1`, [id]);
    expect(log.rows[0].n).toBe(1);
  });
});
