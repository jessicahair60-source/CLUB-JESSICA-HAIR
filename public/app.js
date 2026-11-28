/* Jessica Hair Club — aplicativo das clientes (sem dependências externas). */
'use strict';

// ───────────── Ícones (traço) ─────────────
const svg = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
const I = {
  inicio: svg('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>'),
  livro: svg('<path d="M2 5.5C4.5 4 8 4 12 6c4-2 7.5-2 10-.5V19c-2.5-1.5-6-1.5-10 .5-4-2-7.5-2-10-.5z"/><path d="M12 6v13.5"/>'),
  suporte: svg('<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2.5" y="13" width="4" height="6" rx="1.5"/><rect x="17.5" y="13" width="4" height="6" rx="1.5"/><path d="M19.5 19c0 1.5-2 2.5-5 2.5H12"/>'),
  coroa: svg('<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/><path d="M5 19h14"/>'),
  presente: svg('<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13"/><path d="M12 8C10 4 6.5 4.5 7 7c.3 1.3 2.5 1 5 1zM12 8c2-4 5.5-3.5 5-1-.3 1.3-2.5 1-5 1z"/>'),
  etiqueta: svg('<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>'),
  selo: svg('<path d="M12 2.5l2.4 1.7 2.9-.2 1 2.8 2.4 1.7-.9 2.8.9 2.8-2.4 1.7-1 2.8-2.9-.2L12 21.5l-2.4-1.7-2.9.2-1-2.8L3.3 15.5l.9-2.8-.9-2.8 2.4-1.7 1-2.8 2.9.2z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>'),
  pessoas: svg('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c3 .1 5 2.4 5 5.3"/>'),
  cadeado: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', 'stroke-width="2.4"'),
  seta: svg('<path d="M9 5l7 7-7 7"/>', 'stroke-width="2.2"'),
  voltar: svg('<path d="M15 5l-7 7 7 7"/>', 'stroke-width="2.4" style="width:26px;height:26px"'),
  baixar: svg('<path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/>'),
  check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 'stroke-width="2.4"'),
  clipe: svg('<path d="M20 11.5l-8.2 8.2a5 5 0 0 1-7-7L13 4.5a3.3 3.3 0 0 1 4.7 4.7l-8.2 8.2a1.6 1.6 0 0 1-2.3-2.3L14.8 7.5"/>'),
  relogio: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  busca: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
  copiar: svg('<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>'),
  compartilhar: svg('<path d="M12 3v13M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>'),
  maisQuadrado: svg('<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>'),
  menuPontos: svg('<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>', 'stroke-width="2.4"'),
  play: svg('<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z"/>'),
  info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', 'stroke-width="2.2"'),
};
const coroaCheia = '<svg viewBox="0 0 26 16" aria-hidden="true"><path fill="currentColor" d="M1 4l6 5 6-8 6 8 6-5-2 11H3z"/></svg>';

// ───────────── Utilidades ─────────────
const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const brl = (cents) => (Number(cents || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const fone = (d) => (d && d.length >= 10 ? `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}` : d || '');
const dataHora = (iso) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const $ = (sel, root = document) => root.querySelector(sel);
const app = $('#app');

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento: segue sem lembrar */ } },
};

async function api(path, opts = {}) {
  const init = { method: opts.method || 'GET', headers: {}, credentials: 'same-origin' };
  if (opts.form) init.body = opts.form;
  else if (opts.body !== undefined) { init.body = JSON.stringify(opts.body); init.headers['content-type'] = 'application/json'; }
  let res;
  try { res = await fetch(path, init); } catch { throw new Error('Sem conexão com a internet. Confira e tente de novo.'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.erro || 'Não foi possível concluir. Tente de novo.'); e.status = res.status; throw e; }
  return data;
}

function toast(msg) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}

async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); toast('Copiado!'); }
  catch { prompt('Copie o texto:', texto); }
}

let CONFIG = null;
const config = async () => (CONFIG ||= await api('/api/config').catch(() => ({ vipPriceCents: 1490, supportResponseHours: 24, referralCommissionCents: 1000, loyaltyDiscountPercent: 50, loyaltyStampsRequired: 9, raffleGoal: 50, subscriptionsOpen: false })));

