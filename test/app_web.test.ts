import { describe, it, expect, beforeAll } from 'vitest';
import { setup } from './helpers.js';

let ctx: Awaited<ReturnType<typeof setup>>;
beforeAll(async () => { ctx = await setup(); });

describe('páginas e PWA', () => {
  it('abre o app em qualquer endereço de página, com proteção de segurança', async () => {
    for (const url of ['/', '/manual/cabelos-lisos', '/suporte', '/rastreio', '/catalogo', '/perguntas', '/vip', '/instalar']) {
      const r = await ctx.app.inject({ url });
      expect(r.statusCode).toBe(200);
      expect(r.headers['content-type']).toMatch(/text\/html/);
      expect(r.body).toContain('manifest.webmanifest');
      expect(r.headers['content-security-policy']).toContain("default-src 'self'");
    }
  });

  it('painel é uma página separada', async () => {
    const r = await ctx.app.inject({ url: '/admin' });
    expect(r.body).toContain('admin.js');
    expect(r.body).toContain('noindex');
  });

  it('serve manifesto, service worker, ícones e fontes', async () => {
    const m = await ctx.app.inject({ url: '/manifest.webmanifest' });
    expect(m.statusCode).toBe(200);
    const man = JSON.parse(m.body);
    expect(man.display).toBe('standalone');
    for (const i of man.icons) expect((await ctx.app.inject({ url: i.src })).statusCode).toBe(200);
    expect((await ctx.app.inject({ url: '/sw.js' })).statusCode).toBe(200);
    expect((await ctx.app.inject({ url: '/icones/apple-touch-icon.png' })).statusCode).toBe(200);
    expect((await ctx.app.inject({ url: '/fontes/montserrat-latin-700-normal.woff2' })).statusCode).toBe(200);
    expect((await ctx.app.inject({ url: '/legal/privacidade.html' })).statusCode).toBe(200);
  });

  it('não expõe arquivos fora da pasta pública', async () => {
    expect((await ctx.app.inject({ url: '/../package.json' })).body).not.toContain('"dependencies"');
    expect((await ctx.app.inject({ url: '/api/nao-existe' })).statusCode).toBe(404);
    expect((await ctx.app.inject({ url: '/midia/00000000-0000-0000-0000-000000000000' })).statusCode).toBe(404);
  });

  it('app.js traz as definições da linha do tempo do rastreio (regressão 14/12)', async () => {
    const r = await ctx.app.inject({ url: '/app.js' });
    expect(r.statusCode).toBe(200);
    // Sem estas definições a tela quebra ao desenhar o resultado e fica em 'Buscando seu pedido…'.
    expect(r.body).toContain('const RT_CATEGORIAS');
    expect(r.body).toContain('const RT_STATUS');
    expect(r.body).toContain('function bannersRastreio');
    expect(r.headers['cache-control']).toContain('no-cache');
    const css = await ctx.app.inject({ url: '/app.css' });
    expect(css.headers['cache-control']).toContain('no-cache');
  });

  it('app.js traz as definições do Manual de cuidados (regressão 14/12)', async () => {
    const r = await ctx.app.inject({ url: '/app.js' });
    expect(r.statusCode).toBe(200);
    // Sem estas definições o Manual quebra com "Can't find variable: PASSOS_VIDEO".
    expect(r.body).toContain('const PASSOS_VIDEO');
    expect(r.body).toContain('function produtosSugeridos');
  });

  it('saúde do servidor', async () => {
    const r = await ctx.app.inject({ url: '/saude' });
    expect(r.statusCode).toBe(200);
    expect(r.json().ok).toBe(true);
    expect(r.json().versao).toMatch(/^jh-v\d+$/);
  });
});