// ───────────── Benefícios do clube ─────────────
const BENEFICIOS = (c) => [
  {
    id: 'indicacao', icone: I.pessoas, titulo: 'Indicação premiada', curto: `Ganhe ${brl(c.referralCommissionCents)} por compra indicada`,
    texto: `Você recebe um link só seu para indicar amigas. A cada compra válida feita por uma amiga indicada, você ganha ${brl(c.referralCommissionCents)}.`,
    itens: ['Compartilhe seu link pelo WhatsApp com um toque.', 'O valor é liberado depois que a compra é confirmada e passa o prazo de devolução.', 'Use como crédito nas suas compras ou resgate via Pix.', 'Acompanhe tudo na sua carteira digital.'],
  },
  {
    id: 'sorteio', icone: I.presente, titulo: 'Sorteio mensal', curto: 'Concorra a um cabelo exclusivo',
    texto: 'Assinantes VIP participam das campanhas mensais de sorteio de cabelos.',
    itens: [`As campanhas começam quando o clube atingir ${c.raffleGoal} clientes VIP, após a regularização necessária.`, 'Cada campanha terá regulamento, prêmio e data divulgados aqui no app.'],
    progresso: true,
  },
  {
    id: 'ofertas', icone: I.etiqueta, titulo: 'Ofertas VIP', curto: 'Condições especiais para você',
    texto: 'Preços especiais e promoções exclusivas em produtos selecionados da Jessica Hair.',
    itens: ['Veja quanto você economiza em cada produto.', 'Ofertas novas avisadas no app.', 'Os preços VIP valem só para assinantes ativas.'],
  },
  {
    id: 'fidelidade', icone: I.selo, titulo: 'Cartão fidelidade', curto: `A cada compra, um selo. Na ${c.loyaltyStampsRequired + 1}ª, ${c.loyaltyDiscountPercent}% OFF`,
    texto: `Cada compra válida vale um selo no seu cartão digital. Juntou ${c.loyaltyStampsRequired} selos? A sua ${c.loyaltyStampsRequired + 1}ª compra tem ${c.loyaltyDiscountPercent}% de desconto.`,
    itens: ['Os selos entram sozinhos depois que a compra é confirmada.', 'Depois de usar o desconto, um cartão novo começa.', 'Veja o histórico de selos a qualquer momento.'],
  },
];

async function abrirBeneficio(id) {
  const c = await config();
  const b = BENEFICIOS(c).find((x) => x.id === id);
  if (!b) return;
  const fundo = document.createElement('div');
  fundo.className = 'gaveta-fundo';
  fundo.innerHTML = `
    <div class="gaveta" role="dialog" aria-modal="true" aria-labelledby="gaveta-titulo">
      <div class="puxador"></div>
      <div class="icone-grande">${b.icone}</div>
      <h2 id="gaveta-titulo">${h(b.titulo)}</h2>
      <p>${h(b.texto)}</p>
      <ul>${b.itens.map((i) => `<li>${h(i)}</li>`).join('')}</ul>
      ${b.progresso ? '<div id="gaveta-progresso"></div>' : ''}
      <p class="pilula" style="margin-bottom:16px">${I.cadeado.replace('<svg', '<svg style="width:12px;height:12px;vertical-align:-1px"')} Exclusivo para clientes VIP</p>
      <div class="acoes">
        <a class="botao botao-ouro" href="/vip" data-fechar>QUERO SER VIP ${I.seta}</a>
        <button class="botao botao-claro" type="button" data-fechar>Agora não</button>
      </div>
    </div>`;
  const fechar = () => { fundo.remove(); document.removeEventListener('keydown', esc); };
  const esc = (e) => { if (e.key === 'Escape') fechar(); };
  fundo.addEventListener('click', (e) => { if (e.target === fundo || e.target.closest('[data-fechar]')) fechar(); });
  document.addEventListener('keydown', esc);
  document.body.appendChild(fundo);
  $('.botao-ouro', fundo).focus();
  if (b.progresso) progressoSorteio($('#gaveta-progresso', fundo));
}

async function progressoSorteio(alvo) {
  try {
    const p = await api('/api/clube/progresso');
    const pct = Math.min(100, Math.round((p.ativas / p.meta) * 100));
    alvo.innerHTML = `<div class="cartao" style="margin-bottom:16px">
      <strong>${p.ativas} de ${p.meta} clientes VIP</strong>
      <div class="progresso" role="progressbar" aria-valuemin="0" aria-valuemax="${p.meta}" aria-valuenow="${p.ativas}"><div style="width:${pct}%"></div></div>
      <small style="color:var(--texto-suave)">${p.ativas >= p.meta ? 'Meta atingida! Em breve divulgaremos a primeira campanha.' : `Faltam ${p.meta - p.ativas} para começarmos.`}</small>
    </div>`;
  } catch { alvo.innerHTML = ''; }
}

// ───────────── Páginas ─────────────
async function paginaInicio() {
  const c = await config();
  const hero = c.heroUrl ? `<img class="foto" src="${h(c.heroUrl)}" alt="">` : `<svg class="enfeite" viewBox="0 0 26 16" aria-hidden="true"><path fill="currentColor" d="M1 4l6 5 6-8 6 8 6-5-2 11H3z"/></svg>`;
  app.innerHTML = `
    <section class="hero">
      ${hero}
      <h1>Bem-vinda à <span>Jessica Hair!</span></h1>
      <p>Sua central de cuidados, atendimento e benefícios exclusivos.</p>
    </section>
    <div class="gratis">
      <a class="card-gratis" href="/manual">${I.livro}<strong>Manual de cuidados</strong><span class="pilula">Acesso gratuito</span></a>
      <a class="card-gratis" href="/suporte">${I.suporte}<strong>Suporte ao cliente</strong><span class="pilula">Acesso gratuito</span></a>
    </div>
    <section class="banner-vip" aria-labelledby="vip-titulo">
      <svg class="coroa-grande" viewBox="0 0 26 16" aria-hidden="true"><path fill="currentColor" d="M1 4l6 5 6-8 6 8 6-5-2 11H3z"/></svg>
      <h2 id="vip-titulo">${coroaCheia} Quer ser VIP?</h2>
      <p>Ganhe dinheiro indicando amigas, economize nas suas compras e aproveite benefícios exclusivos!</p>
      <div class="preco">Apenas <b>${h(brl(c.vipPriceCents))}</b> por mês</div>
      <a class="botao botao-ouro" href="/vip">QUERO SER VIP ${I.seta}</a>
    </section>
    <h2 class="secao">Conheça os benefícios do Clube VIP</h2>
    ${gradeBeneficios(c)}
    ${rodape()}`;
}

function gradeBeneficios(c) {
  return `<div class="beneficios">${BENEFICIOS(c).map((b) => `
    <button class="card-beneficio" type="button" data-beneficio="${b.id}" aria-label="${h(b.titulo)}: exclusivo para VIP. Ver detalhes">
      <span class="cadeado">${I.cadeado}</span>
      ${b.icone}<strong>${h(b.titulo)}</strong><small>${h(b.curto)}</small>
    </button>`).join('')}</div>`;
}

const rodape = () => `<footer class="rodape"><a href="/instalar">Instalar aplicativo</a><a href="/privacidade">Privacidade</a><a href="/termos">Termos de uso</a></footer>`;

async function paginaBeneficios() {
  const c = await config();
  app.innerHTML = `
    <h1 class="pagina-titulo">Benefícios do Clube VIP</h1>
    <p class="pagina-sub">Toque em um benefício para saber como funciona.</p>
    ${gradeBeneficios(c)}
    <div class="grupo-botoes"><a class="botao botao-ouro" href="/vip">QUERO SER VIP ${I.seta}</a></div>`;
}

async function paginaVip() {
  const c = await config();
  const ben = BENEFICIOS(c);
  app.innerHTML = `
    <h1 class="pagina-titulo">Jessica Hair VIP</h1>
    <p class="pagina-sub">Tudo isso por <strong>${h(brl(c.vipPriceCents))} por mês</strong>. Cancele quando quiser.</p>
    <ul class="vip-lista">${ben.map((b) => `<li>${b.icone}<div><strong>${h(b.titulo)}</strong><small>${h(b.texto)}</small></div></li>`).join('')}</ul>
    <div id="vip-acao"></div>`;
  const alvo = $('#vip-acao');
  if (c.subscriptionsOpen) {
    alvo.innerHTML = `<div class="grupo-botoes"><a class="botao botao-ouro" href="/assinar">ASSINAR AGORA ${I.seta}</a></div>`;
    return;
  }
  alvo.innerHTML = `
    <h2 class="secao">As assinaturas abrem em breve</h2>
    <form class="form" id="form-interesse" novalidate>
      <p style="margin:0">Deixe seu WhatsApp e avisamos você assim que o clube abrir.</p>
      <div class="campo"><label for="i-nome">Seu nome</label><input id="i-nome" name="nome" type="text" autocomplete="name" required maxlength="120"></div>
      <div class="campo"><label for="i-zap">WhatsApp com DDD</label><input id="i-zap" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel" placeholder="(11) 98765-4321" required></div>
      <label class="aceite"><input type="checkbox" name="aceite" required> <span>Aceito receber o aviso da Jessica Hair no WhatsApp. Veja a <a href="/privacidade">política de privacidade</a>.</span></label>
      <p class="erro-form" role="alert"></p>
      <button class="botao botao-rosa" type="submit">ME AVISE QUANDO ABRIR</button>
    </form>`;
  const f = $('#form-interesse');
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const erro = $('.erro-form', f);
    erro.textContent = '';
    if (!f.aceite.checked) { erro.textContent = 'Marque a caixa para aceitar o aviso.'; return; }
    const btn = $('button[type=submit]', f); btn.disabled = true;
    try {
      await api('/api/vip/interesse', { method: 'POST', body: { nome: f.nome.value, whatsapp: f.whatsapp.value, consentimento: true } });
      alvo.innerHTML = `<div class="sucesso" style="margin-top:20px"><div class="ok">${I.check}</div><strong>Prontinho!</strong><p style="margin:0">Você será avisada no WhatsApp assim que as assinaturas abrirem.</p></div>`;
    } catch (err) { erro.textContent = err.message; btn.disabled = false; }
  });
}

// ───── Manual ─────
async function paginaManual() {
  const { categorias } = await api('/api/manual');
  app.innerHTML = `
    <h1 class="pagina-titulo">Manual de cuidados</h1>
    <p class="pagina-sub">Aprenda a cuidar do seu cabelo e mantê-lo sempre lindo, saudável e duradouro.</p>
    <div class="lista">${categorias.map((c) => `
      <a class="item" href="/manual/${encodeURIComponent(c.slug)}">
        ${c.capa ? `<img class="mini" src="${h(c.capa)}" alt="" loading="lazy">` : `<span class="mini">${I.livro}</span>`}
        <span class="txt"><strong>${h(c.titulo)}</strong><small>${c.artigos ? `${c.artigos} ${c.artigos === 1 ? 'conteúdo' : 'conteúdos'}` : 'Em breve'}</small></span>
        ${I.seta}
      </a>`).join('')}</div>
    ${rodape()}`;
}

async function paginaCategoria(slug) {
  const { categoria, artigos } = await api(`/api/manual/${encodeURIComponent(slug)}`);
  document.title = `${categoria.titulo} · Jessica Hair Club`;
  app.innerHTML = `
    <p class="migalha"><a href="/manual">Manual de cuidados</a></p>
    <h1 class="pagina-titulo" style="margin-top:4px">${h(categoria.titulo)}</h1>
    <p class="pagina-sub">${h(categoria.descricao)}</p>
    ${artigos.length ? `<div class="lista">${artigos.map((a) => `
      <a class="item" href="/manual/${encodeURIComponent(categoria.slug)}/${encodeURIComponent(a.slug)}">
        ${a.capa ? `<img class="mini" src="${h(a.capa)}" alt="" loading="lazy">` : `<span class="mini">${a.temVideo ? I.play : I.livro}</span>`}
        <span class="txt"><strong>${h(a.titulo)}</strong>${a.resumo ? `<small>${h(a.resumo)}</small>` : ''}</span>
        ${I.seta}
      </a>`).join('')}</div>`
      : `<div class="vazio">${I.livro}<p style="margin:0"><strong>Conteúdo em preparação</strong><br>Estamos preparando este guia para você. Enquanto isso, fale com a gente pelo suporte.</p><div class="grupo-botoes"><a class="botao botao-claro" href="/suporte">Falar com o suporte</a></div></div>`}`;
}

function youtubeId(url) {
  const m = /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/.exec(url || '');
  return m ? m[1] : null;
}
function vimeoId(url) { const m = /vimeo\.com\/(\d+)/.exec(url || ''); return m ? m[1] : null; }

function textoParaHtml(texto) {
  const blocos = String(texto || '').replace(/\r/g, '').split(/\n\s*\n/);
  return blocos.map((b) => {
    const linhas = b.split('\n').filter((l) => l.trim());
    if (linhas.length && linhas.every((l) => /^\s*[-•*]\s+/.test(l))) {
      return `<ul>${linhas.map((l) => `<li>${h(l.replace(/^\s*[-•*]\s+/, ''))}</li>`).join('')}</ul>`;
    }
    return linhas.length ? `<p>${linhas.map(h).join('<br>')}</p>` : '';
  }).join('');
}

async function paginaArtigo(slug, artigoSlug) {
  const { artigo: a } = await api(`/api/manual/${encodeURIComponent(slug)}/${encodeURIComponent(artigoSlug)}`);
  document.title = `${a.titulo} · Jessica Hair Club`;
  let video = '';
  if (a.video) video = `<div class="video"><video src="${h(a.video)}" controls playsinline preload="metadata"></video></div>`;
  else if (youtubeId(a.videoLink)) video = `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${youtubeId(a.videoLink)}" title="${h(a.titulo)}" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
  else if (vimeoId(a.videoLink)) video = `<div class="video"><iframe src="https://player.vimeo.com/video/${vimeoId(a.videoLink)}" title="${h(a.titulo)}" allow="fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
  else if (a.videoLink) video = `<p><a class="botao botao-claro" href="${h(a.videoLink)}" target="_blank" rel="noopener">${I.play} Assistir ao vídeo</a></p>`;
  app.innerHTML = `
    <p class="migalha"><a href="/manual">Manual</a> › <a href="/manual/${encodeURIComponent(a.categoria.slug)}">${h(a.categoria.titulo)}</a></p>
    <article class="artigo">
      ${a.capa ? `<img class="capa" src="${h(a.capa)}" alt="">` : ''}
      <div class="corpo">
        <h1>${h(a.titulo)}</h1>
        ${a.resumo ? `<p class="resumo">${h(a.resumo)}</p>` : ''}
        ${video}
        <div class="texto">${textoParaHtml(a.texto)}</div>
      </div>
    </article>
    <div class="grupo-botoes">
      ${navigator.share ? `<button class="botao botao-claro" type="button" id="compartilhar">${I.compartilhar} Compartilhar</button>` : ''}
      <a class="botao botao-claro" href="/suporte?motivo=manual">Ficou com dúvida? Fale com o suporte</a>
    </div>`;
  $('#compartilhar')?.addEventListener('click', () => navigator.share({ title: a.titulo, url: location.href }).catch(() => {}));
}

// ───── Suporte ─────
const MOTIVOS = [
  ['rastreio', 'Rastreio'], ['pedido', 'Dúvidas sobre meu pedido'], ['manual', 'Manual de cuidados'],
  ['trocas', 'Trocas e devoluções'], ['produto', 'Dúvidas sobre o produto'], ['outros', 'Outros assuntos'],
];

async function paginaSuporte() {
  const c = await config();
  const motivoInicial = new URLSearchParams(location.search).get('motivo');
  const meus = store.get('jh_chamados', []);
  app.innerHTML = `
    <h1 class="pagina-titulo">Suporte ao cliente</h1>
    <p class="pagina-sub">Conte o que aconteceu. Você recebe um número de protocolo para acompanhar.</p>
    <div class="aviso" role="note">${I.relogio}<span>Nosso prazo de resposta para suporte é de até ${h(c.supportResponseHours)} horas. Para agilizar o atendimento, não respondemos mensagens de áudio.</span></div>
    ${c.whatsapp ? `<a class="item" href="https://wa.me/55${h(c.whatsapp)}" target="_blank" rel="noopener" style="margin-bottom:16px"><span class="mini">${I.suporte}</span><span class="txt"><strong>WhatsApp do suporte</strong><small>${h(fone(c.whatsapp))} · só mensagens de texto</small></span>${I.seta}</a>` : ''}
    ${meus.length ? `<a class="item" href="/suporte/acompanhar" style="margin-bottom:16px"><span class="mini">${I.busca}</span><span class="txt"><strong>Acompanhar meus chamados</strong><small>${meus.length} ${meus.length === 1 ? 'chamado aberto' : 'chamados abertos'} neste aparelho</small></span>${I.seta}</a>` : ''}
    <form class="form" id="form-suporte" novalidate>
      <div class="campo"><label for="s-nome">Nome completo</label><input id="s-nome" name="nome" type="text" autocomplete="name" required maxlength="120"></div>
      <div class="campo"><label for="s-zap">WhatsApp com DDD</label><input id="s-zap" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel" placeholder="(11) 98765-4321" required></div>
      <div class="campo"><label for="s-pedido">Número do pedido <span class="dica">(se souber)</span></label><input id="s-pedido" name="pedido" type="text" inputmode="numeric" maxlength="40"></div>
      <fieldset class="campo" style="border:0;padding:0;margin:0">
        <legend class="rotulo">Motivo do atendimento</legend>
        <div class="chips">${MOTIVOS.map(([v, t]) => `<label><input type="radio" name="motivo" value="${v}" ${v === motivoInicial ? 'checked' : ''} required><span>${t}</span></label>`).join('')}</div>
      </fieldset>
      <div class="campo"><label for="s-desc">Descreva a sua solicitação</label><textarea id="s-desc" name="descricao" required maxlength="4000" placeholder="Conte com detalhes para podermos ajudar mais rápido."></textarea></div>
      <div class="campo">
        <span class="rotulo">Fotos ou documentos <span class="dica">(opcional, até 5)</span></span>
        <label class="anexar" for="s-anexos">${I.clipe} Anexar fotos, vídeos ou PDF</label>
        <input id="s-anexos" type="file" multiple accept="image/*,video/mp4,video/quicktime,application/pdf" class="sr">
        <ul class="arquivos" id="lista-anexos"></ul>
      </div>
      <label class="aceite"><input type="checkbox" name="aceite" required> <span>Autorizo o uso dos meus dados para este atendimento, conforme a <a href="/privacidade">política de privacidade</a>.</span></label>
      <p class="erro-form" role="alert"></p>
      <button class="botao botao-rosa" type="submit">ENVIAR SOLICITAÇÃO</button>
    </form>
    <div class="grupo-botoes"><a class="botao botao-claro" href="/suporte/acompanhar">${I.busca} Já tenho um protocolo</a></div>`;

  const f = $('#form-suporte');
  let arquivos = [];
  const lista = $('#lista-anexos');
  const desenharArquivos = () => {
    lista.innerHTML = arquivos.map((a, i) => `<li><span>${h(a.name)} <small>(${(a.size / 1024 / 1024).toFixed(1)} MB)</small></span><button type="button" data-tirar="${i}">Remover</button></li>`).join('');
  };
  $('#s-anexos').addEventListener('change', (e) => {
    arquivos = arquivos.concat([...e.target.files]).slice(0, 5);
    e.target.value = '';
    desenharArquivos();
  });
  lista.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tirar]');
    if (b) { arquivos.splice(Number(b.dataset.tirar), 1); desenharArquivos(); }
  });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const erro = $('.erro-form', f);
    erro.textContent = '';
    const motivo = f.querySelector('input[name=motivo]:checked');
    if (f.nome.value.trim().length < 3) return (erro.textContent = 'Informe seu nome completo.');
    if (f.whatsapp.value.replace(/\D/g, '').length < 10) return (erro.textContent = 'Informe seu WhatsApp com DDD.');
    if (!motivo) return (erro.textContent = 'Escolha o motivo do atendimento.');
    if (f.descricao.value.trim().length < 10) return (erro.textContent = 'Conte um pouco mais sobre a sua solicitação.');
    if (!f.aceite.checked) return (erro.textContent = 'Marque a autorização para podermos atender você.');
    const grande = arquivos.find((a) => a.size > 10 * 1024 * 1024);
    if (grande) return (erro.textContent = `O arquivo "${grande.name}" passa de 10 MB.`);
    const fd = new FormData();
    fd.append('nome', f.nome.value); fd.append('whatsapp', f.whatsapp.value); fd.append('pedido', f.pedido.value);
    fd.append('motivo', motivo.value); fd.append('descricao', f.descricao.value); fd.append('consentimento', 'sim');
    arquivos.forEach((a) => fd.append('anexos', a, a.name));
    const btn = $('button[type=submit]', f); btn.disabled = true; btn.textContent = 'ENVIANDO...';
    try {
      const r = await api('/api/suporte', { method: 'POST', form: fd });
      const zap = f.whatsapp.value.replace(/\D/g, '');
      const lista = store.get('jh_chamados', []).filter((x) => x.protocolo !== r.protocolo);
      lista.unshift({ protocolo: r.protocolo, whatsapp: zap, em: new Date().toISOString() });
      store.set('jh_chamados', lista.slice(0, 20));
      window.scrollTo(0, 0);
      app.innerHTML = `
        <div class="sucesso" style="margin-top:24px">
          <div class="ok">${I.check}</div>
          <h1 style="margin:0;font-size:22px">${r.repetido ? 'Já recebemos este chamado' : 'Solicitação recebida!'}</h1>
          <p style="margin:0">Guarde o seu número de protocolo:</p>
          <div class="protocolo">${h(r.protocolo)}</div>
          <button class="botao botao-claro" type="button" id="copiar-protocolo">${I.copiar} Copiar protocolo</button>
          <p style="margin:0;font-size:14px;color:var(--texto-suave)">Respondemos em até ${h(c.supportResponseHours)} horas. Você pode acompanhar a resposta aqui no app.</p>
          <a class="botao botao-rosa" href="/suporte/acompanhar?p=${encodeURIComponent(r.protocolo)}">ACOMPANHAR CHAMADO</a>
        </div>`;
      $('#copiar-protocolo').addEventListener('click', () => copiar(r.protocolo));
    } catch (err) {
      erro.textContent = err.message; btn.disabled = false; btn.textContent = 'ENVIAR SOLICITAÇÃO';
    }
  });
}

async function paginaAcompanhar() {
  const meus = store.get('jh_chamados', []);
  const p = new URLSearchParams(location.search).get('p');
  const salvo = meus.find((x) => x.protocolo === p);
  app.innerHTML = `
    <p class="migalha"><a href="/suporte">Suporte</a></p>
    <h1 class="pagina-titulo" style="margin-top:4px">Acompanhar chamado</h1>
    <p class="pagina-sub">Use o protocolo e o WhatsApp informados no chamado.</p>
    ${meus.length ? `<div class="lista" style="margin-bottom:18px">${meus.map((m) => `
      <button class="item" type="button" data-ver="${h(m.protocolo)}" style="border:0;text-align:left;width:100%">
        <span class="mini">${I.suporte}</span><span class="txt"><strong>${h(m.protocolo)}</strong><small>Aberto em ${h(dataHora(m.em))}</small></span>${I.seta}
      </button>`).join('')}</div>` : ''}
    <form class="form" id="form-consulta" novalidate>
      <div class="campo"><label for="c-prot">Protocolo</label><input id="c-prot" name="protocolo" type="text" autocapitalize="characters" placeholder="JH-20261128-ABCDE" required value="${h(p || '')}"></div>
      <div class="campo"><label for="c-zap">WhatsApp com DDD</label><input id="c-zap" name="whatsapp" type="tel" inputmode="tel" required value="${h(salvo?.whatsapp || '')}"></div>
      <p class="erro-form" role="alert"></p>
      <button class="botao botao-rosa" type="submit">VER MEU CHAMADO</button>
    </form>
    <div id="resultado"></div>`;
  const f = $('#form-consulta');
  const consultar = async (protocolo, whatsapp) => {
    const erro = $('.erro-form', f); erro.textContent = '';
    try {
      const { chamado } = await api('/api/suporte/consultar', { method: 'POST', body: { protocolo, whatsapp } });
      mostrarChamado(chamado, whatsapp);
    } catch (err) { erro.textContent = err.message; $('#resultado').innerHTML = ''; }
  };
  f.addEventListener('submit', (e) => { e.preventDefault(); consultar(f.protocolo.value, f.whatsapp.value); });
  app.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ver]');
    if (!b) return;
    const m = meus.find((x) => x.protocolo === b.dataset.ver);
    f.protocolo.value = m.protocolo; f.whatsapp.value = m.whatsapp;
    consultar(m.protocolo, m.whatsapp);
  });
  if (p && salvo) consultar(p, salvo.whatsapp);
}

function mostrarChamado(c, whatsapp) {
  const alvo = $('#resultado');
  alvo.innerHTML = `
    <section class="cartao" style="margin-top:18px" aria-live="polite">
      <div class="linha-info"><span>Protocolo</span><strong>${h(c.protocolo)}</strong></div>
      <div class="linha-info"><span>Situação</span><span class="status ${c.status === 'finalizado' ? 'finalizado' : ''}">${h(c.statusTexto)}</span></div>
      <div class="linha-info"><span>Motivo</span><span>${h(c.motivo)}</span></div>
      ${c.pedido ? `<div class="linha-info"><span>Pedido</span><span>${h(c.pedido)}</span></div>` : ''}
      <div class="linha-info"><span>Aberto em</span><span>${h(dataHora(c.criadoEm))}</span></div>
      ${c.anexos ? `<div class="linha-info"><span>Anexos</span><span>${c.anexos}</span></div>` : ''}
    </section>
    <div class="conversa">${c.mensagens.map((m) => `<div class="balao ${m.autor}">${h(m.texto)}<small>${m.autor === 'equipe' ? 'Equipe Jessica Hair · ' : ''}${h(dataHora(m.em))}</small></div>`).join('')}</div>
    ${c.status === 'finalizado' ? '<p style="text-align:center;color:var(--texto-suave)">Este chamado foi finalizado. Se precisar, abra um novo.</p>' : `
    <form class="form" id="form-msg" novalidate>
      <div class="campo"><label for="m-txt">Enviar mais informações</label><textarea id="m-txt" name="texto" required maxlength="4000" style="min-height:90px"></textarea></div>
      <p class="erro-form" role="alert"></p>
      <button class="botao botao-rosa" type="submit">ENVIAR MENSAGEM</button>
    </form>`}`;
  const f = $('#form-msg');
  f?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const erro = $('.erro-form', f);
    if (f.texto.value.trim().length < 2) return (erro.textContent = 'Escreva a sua mensagem.');
    const btn = $('button', f); btn.disabled = true;
    try {
      await api('/api/suporte/mensagem', { method: 'POST', body: { protocolo: c.protocolo, whatsapp, texto: f.texto.value } });
      const { chamado } = await api('/api/suporte/consultar', { method: 'POST', body: { protocolo: c.protocolo, whatsapp } });
      mostrarChamado(chamado, whatsapp);
      toast('Mensagem enviada!');
    } catch (err) { erro.textContent = err.message; btn.disabled = false; }
  });
}

// ───── Instalação (PWA) ─────
let pedidoInstalacao = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedidoInstalacao = e; });
window.addEventListener('appinstalled', () => { pedidoInstalacao = null; toast('Aplicativo instalado!'); });
const instalado = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ehIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

async function paginaInstalar() {
  const iphone = ehIphone();
  app.innerHTML = `
    <h1 class="pagina-titulo">Instalar o aplicativo</h1>
    <p class="pagina-sub">Tenha a Jessica Hair na tela inicial do seu celular, como um aplicativo. Não ocupa espaço e não precisa de loja de aplicativos.</p>
    <div id="instalar-acao"></div>
    <h2 class="secao">${iphone ? 'No iPhone (Safari)' : 'No Android (Chrome)'}</h2>
    <div class="cartao">${iphone ? `
      <ol class="passos">
        <li><span>Abra este site no <strong>Safari</strong>.</span></li>
        <li><span>Toque no botão Compartilhar ${I.compartilhar} na barra de baixo.</span></li>
        <li><span>Role e toque em <strong>Adicionar à Tela de Início</strong> ${I.maisQuadrado}.</span></li>
        <li><span>Toque em <strong>Adicionar</strong>. Pronto!</span></li>
      </ol>` : `
      <ol class="passos">
        <li><span>Abra este site no <strong>Chrome</strong>.</span></li>
        <li><span>Toque nos três pontinhos ${I.menuPontos} no canto de cima.</span></li>
        <li><span>Toque em <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>.</span></li>
        <li><span>Confirme em <strong>Instalar</strong>. Pronto!</span></li>
      </ol>`}
    </div>
    <h2 class="secao">${iphone ? 'No Android (Chrome)' : 'No iPhone (Safari)'}</h2>
    <p style="margin:0">${iphone ? 'Chrome › três pontinhos › Instalar app.' : 'Safari › Compartilhar › Adicionar à Tela de Início.'}</p>
    <p style="color:var(--texto-suave);font-size:14px;margin-top:18px">O app também funciona normalmente pelo navegador, sem instalar.</p>`;
  const alvo = $('#instalar-acao');
  if (instalado()) {
    alvo.innerHTML = `<div class="aviso">${I.check}<span>O aplicativo já está instalado neste aparelho.</span></div>`;
    return;
  }
  alvo.innerHTML = `<button class="botao botao-rosa" type="button" id="btn-instalar">${I.baixar} INSTALAR APLICATIVO</button>`;
  $('#btn-instalar').addEventListener('click', async () => {
    if (pedidoInstalacao) {
      pedidoInstalacao.prompt();
      const r = await pedidoInstalacao.userChoice.catch(() => null);
      pedidoInstalacao = null;
      if (r?.outcome === 'accepted') alvo.innerHTML = `<div class="aviso">${I.check}<span>Instalando! O ícone aparece na sua tela inicial.</span></div>`;
    } else {
      $('.cartao').scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast(iphone ? 'Siga os passos abaixo para instalar no iPhone.' : 'Siga os passos abaixo para instalar.');
    }
  });
}

// ───── Páginas legais ─────
async function paginaLegal(tipo) {
  const html = await fetch(`/legal/${tipo}.html`).then((r) => (r.ok ? r.text() : Promise.reject())).catch(() => null);
  app.innerHTML = html ? `<div class="legal" style="margin-top:20px">${html}</div>` : '<div class="vazio" style="margin-top:20px">Não foi possível carregar. Tente de novo.</div>';
}

// ───────────── Navegação ─────────────
const MENU = [
  ['/', 'Início', I.inicio], ['/manual', 'Manual', I.livro], ['/suporte', 'Suporte', I.suporte],
  ['/beneficios', 'Clube VIP', I.coroa], ['/instalar', 'Instalar', I.baixar],
];

const ROTAS = [
  [/^\/$/, paginaInicio, 'Jessica Hair Club'],
  [/^\/manual\/?$/, paginaManual, 'Manual de cuidados'],
  [/^\/manual\/([\w-]+)\/?$/, paginaCategoria],
  [/^\/manual\/([\w-]+)\/([\w-]+)\/?$/, paginaArtigo],
  [/^\/suporte\/?$/, paginaSuporte, 'Suporte'],
  [/^\/suporte\/acompanhar\/?$/, paginaAcompanhar, 'Acompanhar chamado'],
  [/^\/beneficios\/?$/, paginaBeneficios, 'Benefícios VIP'],
  [/^\/vip\/?$/, paginaVip, 'Jessica Hair VIP'],
  [/^\/instalar\/?$/, paginaInstalar, 'Instalar aplicativo'],
  [/^\/privacidade\/?$/, () => paginaLegal('privacidade'), 'Política de privacidade'],
  [/^\/termos\/?$/, () => paginaLegal('termos'), 'Termos de uso'],
];

function desenharMenu(path) {
  $('#menu').innerHTML = MENU.map(([href, nome, icone]) => {
    const ativo = href === '/' ? path === '/' : path.startsWith(href) || (href === '/beneficios' && path.startsWith('/vip'));
    return `<a href="${href}" ${ativo ? 'aria-current="page"' : ''}>${icone}<span>${nome}</span></a>`;
  }).join('');
}

async function rotear() {
  const path = location.pathname.replace(/\/+$/, '') || '/';
  desenharMenu(path);
  const voltar = $('#voltar');
  voltar.hidden = path === '/';
  document.querySelectorAll('.gaveta-fundo').forEach((g) => g.remove());
  for (const [re, fn, titulo] of ROTAS) {
    const m = re.exec(path);
    if (!m) continue;
    document.title = titulo ? (titulo === 'Jessica Hair Club' ? titulo : `${titulo} · Jessica Hair Club`) : 'Jessica Hair Club';
    app.innerHTML = '<div class="carregando" aria-label="Carregando"></div>';
    try { await fn(...m.slice(1).map(decodeURIComponent)); }
    catch (err) {
      app.innerHTML = `<div class="vazio" style="margin-top:24px">${I.info}<p><strong>${err.status === 404 ? 'Página não encontrada' : 'Não foi possível carregar'}</strong><br>${h(err.status === 404 ? 'Este conteúdo não está disponível.' : err.message)}</p><div class="grupo-botoes"><a class="botao botao-claro" href="/">Voltar ao início</a></div></div>`;
    }
    return;
  }
  app.innerHTML = `<div class="vazio" style="margin-top:24px">${I.info}<p><strong>Página não encontrada</strong></p><div class="grupo-botoes"><a class="botao botao-claro" href="/">Voltar ao início</a></div></div>`;
}

function ir(url) {
  history.pushState(null, '', url);
  window.scrollTo(0, 0);
  rotear().then(() => app.focus({ preventScroll: true }));
}

document.addEventListener('click', (e) => {
  const benef = e.target.closest('[data-beneficio]');
  if (benef) { abrirBeneficio(benef.dataset.beneficio); return; }
  const a = e.target.closest('a[href]');
  if (!a || a.target || a.hasAttribute('download') || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || url.pathname.startsWith('/midia/') || url.pathname.startsWith('/admin')) return;
  e.preventDefault();
  if (url.pathname + url.search !== location.pathname + location.search) ir(url.pathname + url.search);
});
window.addEventListener('popstate', rotear);
$('#voltar').innerHTML = I.voltar;
$('#voltar').addEventListener('click', () => (history.length > 1 ? history.back() : ir('/')));

const atualizarConexao = () => { $('#offline').hidden = navigator.onLine; };
window.addEventListener('online', atualizarConexao);
window.addEventListener('offline', atualizarConexao);
atualizarConexao();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

rotear();
