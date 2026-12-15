/* Jessica Hair Club — aplicativo das clientes (sem dependências externas). */
'use strict';

// ───────────── Ícones (traço) ─────────────
const svg = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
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
  caminhao: svg('<path d="M2 6h11v10H2zM13 9h4l4 4v3h-8z"/><circle cx="6" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>'),
  caixa: svg('<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/>'),
  sacola: svg('<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
  pergunta: svg('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14M12 17v.5"/>'),
  carteira: svg('<path d="M4 7h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11v3"/><path d="M16 13.5h2"/>'),
  pessoa: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>'),
  menuHamburguer: svg('<path d="M4 7h16M4 12h16M4 17h16"/>', 'stroke-width="2.4"'),
  sino: svg('<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>'),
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
  // Teto de espera em qualquer aparelho: AbortController + setTimeout funciona
  // também em iPhone/iOS antigo, onde AbortSignal.timeout não existe — sem isso
  // a tela ficava em "Buscando seu pedido…" para sempre se o servidor não respondesse.
  const controle = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const limiteMs = opts.timeoutMs || (opts.form ? 60000 : 15000);
  const relogio = controle ? setTimeout(() => controle.abort(), limiteMs) : null;
  let res; let data;
  try {
    res = await fetch(path, controle ? { ...init, signal: controle.signal } : init);
    data = await res.json().catch(() => ({}));
  } catch (err) {
    // Demorou demais não é falta de internet: avisa como indisponível (status 504),
    // pra tela de rastreio mostrar o aviso certo em vez de culpar a conexão dela.
    if (err && (err.name === 'TimeoutError' || err.name === 'AbortError')) { const e = new Error('A busca demorou demais. Tente de novo em alguns minutos.'); e.status = 504; throw e; }
    throw new Error('Sem conexão com a internet. Confira e tente de novo.');
  } finally {
    if (relogio) clearTimeout(relogio);
  }
  if (!res.ok) {
    const e = new Error(data.erro || 'Não foi possível concluir. Tente de novo.'); e.status = res.status;
    // Sessão expirou: volta para a tela de entrar.
    if (res.status === 401 && USUARIO && !path.startsWith('/api/auth/') && !path.startsWith('/api/clientes/')) { USUARIO = null; setTimeout(() => ir('/entrar'), 0); }
    throw e;
  }
  return data;
}

function toast(msg) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  try { navigator.vibrate?.(12); } catch {}
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}

async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); toast('Copiado!'); }
  catch { prompt('Copie o texto:', texto); }
}

let CONFIG = null;
const fidBreve = (c) => (c.fidelidadeAtiva === false ? '<em class="pm-breve">Em breve</em>' : '');
const config = async () => (CONFIG ||= await api('/api/config').catch(() => ({ vipPriceCents: 1490, supportResponseHours: 24, referralCommissionCents: 1000, loyaltyDiscountPercent: 50, loyaltyStampsRequired: 9, raffleGoal: 50, subscriptionsOpen: false })));

// ───────────── Benefícios do clube ─────────────
const BENEFICIOS = (c) => [
  {
    id: 'indicacao', icone: I.pessoas, titulo: 'Indicação premiada', curto: `Ganhe ${brl(c.referralCommissionCents)} por compra indicada`,
    texto: `Você recebe um link só seu para indicar amigas. Por cada cabelo que uma amiga indicada comprar, você ganha ${brl(c.referralCommissionCents)}.`,
    itens: ['Compartilhe seu link pelo WhatsApp com um toque.', 'O valor é liberado depois que a compra é confirmada e passa o prazo de devolução.', 'Use como crédito nas suas compras ou resgate via Pix.', 'Acompanhe tudo na sua carteira digital.'],
  },
  {
    id: 'sorteio', icone: I.presente, titulo: 'Sorteio mensal', curto: 'Concorra a um cabelo exclusivo',
    texto: 'Assinantes VIP participam das campanhas mensais de sorteio de cabelos.',
    itens: ['Cada campanha terá regulamento, prêmio e data divulgados aqui no app.'],
  },
  {
    id: 'ofertas', icone: I.etiqueta, titulo: 'Ofertas VIP', curto: 'Condições especiais para você',
    texto: 'Preços especiais e promoções exclusivas em produtos selecionados da Jessica Hair.',
    itens: ['Veja quanto você economiza em cada produto.', 'Ofertas novas avisadas no app.', 'Os preços VIP valem só para assinantes ativas.'],
  },
  {
    id: 'fidelidade', icone: I.selo, titulo: 'Cartão fidelidade', curto: `${c.loyaltyDiscountPercent}% OFF no próximo kit após ${c.loyaltyStampsRequired} compras`,
    texto: `Cada kit elegível comprado vale um selo no seu cartão digital. Completou ${c.loyaltyStampsRequired} selos? Você ganha ${c.loyaltyDiscountPercent}% de desconto no próximo kit.`,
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
        <a class="botao botao-ouro" href="https://pay.kiwify.com.br/fg5tGb3" target="_blank" rel="noopener" data-fechar>Quero ser VIP ${I.seta}</a>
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
const AREA_GRATUITA = [
  ['/manual', 'Manual de cuidados', 'livro'],
  ['/suporte', 'Suporte ao cliente', 'suporte'],
  ['/rastreio', 'Rastrear pedido', 'caixa'],
  ['/catalogo', 'Catálogo de produtos', 'sacola'],
  ['/perguntas', 'Perguntas frequentes', 'pergunta'],
  ['/instalar', 'Instalar aplicativo', 'baixar'],
];

const saudacao = () => { const hr = new Date().getHours(); return hr >= 5 && hr < 12 ? 'Bom dia' : hr >= 12 && hr < 18 ? 'Boa tarde' : 'Boa noite'; };
const primeiroNome = (n) => { const p = String(n).trim().split(/\s+/)[0] || ''; return p.charAt(0).toUpperCase() + p.slice(1).toLowerCase(); };

const coracao = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const mesAno = (d) => { const x = new Date(d); return `${MESES[x.getMonth()]}/${x.getFullYear()}`; };

// Cartão VIP digital: só para quem é VIP de verdade (dados da própria assinatura).
function cartaoVip(meu) {
  return `
    <section class="cartao-vip" aria-label="Seu cartão VIP">
      <div class="cv-topo"><span class="cv-marca">${I.coroa} Jessica Hair <b>CLUB</b></span><span class="cv-selo">VIP</span></div>
      <p class="cv-nome">${h(USUARIO?.name || '')}</p>
      <div class="cv-rodape">
        ${meu.vipDesde ? `<span><small>Membro desde</small>${h(mesAno(meu.vipDesde))}</span>` : ''}
        ${meu.vipAte ? `<span><small>Válido até</small>${h(new Date(meu.vipAte).toLocaleDateString('pt-BR'))}</span>` : ''}
      </div>
    </section>`;
}

const icoPorcento = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5l2.2 1.6 2.7-.2.9 2.6 2.3 1.4-.6 2.6 1 2.5-2 1.8-.3 2.7-2.7.5-1.6 2.2-2.6-.9-2.5 1-1.8-2-2.7-.3-.5-2.7L4.1 15.8l.9-2.6-1-2.5 2-1.8.3-2.7 2.7-.5z"/><path d="M9 15l6-6"/><circle cx="9.5" cy="9.5" r="1"/><circle cx="14.5" cy="14.5" r="1"/></svg>';
const icoSelo = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5l2.2 1.6 2.7-.2.9 2.6 2.3 1.4-.6 2.6 1 2.5-2 1.8-.3 2.7-2.7.5-1.6 2.2-2.6-.9-2.5 1-1.8-2-2.7-.3-.5-2.7L4.1 15.8l.9-2.6-1-2.5 2-1.8.3-2.7 2.7-.5z"/><path d="M8.5 12.2l2.4 2.3 4.6-4.8"/></svg>';
const icoGrade = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg>';
const icoEstrela = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/></svg>';
const icoCartao = '<svg viewBox="0 0 48 36" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="6" width="38" height="24" rx="4" transform="rotate(-12 23 18)"/><path d="M23 24s-6-3.6-6-7.6a3.2 3.2 0 0 1 6-1.7 3.2 3.2 0 0 1 6 1.7C29 20.4 23 24 23 24z" fill="currentColor" stroke="none"/><path d="M9 20l4-1M33 15l4-1"/></svg>';

// Página inicial: modelo enviado pela Jessica em 12/12/2026 ("quero desse jeito a página após o login").
const icoCelular = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M12 18.5v.1"/></svg>';
const VANTAGENS_VIP = (pct) => [
  [icoPorcento, 'Meu cupom VIP', 'R$ 10 OFF em cada pedido elegível.', '/beneficios/descontos'],
  [I.selo, 'Cartão fidelidade', `Acumule selos nas suas compras e ganhe ${pct}% de desconto ao completar seu cartão.`, '/beneficios/fidelidade'],
  [I.presente, 'Sorteios mensais', 'Tenha a chance de ganhar cabelos incríveis nas campanhas do Clube VIP.', '/beneficios/sorteios'],
  [I.pessoas, 'Seja influencer Jessica Hair', 'Indique nossos cabelos e ganhe comissões pelas vendas confirmadas através das suas indicações.', '/beneficios/influencer'],
  [I.carteira, 'Carteira digital', 'Acompanhe suas comissões e solicite seu resgate via Pix.', '/indicar'],
  [I.coroa, 'Ofertas VIP', 'Aproveite preços e promoções exclusivas do clube.', '/beneficios/descontos'],
];
// Gratuito: só suporte, manual e rastreio (pedido da Jessica em 12/12/2026).
const GRATUITOS = [
  [I.suporte, 'Suporte ao cliente', 'Precisa de ajuda? Fale com nossa equipe.', '/suporte'],
  [I.livro, 'Manual de cuidados', 'Aprenda a cuidar do seu cabelo e prolongar sua durabilidade.', '/manual'],
  [I.caminhao, 'Rastreamento de pedidos', 'Acompanhe sua entrega até ela chegar à sua casa.', '/rastreio'],
];

async function paginaInicio() {
  const [c, meu] = await Promise.all([
    config(),
    api('/api/clube/meu').catch(() => ({ vip: false })),
  ]);
  const ver=new URLSearchParams(location.search).get('ver'); const vip = ver==='vip'?true:ver==='cliente'||ver==='visitante'?false:!!meu.vip;
  const [ind, ban, ped] = await Promise.all([
    vip ? api('/api/indicacao').catch(() => ({saldoCentavos:0,pendenteCentavos:0})) : null,
    api('/api/banners').catch(() => ({ banners: [] })),
    api('/api/pedidos').catch(() => ({ pedidos: [] })),
  ]);
  const ultima = (ped.pedidos || [])[0];
  const carrossel = carrosselHtml(ban.banners || []);
  const preco = h(brl(c.vipPriceCents || 1490));
  const primeiroNome = h((USUARIO?.name || '').trim().split(/\s+/)[0] || 'linda');
  const n = meu.selosNecessarios || c.loyaltyStampsRequired || 10;
  const pct = c.loyaltyDiscountPercent || 50;
  const selos = vip ? Math.min(meu.selos || 0, n) : 0;
  const rapido = `
    <section class="pm-bloco">
      <h2 class="pm-h2">Acesso rápido</h2>
      
      <nav class="pm-rapido" aria-label="Acesso rápido">
        <a href="/rastreio"><span class="pm-ic">${I.caminhao}</span><strong>Rastrear pedido</strong></a>
        <a href="/manual"><span class="pm-ic">${I.livro}</span><strong>Manual de cuidados</strong></a>
        <a href="/suporte"><span class="pm-ic">${I.suporte}</span><strong>Suporte</strong></a>
      </nav>
    </section>`;
  const instalar = instalado() ? '' : ``;
  const item = (ic, t, d, href, extra = '') => `<a class="pm-item" href="${href}"><span class="pm-ic pm-ic-ouro">${ic}</span><span class="pm-txt"><strong>${t}</strong><small>${d}</small></span>${extra}<span class="pm-seta">${I.seta}</span></a>`;

  const corpo = vip ? `
    <p class="vip-selo">${coroaCheia} Membro VIP</p>
    <section class="vip-card">
      <h2>Carteira digital</h2>
      <div class="vip-saldos">
        <a href="/indicar"><small>Saldo disponível</small><b class="vip-saldo">${h(brl(ind?.saldoCentavos || 0))}</b></a>
        <a href="/indicar"><small>Comissões pendentes</small><b class="vip-pendente">${h(brl(ind?.pendenteCentavos || 0))}</b></a>
      </div>
    </section>
    <section class="vip-card vip-fid">
      <div class="pm-fid-topo"><span>Cartão fidelidade</span><b>${selos} de ${n} coroinhas</b></div>
      <div class="pm-coroas" aria-label="${selos} de ${n} coroinhas">${Array.from({ length: n }, (_, i) => `<span class="${i < selos ? 'cheio' : ''}">${coroaCheia}</span>`).join('')}</div>
      <div class="vip-progresso"><i style="width:${Math.round(selos/n*100)}%"></i></div>
      <p>${selos >= n ? 'Cartão completo! ' + pct + '% de desconto liberado.' : 'Faltam ' + (n - selos) + ' coroinhas pra ganhar ' + pct + '% de desconto.'}</p>
    </section>
    <section class="pm-bloco"><a class="pm-item" href="/vip"><span class="pm-ic pm-ic-ouro">${I.coroa}</span><span class="pm-txt"><strong>Meus benefícios VIP</strong><small>Todos os seus benefícios em um só lugar.</small></span><span class="pm-seta">${I.seta}</span></a></section>
    <section class="pm-bloco">
      <h2 class="pm-h2">Acesso rápido</h2>
      <nav class="pm-rapido vip-rapido" aria-label="Acesso rápido">
        <a href="/rastreio"><span class="pm-ic">${I.caminhao}</span><strong>Rastrear pedido</strong></a>
        <a href="/manual"><span class="pm-ic">${I.livro}</span><strong>Manual de cuidados</strong></a>
        <a href="/beneficios/influencer"><span class="pm-ic pm-ic-ouro">${I.pessoas}</span><strong>Seja Influencer</strong></a>
        <a href="/beneficios/sorteios"><span class="pm-ic pm-ic-ouro">${I.presente}</span><strong>Sorteio mensal</strong></a>
      </nav>
    </section>` : `
    <section class="pm-bloco"><h2 class="pm-h2">SERVIÇOS GRATUITOS</h2><p class="pm-sub">Disponíveis para todas as nossas clientes.</p>
      <nav class="pm-rapido vip-rapido">
        <a href="/rastreio"><span class="pm-ic">${I.caminhao}</span><strong>Rastrear pedido</strong></a>
        <a href="/manual"><span class="pm-ic">${I.livro}</span><strong>Manual de cuidados</strong></a>
        <a href="/suporte"><span class="pm-ic">${I.suporte}</span><strong>Atendimento</strong></a>
        <a href="/catalogo"><span class="pm-ic">${I.sacola}</span><strong>Comprar cabelos</strong></a>
      </nav></section>
    <section class="pm-bloco">
      <p class="vip-selo">${coroaCheia}</p><h2 class="pm-h2">QUER SER VIP?</h2><p class="pm-sub">Faça parte do nosso clube e aproveite várias vantagens exclusivas!</p>
      <div class="pm-lista">
        ${item(icoPorcento,'Desconto em cada pedido','Economize em suas compras, sem limite mensal.','/cupons')}
        ${item(I.pessoas,'Indique e ganhe dinheiro','Compartilhe seu link e ganhe dinheiro com as compras das suas amigas.','/indicar')}
        ${item(I.selo,'Seu último cabelo pela metade do preço','Complete seu cartão fidelidade e ganhe 50% de desconto.','/beneficios/fidelidade')}
        ${item(I.presente,'Sorteios todos os meses','Concorra a um lindo cabelo Jessica Hair.','/beneficios/sorteios')}
        ${item(I.carteira,'Dinheiro direto no seu Pix','Saque o dinheiro das suas indicações, sem valor mínimo.','/indicar')}
        ${item(I.coroa,'Ofertas exclusivas','Aproveite promoções especiais só para quem é VIP.','/catalogo')}
      </div>
      <section class="assinatura-vip"><p>Tudo isso por apenas</p><p class="assinatura-preco">R$ 14,90<small>/mês</small></p>
      <a class="assinatura-btn" href="https://pay.kiwify.com.br/fg5tGb3" target="_blank" rel="noopener">QUERO SER VIP</a>
      <p><a href="#" id="ver-video">Assista ao vídeo e saiba mais</a></p></section>
    </section>`;

  app.innerHTML = `
    <header class="rx-topo pm-topo">
      <a class="rx-ic" href="/conta" aria-label="Meu perfil">${I.pessoa}</a>
      <a class="logo" href="/" aria-label="Jessica Hair Club, início"><span class="nome">Jessica Hair</span><span class="club">CLUB</span></a>
      <a class="rx-ic" href="/notificacoes" aria-label="Notificações">${I.sino}</a>
    </header>
    <section class="pm-ola">
      <h1>${ver==='visitante'?'Bem-vinda à Jessica Hair!':`Olá, ${primeiroNome}!`}</h1>${ver?`<nav class="ver-estados"><a href="/?ver=visitante">Visitante</a><a href="/?ver=cliente">Cliente</a><a href="/?ver=vip">VIP</a></nav>`:''}
      
    </section>
    ${corpo}
    ${instalar}
    ${cartaoNotificacoes()}
    <footer class="h-rodape"><p>Jessica Hair Club © ${new Date().getFullYear()}</p>${rodape()}</footer>`;
  iniciarCarrossel($('.cr'));
  if (!vip && !sessionStorage.getItem('jh-video-vip')) {
    const fundo = document.createElement('div');
    fundo.className = 'video-flutuante-fundo';
    fundo.innerHTML = `<div class="video-flutuante" role="dialog" aria-label="Vídeo do Clube VIP">
      <button type="button" class="video-flutuante-x" aria-label="Fechar">×</button>
      <video src="${h(c.videoVipUrl || '/videos/boas-vindas.mp4')}" controls autoplay muted playsinline></video>
      <a class="video-flutuante-btn" href="${h(c.checkoutUrl || 'https://pay.kiwify.com.br/fg5tGb3')}" target="_blank" rel="noopener">Clique aqui e seja VIP</a>
    </div>`;
    document.body.appendChild(fundo);
    const fechar = () => { sessionStorage.setItem('jh-video-vip', '1'); fundo.remove(); };
    const vid = fundo.querySelector('video');
    vid.play().catch(() => {});
    vid.addEventListener('click', () => { vid.muted = false; });
    fundo.querySelector('.video-flutuante-x').addEventListener('click', fechar);
    fundo.addEventListener('click', (e) => { if (e.target === fundo) fechar(); });
  }
}

// ───── Carrossel de banners (imagens e links vêm do painel, em "Banners") ─────
function carrosselHtml(banners) {
  if (!banners.length) return '';
  const externo = (l) => /^https:/.test(l);
  return `
    <section class="cr" aria-roledescription="carrossel" aria-label="Destaques">
      <div class="cr-trilho">
        ${banners.map((b, i) => `<a class="cr-slide" href="${h(b.link)}" ${externo(b.link) ? 'target="_blank" rel="noopener"' : ''} aria-label="${h(b.titulo)} (${i + 1} de ${banners.length})"><img src="${h(b.imagem)}" alt="${h(b.titulo)}" width="1200" height="600" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async"></a>`).join('')}
      </div>
      ${banners.length > 1 ? `<div class="cr-pontos" aria-hidden="true">${banners.map((_, i) => `<span class="${i ? '' : 'ativo'}"></span>`).join('')}</div>` : ''}
    </section>`;
}

function iniciarCarrossel(cr) {
  if (!cr) return;
  const trilho = $('.cr-trilho', cr);
  const pontos = [...cr.querySelectorAll('.cr-pontos span')];
  const total = trilho.children.length;
  if (total < 2) return;
  let atual = 0, pausadoAte = 0;
  const marcar = () => { pontos.forEach((p, i) => p.classList.toggle('ativo', i === atual)); };
  trilho.addEventListener('scroll', () => {
    const i = Math.round(trilho.scrollLeft / trilho.clientWidth);
    if (i !== atual) { atual = i; marcar(); }
  }, { passive: true });
  const pausar = () => { pausadoAte = Date.now() + 8000; };
  ['pointerdown', 'touchstart', 'wheel', 'focusin'].forEach((ev) => trilho.addEventListener(ev, pausar, { passive: true }));
  const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timer = setInterval(() => {
    if (!cr.isConnected) { clearInterval(timer); return; }
    if (document.hidden || Date.now() < pausadoAte) return;
    atual = (atual + 1) % total;
    trilho.scrollTo({ left: atual * trilho.clientWidth, behavior: reduzir ? 'auto' : 'smooth' });
    marcar();
  }, 5000);
}

// ───── Sorteios: apresentação enquanto não estão ativos ─────
// ───── Páginas individuais dos benefícios (textos e banner vêm do painel, em "Benefícios") ─────
const ICONE_BENEFICIO = () => ({ descontos: icoPorcento, influencer: I.pessoas, carteira: I.carteira, fidelidade: I.selo, cupons: I.etiqueta, sorteios: I.presente, assinatura: I.coroa });
const paginaSorteios = () => paginaBeneficio('sorteios');

async function paginaBeneficio(slug) {
  const r = await api(`/api/beneficios/${encodeURIComponent(slug)}`).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
  if (!r) { app.innerHTML = `<div class="vazio">${I.info}<p><strong>Benefício não encontrado</strong></p><div class="grupo-botoes"><a class="botao botao-claro" href="/vip">Todos os benefícios</a></div></div>`; return; }
  const { beneficio: b, vip } = r;
  document.title = `${b.nome} · Jessica Hair Club`;
  const emBreve = b.status === 'em_breve';
  let extra = '';
  if (slug === 'carteira') {
    const w = await api('/api/indicacao').catch(() => null);
    if (w) {
      const TIPO = { comissao: 'Comissão de indicação', resgate_pix: 'Resgate via Pix', uso_credito: 'Uso de crédito', ajuste: 'Ajuste', estorno: 'Estorno' };
      const ST = { pendente: 'pendente', disponivel: 'disponível', cancelado: 'cancelado' };
      extra = `
      <section class="bf-bloco">
        <h2>Como funciona?</h2>
        <div class="bf-saldos">
          <div><small>Saldo pendente</small><b>${h(brl(w.pendenteCentavos || 0))}</b></div>
          <div><small>Saldo disponível</small><b>${h(brl(w.saldoCentavos || 0))}</b></div>
          <div><small>Valores resgatados</small><b>${h(brl(w.resgatadoCentavos || 0))}</b></div>
        </div>
        <h3 class="bf-h3">Histórico de movimentações</h3>
        ${(w.movimentos || []).length ? `<ul class="bf-mov">${w.movimentos.map((m) => `<li><span><strong>${h(TIPO[m.tipo] || m.tipo)}</strong><small>${h(new Date(m.em).toLocaleDateString('pt-BR'))} · ${h(ST[m.status] || m.status)}</small></span><b class="${m.valorCentavos < 0 ? 'neg' : ''}">${h(brl(m.valorCentavos))}</b></li>`).join('')}</ul>`
          : '<p class="bf-vazio">Nenhuma movimentação ainda.</p>'}
      </section>`;
    }
  }
  if (slug === 'fidelidade') {
    const [c, meu] = await Promise.all([config(), api('/api/clube/meu').catch(() => ({ selos: 0, selosNecessarios: 10 }))]);
    const n = meu.selosNecessarios || c.loyaltyStampsRequired || 10;
    const pts = Math.min(meu.selos || 0, n);
    extra = `
      <section class="fid-card">
        <p class="fid-coroa">${coroaCheia}</p>
        <h2>Cartão fidelidade VIP</h2>
        <p class="fid-off">50% OFF</p>
        <div class="fid-coroas">${Array.from({ length: n }, (_, i) => `<span class="${i < pts ? 'cheio' : ''}"><i>${coroaCheia}</i><small>${i+1}</small></span>`).join('')}</div>
        <div class="vip-progresso"><i style="width:${Math.round(pts/n*100)}%"></i></div>
        <p><b>${pts} de ${n} coroinhas</b></p>
        <p>${pts>=n?'Parabéns, você conseguiu! Você completou seu cartão fidelidade. Sua recompensa está disponível! 50% DE DESCONTO':`Faltam apenas ${n-pts} coroinhas para conquistar sua recompensa!`}</p>
        <div class="grupo-botoes">
          <a class="botao botao-rosa" href="/catalogo">Comprar e acumular coroinhas</a>
          ${pts>=n?'<a class="botao botao-ouro" href="/cupons">Resgatar minha recompensa</a>':'<button class="botao botao-claro" disabled>Resgatar minha recompensa</button>'}
        </div>
        <details class="faq-item"><summary>Como funciona?</summary><div class="faq-resposta">Cada pedido elegível gera uma coroinha, independentemente da quantidade de kits adquiridos. Ao completar 10 coroinhas, você conquista 50% de desconto, conforme as condições do Clube.</div></details>
      </section>`;
  }
  if (slug === 'sorteios') {
    extra = `<section class="fid-card"><p class="fid-coroa">${I.presente}</p><h2>Sorteios VIP</h2><p>Todo mês, uma nova chance de ganhar um cabelo Jessica Hair.</p><p><b>${vip?'Você está participando quando o sorteio estiver ativo!':'Sorteios exclusivos para membros VIP'}</b></p><p>${vip?'Sua participação segue o regulamento publicado.':'Faça parte do Clube VIP e tenha acesso aos nossos sorteios mensais, conforme o regulamento.'}</p>${vip?'':'<a class="botao botao-ouro" href="/vip">Conhecer o Clube VIP</a>'}</section>
    <section class="fid-card"><h2>Nossas futuras ganhadoras</h2><p>Os resultados dos sorteios realizados aparecerão aqui.</p></section>`;
  }
  const lista = b.comoFunciona.length > 1
    ? `<ol class="bf-passos">${b.comoFunciona.map((l) => `<li>${h(l)}</li>`).join('')}</ol>`
    : b.comoFunciona.map((l) => `<p>${h(l)}</p>`).join('');
  let botao = '';
  if (!vip) botao = `<a class="botao botao-ouro" href="https://pay.kiwify.com.br/fg5tGb3" target="_blank" rel="noopener">Quero ser VIP</a>`;
  else if (!emBreve && b.botao) botao = `<a class="botao botao-rosa" href="${h(b.botao.link)}" ${/^https:/.test(b.botao.link) ? 'target="_blank" rel="noopener"' : ''}>${h(b.botao.texto)}</a>`;
  app.innerHTML = `
    <a class="bf-voltar" href="/vip">${I.voltar}<span>Todos os benefícios</span></a>
    ${b.banner ? `<img class="bf-banner" src="${h(b.banner.imagem)}" alt="${h(b.banner.titulo || b.nome)}" width="1200" height="600" decoding="async">`
      : `<div class="bf-topo">${ICONE_BENEFICIO()[slug] || I.coroa}</div>`}
    <p class="bf-nome">${h(b.nome)}${emBreve ? '<em class="bf-breve">Em breve</em>' : ''}</p>
    <h1 class="bf-titulo">${h(b.titulo)}</h1>
    ${b.descricao.map((p) => `<p class="bf-desc">${h(p)}</p>`).join('')}
    ${extra}
    ${b.comoFunciona.length ? `<section class="bf-bloco">${extra ? '' : '<h2>Como funciona?</h2>'}${lista}</section>` : ''}
    ${b.regulamento.length ? `<details class="bf-regulamento"><summary>Regulamento ${I.seta}</summary><ul>${b.regulamento.map((l) => `<li>${h(l)}</li>`).join('')}</ul></details>` : ''}
    ${botao ? `<div class="grupo-botoes">${botao}</div>` : ''}`;
}


async function paginaNotificacoes(){
  const r=await api('/api/notificacoes').catch(()=>({notificacoes:[],naoLidas:0}));
  const filtros=[['todas','Todas'],['pedidos','Pedidos'],['vip','Clube VIP'],['ofertas','Ofertas']];
  const icone={pedidos:I.caminhao,vip:I.coroa,ofertas:I.etiqueta};
  const grupo=(d)=>{const hoje=new Date();const dia=new Date(d);const z=(x)=>new Date(x.getFullYear(),x.getMonth(),x.getDate());const dif=(z(hoje)-z(dia))/86400000;return dif===0?'Hoje':dif===1?'Ontem':'Anteriores';};
  const render=(f)=>{
    const lista=r.notificacoes.filter(n=>f==='todas'||n.categoria===f);
    if(!lista.length) return `<div class="notif-vazio"><span>${I.sino}</span><strong>Tudo em dia por aqui!</strong><p>Quando houver novidades, você poderá acompanhá-las nesta área.</p></div>`;
    let atual='';return lista.map(n=>{const g=grupo(n.created_at);const cab=g!==atual?`<h2 class="notif-grupo">${atual=g}</h2>`:'';return cab+`<a class="notif-card ${n.lida_em?'':'nao-lida'}" href="${h(n.url)}" data-id="${n.id}"><span class="notif-ic ${n.categoria==='vip'?'ouro':''}">${icone[n.categoria]||I.sino}</span><span class="notif-txt"><strong>${h(n.titulo)}</strong><small>${h(n.texto)}</small><time>${new Date(n.created_at).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</time></span>${n.lida_em?'':'<i class="notif-ponto"></i>'}</a>`;}).join('');
  };
  app.innerHTML=`<section class="ps-pagina"><h1>Notificações</h1><p>Fique por dentro de tudo.</p>
   <div class="notif-filtros">${filtros.map(([v,t],i)=>`<button data-f="${v}" class="${i===0?'ativo':''}">${t}</button>`).join('')}</div>
   <button class="notif-ler" id="ler-todas">Marcar todas como lidas</button>
   <div id="notif-lista">${render('todas')}</div></section>`;
  app.querySelectorAll('.notif-filtros button').forEach(b=>b.onclick=()=>{app.querySelectorAll('.notif-filtros button').forEach(x=>x.classList.remove('ativo'));b.classList.add('ativo');$('#notif-lista').innerHTML=render(b.dataset.f);ligar();});
  const ligar=()=>app.querySelectorAll('.notif-card').forEach(a=>a.onclick=()=>api(`/api/notificacoes/${a.dataset.id}/ler`,{method:'POST',body:{}}).catch(()=>{}));
  ligar();
  $('#ler-todas').onclick=async()=>{await api('/api/notificacoes/ler-todas',{method:'POST',body:{}}).catch(()=>{});r.notificacoes.forEach(n=>n.lida_em=new Date().toISOString());$('#notif-lista').innerHTML=render('todas');};
}

async function paginaPedidos() {
  const r = await api('/api/pedidos');
  const ST = { pago: 'Pago', pendente: 'Aguardando pagamento', cancelado: 'Cancelado' };
  app.innerHTML = `
    <h1 class="pagina-titulo">Meus pedidos</h1>
    <p class="pagina-sub">Pedidos feitos na loja com o seu WhatsApp (${h(fone(USUARIO?.whatsapp || ''))}).</p>
    ${r.pedidos.length ? `<ul class="lista-amigas">${r.pedidos.map((o) => `
      <li><strong>Pedido #${h(o.numero)} · ${h(brl(o.totalCentavos))}</strong><span>${h(ST[o.status] || o.status)} · ${h(new Date(o.data).toLocaleDateString('pt-BR'))}</span></li>`).join('')}</ul>
      <div class="grupo-botoes"><a class="botao botao-claro" href="/rastreio">Rastrear um pedido</a></div>`
    : `<div class="vazio">${I.caixa}<p style="margin:0"><strong>Nenhum pedido encontrado ainda.</strong><br>${r.lojaConectada ? 'Os pedidos aparecem aqui quando você compra na loja usando este mesmo WhatsApp.' : 'Em breve seus pedidos da loja aparecem aqui.'}</p><div class="grupo-botoes"><a class="botao botao-rosa" href="/catalogo">Escolher meu cabelo</a></div></div>`}`;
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
    ${(await souVip()) ? '' : `<div class="grupo-botoes"><a class="botao botao-ouro" href="https://pay.kiwify.com.br/fg5tGb3" target="_blank" rel="noopener">Quero ser VIP ${I.seta}</a></div>`}`;
}

// Situação VIP da cliente (guardada por 1 minuto para não perguntar ao servidor a cada tela).
let VIP_CACHE = null;
async function souVip() {
  if (!USUARIO) return false;
  if (VIP_CACHE && VIP_CACHE.id === USUARIO.id && Date.now() - VIP_CACHE.em < 60_000) return VIP_CACHE.vip;
  const r = await api('/api/clube/meu').catch(() => ({ vip: false }));
  VIP_CACHE = { vip: !!r.vip, em: Date.now(), id: USUARIO.id };
  return VIP_CACHE.vip;
}

// Chamada para assinar, mostrada só para quem ainda não é VIP.
function chamadaVip(c, titulo, texto) {
  return `
    <a class="chamada-vip" href="https://pay.kiwify.com.br/fg5tGb3" target="_blank" rel="noopener">
      <span class="cv-ic">${I.coroa}</span>
      <span class="cv-txt"><strong>${h(titulo)}</strong><small>${h(texto)}</small></span>
      <span class="cv-btn">Ser VIP ${I.seta}</span>
    </a>`;
}
function blocoConversao(c) {
  const preco = c.vipPriceCents || 1490;
  return `<section class="assinatura-vip">
    <span class="assinatura-coroa">${I.coroa}</span>
    <h2>Faça parte do Clube VIP</h2>
    <p>Economize nas suas compras, ganhe dinheiro com indicações e aproveite todos os benefícios exclusivos.</p>
    <p class="assinatura-preco">${h(brl(preco))}<small>/mês</small></p>
    <a class="assinatura-btn" href="${h(c.checkoutUrl || 'https://pay.kiwify.com.br/fg5tGb3')}" target="_blank" rel="noopener">Quero ser VIP</a>
    <p class="assinatura-nota">Sem fidelidade. Cancele quando quiser.</p>
  </section>`;
}
const CHAMADAS = {
  '/manual': ['Cuide do cabelo e economize', 'VIP paga menos em cada kit e ganha dinheiro indicando amigas.'],
  '/suporte': ['Já pensou em pagar menos no próximo cabelo?', 'Seja VIP e ganhe desconto todo mês.'],
  '/pedidos': ['Suas próximas compras podem sair mais baratas', 'Com o VIP você ganha desconto e um selo a cada compra.'],
  '/perguntas': ['Quer vantagens exclusivas?', 'Desconto, sorteio mensal e dinheiro por indicação.'],
  '/catalogo': ['Clientes VIP pagam menos aqui', 'Assine e use seu desconto nesses produtos.'],
  '/rastreio': ['Seu próximo cabelo pode sair mais barato', 'VIP tem desconto, fidelidade e ganha indicando amigas.'],
  '/cupons': ['Seu cupom VIP está travado', 'Assine e libere seu desconto em todo pedido.'],
  '/indicar': ['Ganhe dinheiro indicando amigas', 'VIP recebe comissão por cada compra pelo seu link.'],
};

// Blocos do Clube VIP usados no início e na página do clube (mesmos valores do painel).
function blocosVip(c, vip, meu, assinar, produto) {
  const desc = c.vipDiscountCents || 1000, kits = c.vipKitsPorMes ?? 2;
  const normal = 17999, comVip = normal - desc;
  const n = meu.selosNecessarios || c.loyaltyStampsRequired || 10;
  const pct = c.loyaltyDiscountPercent || 50;
  const selos = vip ? Math.min(meu.selos || 0, n) : 3;
  const mensal = c.vipPriceCents || 1490;
  const destaque = desc > mensal
    ? 'Com apenas uma compra com esse desconto, você já economiza mais do que o valor da mensalidade.'
    : desc * kits > mensal ? `Comprando ${kits} kits no mês com esse desconto, você já economiza mais do que o valor da mensalidade.` : '';
  const botao = (txt, cls) => assinar.startsWith('#')
    ? `<button type="button" class="${cls}" data-rolar="${assinar.slice(1)}">${txt}</button>`
    : `<a class="${cls}" href="${assinar}">${txt}</a>`;
  return {
    economia: `
    <section class="jc-bloco jv-economia">
      <h2 class="jc-h2">Veja quanto o seu cabelo pode sair</h2>
      <a class="jv-eco-linha" ${produto ? `href="${h(produto.link)}" target="_blank" rel="noopener"` : 'href="/catalogo"'}>
        <img src="/inicio/cabelo-vip.webp" width="540" height="676" alt="Cabelo cacheado Jessica Hair" loading="lazy">
        <dl>
          ${produto ? `<dt class="jv-nome">${h(produto.nome)}</dt>` : ''}
          <dt>Preço normal</dt><dd class="jv-de">${h(brl(produto ? produto.precoCentavos : normal))}</dd>
          <dt>Preço para assinantes VIP</dt><dd class="jv-por">${h(brl(produto ? produto.precoVipCentavos : comVip))}</dd>
        </dl>
      </a>
      ${produto ? '' : '<p class="jv-obs">Valores de exemplo.</p>'}
      ${vip ? '' : botao('Quero pagar menos', 'jc-btn jc-btn-rosa')}
    </section>
`,
    fidelidade: `
    <section class="jc-bloco">
      <h2 class="jc-h2">Seu cartão fidelidade</h2>
      <p class="jc-desc">Cada compra participante te deixa mais perto da sua recompensa.</p>
      <div class="hv-fid">
        <div class="hv-fid-brilho" aria-hidden="true"></div>
        <div class="hv-fid-topo">
          <span class="hv-fid-marca">Jessica Hair <b>CLUB</b></span>
          <span class="hv-fid-selo">${c.fidelidadeAtiva === false ? 'Em breve' : vip ? 'VIP' : 'Demonstração'}</span>
        </div>
        <div class="hv-fid-coroas" aria-label="${selos} de ${n} selos">${Array.from({ length: n }, (_, i) => `<span class="${i < selos ? 'cheio' : ''}">${coroaCheia}</span>`).join('')}</div>
        <div class="jv-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${selos}"><div style="width:${Math.round((selos / n) * 100)}%"></div></div>
        <div class="hv-fid-rodape">
          <span><small>Selos</small><b>${selos} de ${n}</b></span>
          <span class="hv-fid-premio"><small>Recompensa</small><b>${pct}% OFF</b></span>
        </div>
        <p class="hv-fid-txt">A cada ${n} pedidos na nossa loja, seu cartão fica completo e o próximo cabelo sai <b>pela metade do preço</b>.</p>
      </div>
      ${vip ? '' : '<p class="jv-obs">Exemplo ilustrativo. Seus selos reais aparecem aqui quando você for VIP.</p>'}
    </section>
`,
    sorteio: `
    <section class="jc-bloco jv-sorteio">
      <img src="/inicio/sorteio-presente.webp" width="460" height="227" alt="" loading="lazy">
      <div>
        <span class="jv-breve">Em breve</span>
        <h2>Seu próximo cabelo pode ser um presente!</h2>
        <p>Em breve, nossas assinantes VIP poderão participar de sorteios mensais e concorrer a cabelos da Jessica Hair.</p>
        <small>Campanhas sujeitas a autorização e regulamento.</small>
      </div>
    </section>
`,
  };
}

async function paginaVip() {
  const [c, vip, meu] = await Promise.all([config(), souVip(), api('/api/clube/meu').catch(() => ({}))]);
  const nome=(USUARIO?.name||'').split(' ')[0];
  const saldo=meu.carteira?.saldoCentavos ?? meu.saldoCentavos;
  const cupons=meu.cupons?.length;
  const cards=[
   [I.pessoas,'Seja Influencer','Minhas indicações','/indicar','Ganhe R$ 10 por cada amiga que comprar pelo seu link.'],
   [I.carteira,'Carteira digital',vip&&saldo!=null?brl(saldo):'Saldo e comissões','/indicar','Acompanhe suas comissões e saque via Pix, sem valor mínimo.'],
   [I.selo,'Cartão fidelidade',vip?`${meu.selos||0} de ${meu.selosNecessarios||10} coroinhas`:'Minhas coroinhas','/beneficios/fidelidade','Cada pedido vale uma coroinha. Complete 10 e ganhe 50% de desconto.'],
   [I.presente,'Sorteios mensais','Minhas participações','/beneficios/sorteios','Concorra a um cabelo todo mês sendo VIP.'],
   [icoPorcento,'Meu cupom VIP','R$ 10 OFF','/cupons','R$ 10 de desconto em cada pedido de cabelo.'],
   [I.coroa,'Ofertas VIP','Promoções exclusivas','/catalogo','Ofertas especiais só para assinantes.'],
   [I.engrenagem||I.coroa,'Minha assinatura','Gerenciar meu plano','/conta','Veja e gerencie sua assinatura VIP.'],
  ];
  app.innerHTML=`
   <section class="central-vip">
    <span class="central-coroa">${I.coroa}</span>
    <h1>${vip?`Olá, ${h(nome)}!`:'Clube VIP Jessica Hair'}</h1>
    <p>${vip?'Aproveite todas as suas vantagens VIP.':'Seus benefícios em um só lugar.'}</p>
    ${vip?'<p class="central-status">Assinatura ativa</p>':''}
    <div class="central-grade">
     ${cards.map(([ic,t,d,href,desc])=>vip?`<a class="central-card" href="${href}"><span class="central-ic">${ic}</span><strong>${t}</strong><small>${d}</small></a>`:`<button class="central-card" data-t="${t}" data-d="${desc}"><span class="central-cadeado">${I.cadeado||'🔒'}</span><span class="central-ic">${ic}</span><strong>${t}</strong><small>${d}</small></button>`).join('')}
    </div>
    ${vip?'':`<section class="assinatura-vip"><h2>Desbloqueie todas as vantagens</h2><p>Faça parte do Clube VIP e aproveite todos os benefícios exclusivos.</p><p class="assinatura-preco">${h(brl(c.vipPriceCents||1490))}<small>/mês</small></p><a class="assinatura-btn" href="${h(c.checkoutUrl||'https://pay.kiwify.com.br/fg5tGb3')}" target="_blank" rel="noopener">Quero ser VIP</a><p class="assinatura-nota">Sem fidelidade. Cancele quando quiser.</p></section>`}
   </section>
   <div class="central-modal" hidden><div class="central-janela"><button class="central-x" aria-label="Fechar">×</button><h2></h2><p></p><a class="assinatura-btn" href="${h(c.checkoutUrl||'https://pay.kiwify.com.br/fg5tGb3')}" target="_blank" rel="noopener">Quero ser VIP</a></div></div>`;
  app.querySelectorAll('button.central-card').forEach(b=>b.onclick=()=>{const m=app.querySelector('.central-modal');m.querySelector('h2').textContent=b.dataset.t;m.querySelector('p').textContent=b.dataset.d;m.hidden=false;});
  const x=app.querySelector('.central-x'); if(x)x.onclick=()=>app.querySelector('.central-modal').hidden=true;
}
function produtosSugeridos(v) {
  if (!v.produtos?.length) return '';
  const grupos = [...new Set(v.produtos.map((p) => p.grupo))];
  return `<h2>Sugestões de produtos</h2>
    ${grupos.map((g) => { const nota = v.produtos.find((p) => p.grupo === g && p.notaGrupo)?.notaGrupo; return `<p class="grupo-produto">${h(g)}</p>${nota ? `<p class="nota-grupo">${h(nota)}</p>` : ''}<div class="produtos">${v.produtos.filter((p) => p.grupo === g).map((p) => `
      <figure class="produto"><img src="${h(p.foto)}" alt="${h(p.nome)}" loading="lazy" width="120" height="120"></figure>`).join('')}</div>`; }).join('')}
    ${v.avisoProdutos ? `<p class="aviso-produtos">${h(v.avisoProdutos)}</p>` : ''}`;
}

const PASSOS_VIDEO = {
  1: ['Comece por aqui', 'Assista na ordem, do primeiro ao último.'],
  2: ['Cuidados com a sua fibra no dia a dia', 'Assista só o vídeo da fibra que você comprou.'],
};

async function paginaManual() {
  const [{ videos = [], produtos = [] }, { perguntas = [] }] = await Promise.all([api('/api/manual'), api('/api/faq').catch(() => ({ perguntas: [] }))]);
  const passos = [...new Set(videos.map((v) => v.passo))];
  // Todas as sugestões juntas, logo depois dos vídeos (pedido da Jessica).
  const ORDEM = ['Shampoo e condicionador', 'Máscara, creme de pentear ou gelatina', 'Queratina líquida', 'Óleo siliconado', 'Escova vazada para desembaraçar', 'Para dormir'];
  const pos = (g) => (ORDEM.indexOf(g) < 0 ? 99 : ORDEM.indexOf(g));
  const todosProdutos = [...videos.flatMap((v) => v.produtos || []), ...produtos].sort((a, b) => pos(a.grupo) - pos(b.grupo));
  app.innerHTML = `
    <h1 class="pagina-titulo">Manual de cuidados</h1>
    <p class="pagina-sub">Aulas em vídeo para cuidar do seu cabelo em casa e mantê-lo sempre lindo e duradouro.</p>
    ${passos.map((n) => `
      <div class="passo-video"><span class="num">${n}</span><div><small>PASSO ${n}</small><h2>${h(PASSOS_VIDEO[n]?.[0] || '')}</h2><p>${h(PASSOS_VIDEO[n]?.[1] || '')}</p></div></div>
      <div class="aulas">${videos.filter((v) => v.passo === n).map((v) => `
        <div class="aula-bloco">
          <a class="aula" href="https://www.youtube.com/watch?v=${h(v.youtube)}" target="_blank" rel="noopener" data-video="${h(v.youtube)}" data-titulo="${h(v.titulo)}">
            <span class="tela"><span class="rotulo">${h(v.rotulo)}</span><span class="titulo">${h(v.titulo)}</span><span class="play"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5l12 7-12 7z"/></svg></span><span class="dica">Toque para assistir</span></span>
            ${v.legenda && !v.apoio ? `<small>${h(v.legenda)}</small>` : ''}
          </a>
          ${v.apoio ? `<div class="apoio texto">${textoParaHtml(v.apoio)}</div>` : ''}
        </div>`).join('')}</div>`).join('')}
    ${todosProdutos.length ? `<h2 class="secao">Sugestões de produtos</h2><div class="apoio texto">${produtosSugeridos({ produtos: todosProdutos, avisoProdutos: videos.find((v) => v.avisoProdutos)?.avisoProdutos }).replace(/^\s*<h2>[^<]*<\/h2>/, '')}</div>` : ''}
    ${perguntas.length ? `<h2 class="secao">Perguntas frequentes</h2>${listaPerguntas(perguntas)}` : ''}
    ${rodape()}`;
  // O vídeo toca ali mesmo, sem sair do app.
  app.querySelectorAll('.aula').forEach((a) => a.addEventListener('click', (e) => {
    if (a.classList.contains('tocando')) return;
    e.preventDefault();
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(a.dataset.video)}?autoplay=1&playsinline=1&rel=0`;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true; f.title = a.dataset.titulo;
    a.querySelector('.tela').replaceChildren(f);
    a.classList.add('tocando');
  }));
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
    let titulo = '';
    if (linhas.length && /^##\s+/.test(linhas[0])) titulo = `<h2>${h(linhas.shift().replace(/^##\s+/, ''))}</h2>`;
    if (!linhas.length) return titulo;
    if (linhas.length && linhas.every((l) => /^\s*[-•*]\s+/.test(l))) {
      return `${titulo}<ul>${linhas.map((l) => `<li>${h(l.replace(/^\s*[-•*]\s+/, ''))}</li>`).join('')}</ul>`;
    }
    return `${titulo}<p>${linhas.map(h).join('<br>')}</p>`;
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

const linkZap=(num,msg)=>`https://wa.me/${String(num).replace(/\D/g,'')}?text=${encodeURIComponent(msg)}`;
async function paginaSuporte() {
  const c=await config();
  const cards=[[I.caminhao,'Rastrear pedido','Acompanhe sua entrega.','/rastreio'],[I.caixa,'Meus pedidos','Consulte suas compras.','/pedidos'],[I.livro,'Manual de cuidados','Aprenda a cuidar do seu cabelo.','/manual'],[I.info,'Dúvidas frequentes','Encontre respostas rápidas.','/perguntas']];
  app.innerHTML=`<section class="ps-pagina"><h1>Central de atendimento</h1><p>Como podemos ajudar você hoje?</p>
   <div class="central-grade">${cards.map(([ic,t,d,href])=>`<a class="central-card ps-card" href="${href}"><span class="ps-ic">${ic}</span><strong>${t}</strong><small>${d}</small></a>`).join('')}</div>
   <h2>Precisa de atendimento?</h2><p>Nossa equipe está pronta para ajudar você com seus pedidos, dúvidas e solicitações.</p>
   ${c.whatsapp?`<a class="ps-btn" href="${linkZap(c.whatsapp,'Olá! Preciso de ajuda.')}" target="_blank" rel="noopener">Falar com o suporte</a>`:''}
   <p class="ps-nota">Nosso atendimento é realizado por ordem de chegada.</p></section>`;
}
// ───── Rastreamento ─────
const RT_STATUS = {
  preparacao: ['Pedido em preparação', 'caixa'],
  postado: ['Pedido postado', 'caixa'],
  em_transito: ['Em trânsito', 'caminhao'],
  saiu_para_entrega: ['Saiu para entrega', 'sacola'],
  entregue: ['Entregue', 'check'],
  problema: ['Precisa de atenção', 'info'],
};
const RT_ETAPAS = ['Postado', 'Em trânsito', 'Saiu para entrega', 'Entregue'];

// Mensagem humanizada de cada movimentação: entra no lugar do texto frio da
// transportadora na linha do tempo (ex.: "Objeto postado" vira o título da
// etapa + a mensagem dela), mantendo local, data e horário originais.
const RT_CATEGORIAS = {
  preparacao: {
    titulo: 'Pedido em preparação', icone: 'caixa',
    mensagem: () => ['Estamos preparando seu pedido com muito carinho! Em breve, seu cabelo estará a caminho. 💕'],
  },
  etiqueta_emitida: {
    titulo: 'Etiqueta emitida', icone: 'etiqueta',
    mensagem: (correios) => [correios
      ? 'Seu pedido já está com a etiqueta de envio gerada! Agora é só aguardar as primeiras atualizações dos Correios. Esse processo pode demorar um pouquinho, mas fique tranquila! 💕'
      : 'Seu pedido já está com a etiqueta de envio gerada! Agora é só aguardar as primeiras atualizações da transportadora. Esse processo pode demorar um pouquinho, mas fique tranquila! 💕'],
  },
  postado: {
    titulo: 'Objeto postado', icone: 'caixa',
    mensagem: (correios) => [correios
      ? 'Oba! Seu pedido já chegou aos Correios e está iniciando sua jornada até você. Acompanhe todas as atualizações por aqui! 💕'
      : 'Oba! Seu pedido já chegou à transportadora e está iniciando sua jornada até você. Acompanhe todas as atualizações por aqui! 💕'],
  },
  transferencia: {
    titulo: 'Objeto em transferência', icone: 'caminhao',
    mensagem: () => ['Seu cabelo está a caminho! Durante o transporte, é normal que o rastreamento fique alguns dias sem atualização. Continue acompanhando por aqui. 💕'],
  },
  unidade_distribuicao: {
    titulo: 'Objeto recebido em unidade de distribuição', icone: 'caixa',
    mensagem: () => ['Seu pedido está avançando nas etapas de entrega! Agora é só aguardar as próximas atualizações.'],
  },
  saiu_para_entrega: {
    titulo: 'Objeto saiu para entrega', icone: 'sacola',
    mensagem: () => ['Obaaaa! Seu cabelo saiu para entrega! Fique atenta e mantenha alguém disponível no endereço para receber seu pedido. 💕'],
  },
  entregue: {
    titulo: 'Objeto entregue', icone: 'check',
    mensagem: () => [
      'Finalmente, seu cabelo chegou! 😍',
      'Antes de utilizar seu novo cabelo, acesse nosso manual de cuidados e confira todas as dicas e os produtos recomendados para mantê-lo sempre lindo.',
    ],
  },
  destinatario_ausente: {
    titulo: 'Destinatário ausente', icone: 'info',
    mensagem: () => ['A transportadora realizou uma tentativa de entrega, mas não conseguiu localizar alguém para receber o pedido. Aguarde as próximas atualizações e mantenha alguém disponível no endereço.'],
  },
  tentativa_sem_sucesso: {
    titulo: 'Tentativa de entrega sem sucesso', icone: 'info',
    mensagem: () => ['Não foi possível concluir a entrega do seu pedido. Acompanhe as próximas atualizações para verificar as orientações da transportadora.'],
  },
  aguardando_retirada: {
    titulo: 'Objeto aguardando retirada', icone: 'caixa',
    mensagem: () => ['Seu pedido está disponível para retirada! Confira o endereço, o prazo de retirada e os documentos necessários nas informações do rastreamento.'],
  },
  endereco_incorreto: {
    titulo: 'Endereço incorreto ou insuficiente', icone: 'info',
    mensagem: () => ['Foi identificada uma dificuldade relacionada ao endereço de entrega. Entre em contato com nossa central de suporte para receber orientações.'],
  },
  atraso: {
    titulo: 'Atraso na entrega', icone: 'relogio',
    mensagem: () => ['Identificamos que seu pedido ultrapassou o prazo previsto de entrega. Sabemos o quanto você está ansiosa para receber seu cabelo. Entre em contato com nossa central de suporte para que possamos verificar a situação.'],
  },
  devolucao: {
    titulo: 'Objeto em devolução ao remetente', icone: 'caminhao',
    mensagem: () => ['Seu pedido está em processo de devolução. Entre em contato com nossa central de suporte para verificar o motivo e receber orientações.'],
  },
  devolvido: {
    titulo: 'Objeto devolvido ao remetente', icone: 'caixa',
    mensagem: () => ['Seu pedido retornou ao remetente. Acesse nossa central de suporte para verificar os próximos passos.'],
  },
  extraviado: {
    titulo: 'Objeto extraviado ou roubado', icone: 'info',
    mensagem: () => ['Foi registrada uma ocorrência durante o transporte do seu pedido. Entre em contato com nossa central de suporte para que possamos verificar a situação e orientar você.'],
  },
};
const RT_PROBLEMAS = new Set([
  'destinatario_ausente', 'tentativa_sem_sucesso', 'aguardando_retirada',
  'endereco_incorreto', 'atraso', 'devolucao', 'devolvido', 'extraviado',
]);

function bannerRastreio({ titulo, descricao, botao, href, icone, classe = '' }) {
  return `
    <section class="rt-banner ${classe}">
      <span class="rt-banner-ic">${I[icone] || I.livro}</span>
      <div class="rt-banner-txt">
        <strong>${h(titulo)}</strong>
        <p>${h(descricao)}</p>
        <a class="botao ${classe === 'rt-banner-vip' ? 'botao-ouro' : 'botao-rosa'}" href="${href}">${h(botao)}</a>
      </div>
    </section>`;
}

function bannersRastreio(categoria, c) {
  if (RT_PROBLEMAS.has(categoria)) {
    // Em problema, só ajuda: nenhum banner comercial.
    return bannerRastreio({
      titulo: 'Precisa de ajuda com seu pedido?',
      descricao: 'Nossa equipe está disponível para orientar você sobre os próximos passos.',
      botao: 'Acessar central de suporte', href: '/suporte', icone: 'suporte', classe: 'rt-banner-suporte',
    });
  }
  if (categoria === 'entregue') {
    return [
      bannerRastreio({
        titulo: 'Seu cabelo chegou! 💕',
        descricao: 'Confira nosso manual de cuidados e aprenda como lavar, finalizar e manter seu cabelo sempre lindo.',
        botao: 'Acessar manual de cuidados', href: '/manual', icone: 'livro',
      }),
      bannerRastreio({
        titulo: 'Seu próximo cabelo pode sair mais barato!',
        descricao: `Seja VIP por apenas ${brl(c.vipPriceCents || 1490)} por mês e aproveite descontos, recompensas e ofertas exclusivas.`,
        botao: 'Conhecer o Clube VIP', href: '/vip', icone: 'coroa', classe: 'rt-banner-vip',
      }),
    ].join('');
  }
  if (categoria === 'saiu_para_entrega') {
    return bannerRastreio({
      titulo: 'Seu cabelo está quase chegando!',
      descricao: 'Já separou os produtos para cuidar dele? Confira nossas recomendações.',
      botao: 'Ver produtos recomendados', href: '/manual', icone: 'sacola',
    });
  }
  // Preparação, etiqueta, postado, transferência, distribuição e status não
  // reconhecido em acompanhamento: manual enquanto o cabelo não chega.
  return bannerRastreio({
    titulo: 'Enquanto seu cabelo não chega…',
    descricao: 'Aprenda como cuidar do seu novo cabelo e descubra quais produtos utilizar para mantê-lo sempre lindo.',
    botao: 'Acessar manual de cuidados', href: '/manual', icone: 'livro',
  });
}


async function paginaRastreio() {
  const c = await config();
  let salvo = '';
  try { salvo = localStorage.getItem('jh-ultimo-rastreio') || ''; } catch { /* sem armazenamento */ }
  app.innerHTML = `
    <h1 class="pagina-titulo">Rastrear pedido</h1>
    <p class="pagina-sub">Digite o código de rastreio que você recebeu quando o pedido foi enviado.</p>
    <form class="form" id="form-rastreio" novalidate>
      <div class="campo"><label for="r-cod">Código de rastreio</label><input id="r-cod" name="codigo" type="text" style="text-transform:uppercase" autocapitalize="characters" autocomplete="off" placeholder="Ex.: AB123456789BR" maxlength="30" value="${h(salvo)}"></div>
      ${salvo ? '<p class="rt-salvo">Código da última consulta <button type="button" id="limpar-cod">limpar</button></p>' : ''}
      <p class="erro-form" role="alert"></p>
      <button class="botao botao-rosa" type="submit">${I.busca} Rastrear</button>
    </form>
    <div id="rastreio-resultado"></div>
    <div id="rastreios-salvos"></div>
    ${cartaoInstalarRastreio()}
    <h2 class="secao">Não tem o código?</h2>
    <div class="cartao">
      <p style="margin:0 0 14px">Peça pelo WhatsApp informando o número do seu pedido. Respondemos em até ${h(c.supportResponseHours)} horas.</p>
      ${c.whatsapp ? `<a class="botao botao-claro" href="${linkZap(c.whatsapp, 'Olá! Quero o código de rastreio do meu pedido número ')}" target="_blank" rel="noopener">Pedir meu código no WhatsApp</a>` : '<a class="botao botao-claro" href="/suporte">Falar com o suporte</a>'}
    </div>`;
  const f = $('#form-rastreio');
  const desenharSalvos = async () => {
    const alvo = $('#rastreios-salvos');
    if (!alvo) return;
    const { rastreios } = await api('/api/rastreios-salvos').catch(() => ({ rastreios: [] }));
    if (!rastreios.length) { alvo.innerHTML = ''; return; }
    const rotulo = { preparacao: 'Preparando', postado: 'Postado', em_transito: 'A caminho', saiu_para_entrega: 'Saiu pra entrega', entregue: 'Entregue', problema: 'Precisa de atenção' };
    alvo.innerHTML = `<h2 class="secao">Meus rastreios salvos</h2>
      <p class="pagina-sub" style="margin-top:-6px">Avisamos você por notificação quando o pedido andar. Pode salvar quantos quiser.</p>
      <div class="cartao">${rastreios.map((r) => `
        <div class="rt-salvo-item">
          <button type="button" class="rt-salvo-abrir" data-codigo="${h(r.codigo)}"><strong>${h(r.codigo)}</strong><small>${h(rotulo[r.status] || 'Acompanhando')}</small></button>
          <button type="button" class="rt-salvo-apagar" data-apagar="${h(r.codigo)}" aria-label="Apagar rastreio ${h(r.codigo)}">×</button>
        </div>`).join('')}</div>`;
    alvo.querySelectorAll('[data-codigo]').forEach((b) => b.addEventListener('click', () => {
      f.codigo.value = b.dataset.codigo;
      f.requestSubmit();
      app.scrollTo({ top: 0, behavior: 'smooth' });
    }));
    alvo.querySelectorAll('[data-apagar]').forEach((b) => b.addEventListener('click', async () => {
      await api('/api/rastreios-salvos/' + encodeURIComponent(b.dataset.apagar), { method: 'DELETE' }).catch(() => {});
      desenharSalvos();
    }));
  };
  desenharSalvos();
  const codigoLink = new URLSearchParams(location.search).get('codigo');
  if (codigoLink) { f.codigo.value = codigoLink.toUpperCase(); setTimeout(() => f.requestSubmit(), 50); }
  $('#limpar-cod')?.addEventListener('click', () => {
    try { localStorage.removeItem('jh-ultimo-rastreio'); } catch { /* segue */ }
    f.codigo.value = '';
    $('.rt-salvo')?.remove();
    f.codigo.focus();
  });
  // A cliente acompanha tudo aqui no aplicativo: nada de copiar código nem abrir site de transportadora.
  const avisoRastreio = (texto) => `
      <div class="sucesso rt-aviso" style="margin-top:16px">
        <span class="ok">${I.caixa}</span>
        <p style="margin:0">${h(texto)}</p>
        <a class="botao botao-claro" href="/suporte">Falar com o suporte</a>
      </div>`;
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const cod = f.codigo.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const erro = $('.erro-form', f);
    const res = $('#rastreio-resultado');
    erro.textContent = '';
    if (cod.length < 8) { erro.textContent = 'Digite o código completo, sem espaços.'; return; }
    const botao = $('button[type=submit]', f);
    botao.disabled = true;
    res.innerHTML = '<p class="carregando" style="margin-top:16px">Buscando seu pedido…</p>';
    let r;
    try { r = await api('/api/rastreio/' + encodeURIComponent(cod)); }
    catch (err) {
      botao.disabled = false;
      // Indisponibilidade do rastreio vira aviso elegante, sem citar transportadora.
      if (err.status && err.status >= 500) {
        res.innerHTML = avisoRastreio('O rastreio está temporariamente indisponível. Tente de novo em alguns minutos ou fale com o suporte.');
      } else { res.innerHTML = ''; erro.textContent = err.message; }
      return;
    }
    botao.disabled = false;
    if (r.ativo && r.encontrado) {
     try {
      const eventos = Array.isArray(r.eventos) ? r.eventos : [];
      try { localStorage.setItem('jh-ultimo-rastreio', cod); } catch { /* segue sem lembrar */ }
      const categoria = r.categoria || 'desconhecido';
      const detalhe = RT_CATEGORIAS[categoria];
      const [rotuloStatus, iconeStatus] = RT_STATUS[r.status] || RT_STATUS.em_transito;
      // Status não reconhecido: preserva a descrição original como título.
      const rotulo = detalhe?.titulo || r.descricaoAtual || eventos[0]?.descricao || rotuloStatus;
      const icone = detalhe?.icone || iconeStatus;
      const mensagens = detalhe
        ? detalhe.mensagem(r.transportadora === 'correios')
        : ['Seu pedido está em acompanhamento. Continue conferindo as atualizações por aqui. 💕'];
      const etapa = Math.min(4, Math.max(0, r.etapa ?? 1));
      const ultima = r.ultimaAtualizacao || eventos[0]?.data;
      const eventoAtual = eventos[0] || {};
      const descricaoOriginal = r.descricaoAtual || eventoAtual.descricao || '';
      res.innerHTML = `
      <div class="cartao rastreio rt-resultado" style="margin-top:16px">
        <div class="rt-selo rt-${h(r.status || 'em_transito')}">
          <span class="rt-selo-ic">${I[icone] || I.caixa}</span>
          <span class="rt-selo-txt"><strong>${h(rotulo)}</strong>
          ${r.status === 'entregue' && ultima ? `<small>Entregue em ${h(dataPrevisao(ultima))}</small>`
            : r.previsao ? `<small>Previsão de entrega: ${h(dataPrevisao(r.previsao))}</small>` : ''}
          </span>
        </div>
        <ol class="rt-etapas" aria-label="${etapa === 0 ? 'Preparação, antes da postagem' : `Etapa ${etapa} de 4: ${h(RT_ETAPAS[etapa - 1])}`}">
          ${RT_ETAPAS.map((nome, i) => `
          <li class="${i + 1 < etapa ? 'feita' : i + 1 === etapa ? `atual${r.status === 'problema' ? ' problema' : ''}` : ''}">
            <span class="rt-ponto">${i + 1 < etapa || r.status === 'entregue' ? I.check : ''}</span><small>${nome}</small>
          </li>`).join('')}
        </ol>
        <div class="rastreio-topo"><span>Código</span><strong>${h(r.codigo)}</strong>
        ${ultima ? `<small>Última atualização: ${h(dataRastreio(ultima))}</small>` : ''}</div>
        <ol class="linha-tempo">${eventos.map((ev, i) => {
          const det = RT_CATEGORIAS[ev.categoria];
          const tituloEv = det?.titulo || ev.descricao;
          const msgsEv = det ? det.mensagem(r.transportadora === 'correios') : [];
          return `
          <li class="${i === 0 ? 'atual' : ''}">
            <strong>${h(tituloEv)}</strong>
            ${msgsEv.map((texto) => `<span class="rt-ev-msg">${h(texto)}</span>`).join('')}
            ${ev.local && ev.local !== '-BR' ? `<span>${h(ev.local)}</span>` : ''}
            <small>${h(dataRastreio(ev.data))}</small>
          </li>`;
        }).join('')}</ol>
      </div>
      <div class="rt-banners">${bannersRastreio(categoria, c)}</div>`;
      desenharSalvos();
     } catch {
       // Qualquer falha ao desenhar vira aviso elegante, nunca tela presa em 'Buscando…'.
       res.innerHTML = avisoRastreio('O rastreio está temporariamente indisponível. Tente de novo em alguns minutos ou fale com o suporte.');
     }
      return;
    }
    // Sem movimentação: só o aviso solicitado + suporte, sem banner comercial.
    res.innerHTML = avisoRastreio(r.ativo
      ? 'As informações de rastreamento ainda não estão disponíveis. As primeiras atualizações podem demorar um pouquinho para aparecer. Tente consultar novamente mais tarde.'
      : 'O rastreio está temporariamente indisponível. Tente de novo em alguns minutos ou fale com o suporte.');
  });
}

/** Data do rastreio (ISO ou dd/mm/aaaa hh:mm) em "10/12 às 14:30". */
function dataRastreio(v) {
  if (!v) return '';
  const iso = /^\d{4}-\d{2}-\d{2}T/.test(v) ? new Date(v) : null;
  if (iso && !isNaN(iso)) return iso.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' às ' + iso.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return v;
}

/** Previsão em dd/mm/aaaa, sem deslocar o dia por fuso. */
function dataPrevisao(v) {
  if (!v) return '';
  const iso = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  const br = String(v).match(/^(\d{2}\/\d{2}\/\d{4})/);
  return br ? br[1] : String(v);
}

// ───── Catálogo ─────
async function paginaCatalogo() {
  const [c, cat] = await Promise.all([config(), api('/api/catalogo').catch(() => ({ conectada: false, produtos: [] }))]);
  const desconto = brl(cat.descontoVipCentavos || 1000);
  const chamadaVip = `
    <a class="cartao" href="/vip" style="margin-top:18px;display:flex;gap:12px;align-items:center;text-decoration:none;color:inherit">
      <span style="color:var(--rosa);flex:none;width:32px">${I.coroa}</span>
      <span style="font-size:15px"><strong>Quer ser VIP e ter mais descontos?</strong><br><span style="color:var(--rosa);font-weight:700;text-decoration:underline">Clique aqui</span></span>
    </a>`;
  const linkLoja = c.storeUrl ? `
    <a class="sucesso" href="${h(c.storeUrl)}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">
      <span class="ok">${I.sacola}</span>
      <strong style="font-size:20px">Loja Jessica Hair</strong>
      <span class="botao botao-rosa">Acessar o catálogo</span>
    </a>` : `<div class="vazio">${I.sacola}<p style="margin:0"><strong>Catálogo em preparação</strong><br>Enquanto isso, peça o catálogo pelo WhatsApp.</p></div>
    ${c.whatsapp ? `<div class="grupo-botoes"><a class="botao botao-claro" href="${linkZap(c.whatsapp, 'Olá! Quero ver o catálogo de cabelos.')}" target="_blank" rel="noopener">Pedir o catálogo no WhatsApp</a></div>` : ''}`;

  if (!cat.conectada || !cat.produtos.length) {
    app.innerHTML = `
      <h1 class="pagina-titulo">Catálogo de produtos</h1>
      <p class="pagina-sub">Clique no link para acessar o catálogo da loja.</p>
      ${linkLoja}
      ${cat.vip ? '' : chamadaVip}`;
    return;
  }
  app.innerHTML = `
    <h1 class="pagina-titulo">Catálogo de produtos</h1>
    ${cat.vip
      ? `<div class="aviso-vip">${I.coroa}<span><strong>Você é VIP!</strong> Seu desconto de ${h(desconto)} ${cat.cupomAplicado ? 'já vai aplicado no carrinho' : 'aparece no carrinho'} quando você compra por aqui${(cat.kitsPorMes ?? 2) ? `, em até ${cat.kitsPorMes ?? 2} compras por mês` : ''}.</span></div>`
      : cat.cupomPercentual
        ? `<div class="aviso-vip">${I.presente}<span><strong>Você tem ${cat.cupomPercentual}% OFF comprando pelo app!</strong> Seu cupom pessoal já vai aplicado no carrinho da loja, sem precisar digitar nada.</span></div>`
        : `<p class="pagina-sub">Veja o preço normal e o preço para clientes VIP. O desconto VIP é de ${h(desconto)}${(cat.kitsPorMes ?? 2) ? `, em até ${cat.kitsPorMes ?? 2} compras por mês` : ''}.</p>`}
    ${vitrine(cat, cat.produtos)}
    ${cat.lojaComDesconto ? `<div class="grupo-botoes"><a class="botao botao-rosa" href="${h(cat.lojaComDesconto)}" target="_blank" rel="noopener">Ver a loja com meu desconto</a></div>` : ''}
    ${cat.vip ? `<a class="cartao" href="/indicar" style="margin-top:18px;display:flex;gap:12px;align-items:center;text-decoration:none;color:inherit"><span style="color:var(--rosa);flex:none;width:32px">${I.presente}</span><span style="font-size:15px"><strong>Indique uma amiga e ganhe</strong><br><span style="color:var(--rosa);font-weight:700;text-decoration:underline">Pegar meu link</span></span></a>` : chamadaVip}`;
}

// Cartões de produto com coração de favorito (usado no catálogo, lançamentos e favoritos).
function vitrine(cat, lista, novos = false) {
  // Mesmo jeito da vitrine da loja (jessicahair.com.br): foto, nome, preço antigo riscado, preço, % OFF e Comprar.
  const favs = new Set(cat.favoritos || []);
  return `<div class="vitrine vitrine-loja">${lista.map((p) => {
    const off = p.precoAntigoCentavos && p.precoAntigoCentavos > p.precoCentavos ? Math.round((1 - p.precoCentavos / p.precoAntigoCentavos) * 100) : 0;
    const extra = cat.vip || !cat.cupomPercentual
      ? (p.precoVipCentavos && p.precoVipCentavos < p.precoCentavos ? `<span class="vl-vip">${I.coroa} VIP ${h(brl(p.precoVipCentavos))}</span>` : '')
      : `<span class="vl-vip">${I.presente} No app ${h(brl(p.precoAppCentavos))}</span>`;
    return `
      <div class="produto-loja">
        <a class="produto-link" href="/produto/${p.id}">
          <span class="foto">${p.foto ? `<img src="${h(p.foto)}" alt="${h(p.nome)}" loading="lazy">` : I.sacola}${novos ? '<span class="selo-novo">NOVO</span>' : ''}</span>
          <span class="nome">${h(p.nome)}</span>
          ${p.precoAntigoCentavos ? `<s class="vl-de">${h(brl(p.precoAntigoCentavos))}</s>` : ''}
          <span class="vl-por"><b>${h(brl(p.precoCentavos))}</b>${off ? `<em>${off}% OFF</em>` : ''}</span>
          ${extra}
        </a>
        <a class="comprar" href="${h(p.link)}" target="_blank" rel="noopener">Comprar</a>
        ${p.id ? `<button type="button" class="fav" data-fav="${p.id}" aria-pressed="${favs.has(p.id)}" aria-label="${favs.has(p.id) ? 'Tirar dos favoritos' : 'Salvar nos favoritos'}">${coracao}</button>` : ''}
      </div>`;
  }).join('')}</div>`;
}


async function paginaProduto() {
  const id = Number(location.pathname.split('/').pop());
  const cat = await catalogo();
  const p = (cat.produtos || []).find((x) => x.id === id);
  if (!p) { app.innerHTML = `<h1 class="pagina-titulo">Produto</h1><p class="pagina-sub">Não encontramos esse cabelo.</p><a class="botao botao-rosa" href="/catalogo">Ver catálogo</a>`; return; }
  const videoId = (p.video || '').match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/)?.[1];
  app.innerHTML = `
    <a href="/catalogo" style="color:var(--rosa);font-weight:700;text-decoration:none">← Voltar</a>
    ${videoId ? `<div style="margin:12px 0;border-radius:20px;overflow:hidden;aspect-ratio:16/9"><iframe src="https://www.youtube-nocookie.com/embed/${videoId}" style="width:100%;height:100%;border:0" allowfullscreen loading="lazy" title="Vídeo do produto"></iframe></div>` : ''}
    <div style="display:flex;gap:10px;overflow-x:auto;padding:12px 0">${(p.fotos?.length ? p.fotos : [p.foto]).filter(Boolean).map((f) => `<img src="${h(f)}" alt="${h(p.nome)}" style="width:82%;max-width:340px;border-radius:20px;flex:none">`).join('')}</div>
    <h1 class="pagina-titulo" style="font-size:24px">${h(p.nome)}</h1>
    ${p.precoAntigoCentavos ? `<s style="color:#999">${h(brl(p.precoAntigoCentavos))}</s>` : ''}
    <p style="font-size:28px;font-weight:800;margin:4px 0">${h(brl(p.precoCentavos))}</p>
    ${p.precoVipCentavos < p.precoCentavos ? `<p style="color:var(--rosa);font-weight:700;margin:0 0 12px">${cat.vip ? 'Seu preço VIP já vai aplicado no carrinho' : 'Sendo VIP você pagaria ' + h(brl(p.precoVipCentavos))}</p>` : ''}
    ${p.descricao ? `<div class="cartao" style="line-height:1.7">${h(p.descricao).replace(/(FIBRA BIO HUMANO EUROPEU|CARACTERÍSTICAS|TEMPERATURA|DURABILIDADE|CUIDADOS, TROCAS E DEVOLUÇÕES)/g,'\n$1\n').split(/[✔✓]/).map((t,i)=>i===0?`<p style="margin:0 0 10px">${t.trim()}</p>`:`<p style="margin:0 0 8px">✔ ${t.trim()}</p>`).join('')}</div>` : ''}
    <div style="position:sticky;bottom:84px;margin-top:18px"><a class="botao botao-rosa" id="btn-comprar" style="display:block;text-align:center;font-size:18px;padding:16px" href="${h(p.link)}" target="_blank" rel="noopener">Comprar agora</a></div>
    `;
}

const catalogo = () => api('/api/catalogo').catch(() => ({ conectada: false, produtos: [], favoritos: [] }));
const semLoja = (titulo) => `
  <h1 class="pagina-titulo">${titulo}</h1>
  <div class="vazio">${I.sacola}<p style="margin:0"><strong>A loja ainda não está conectada ao app</strong><br>Assim que a loja for conectada, os produtos aparecem aqui.</p></div>`;

async function paginaLancamentos() {
  const cat = await catalogo();
  if (!cat.conectada || !cat.produtos.length) { app.innerHTML = semLoja('Lançamentos'); return; }
  const novos = [...cat.produtos].sort((a, b) => String(b.criadoEm || '').localeCompare(String(a.criadoEm || ''))).slice(0, 12);
  app.innerHTML = `
    <h1 class="pagina-titulo">Lançamentos</h1>
    <p class="pagina-sub">As novidades que acabaram de chegar na loja.</p>
    ${vitrine(cat, novos, true)}`;
}

async function paginaFavoritos() {
  const cat = await catalogo();
  if (!cat.conectada || !cat.produtos.length) { app.innerHTML = semLoja('Favoritos'); return; }
  const favs = new Set(cat.favoritos || []);
  const lista = cat.produtos.filter((p) => favs.has(p.id));
  app.innerHTML = `
    <h1 class="pagina-titulo">Favoritos</h1>
    <p class="pagina-sub">Os produtos que você salvou com o coração.</p>
    ${lista.length ? vitrine(cat, lista) : `<div class="vazio">${coracao}<p style="margin:0"><strong>Nenhum favorito ainda</strong><br>Toque no coração de um produto para salvar aqui.</p><div class="grupo-botoes"><a class="botao botao-rosa" href="/catalogo">Ver os cabelos</a></div></div>
      <div class="grupo-botoes"><a class="botao botao-rosa" href="/catalogo">Ver produtos</a></div>`}`;
}

async function paginaCupons() {
  const [c, r] = await Promise.all([config(), api('/api/cupons')]);
  const valor = brl(r.valorCentavos || 1000);
  if (!r.vip && r.cupons?.length) {
    const k = r.cupons[0];
    app.innerHTML = `
      <h1 class="pagina-titulo">Cupons de desconto</h1>
      <p class="pagina-sub">Comprando pelo app, você ganha ${k.percentual}% OFF. Seu cupom pessoal já vai aplicado quando você abre a loja por aqui — e quando ele vencer, um novo aparece.</p>
      <div class="cupom"><span class="cupom-valor">${k.percentual}%<small>OFF</small></span><span class="cupom-txt"><strong>${h(k.codigo)}</strong><small>Válido até ${h(new Date(k.validoAte).toLocaleDateString('pt-BR'))}</small></span></div>
      <div class="grupo-botoes">
        <a class="botao botao-rosa" href="${h(k.link)}" target="_blank" rel="noopener">Usar na loja ${I.seta}</a>
        <a class="botao botao-claro" href="/catalogo">Ver os cabelos</a>
      </div>
      <div class="grupo-botoes"><a class="botao botao-ouro" href="https://pay.kiwify.com.br/fg5tGb3" target="_blank" rel="noopener">Quero ser VIP ${I.seta}</a></div>`;
    return;
  }
  if (!r.vip) {
    app.innerHTML = `
      <h1 class="pagina-titulo">Cupons de desconto</h1>
      <p class="pagina-sub">Clientes VIP ganham um cupom de ${h(valor)} OFF ${(r.kitsPorMes ?? 2) ? `para usar em até ${r.kitsPorMes ?? 2} kits por mês` : 'por pedido'}.</p>
      <div class="cupom bloqueado"><span class="cupom-valor">${h(valor)}<small>OFF</small></span><span class="cupom-txt"><strong>Cupom VIP do mês</strong><small>Disponível para clientes VIP</small></span><span class="cupom-cadeado">${I.cadeado || I.coroa}</span></div>
      <div class="grupo-botoes"><a class="botao botao-ouro" href="https://pay.kiwify.com.br/fg5tGb3" target="_blank" rel="noopener">Quero meu cupom VIP ${I.seta}</a></div>`;
    return;
  }
  if (!r.cupons.length) {
    app.innerHTML = `
      <h1 class="pagina-titulo">Cupons de desconto</h1>
      <div class="vazio">${icoPorcento}<p style="margin:0"><strong>${r.lojaConectada === false ? 'A loja ainda não está conectada ao app' : 'Não conseguimos gerar seu cupom agora'}</strong><br>${r.lojaConectada === false ? 'Seu cupom aparece aqui assim que a loja for conectada.' : 'Tente de novo em alguns minutos.'}</p></div>`;
    return;
  }
  app.innerHTML = `
    <h1 class="pagina-titulo">Cupons de desconto</h1>
    <p class="pagina-sub">Seu cupom VIP vale ${(r.kitsPorMes ?? 2) ? `em até ${r.kitsPorMes ?? 2} kits por mês` : 'em todos os seus pedidos do mês'}. No mês seguinte, um cupom novo aparece aqui.</p>
    ${r.cupons.map((k) => `
      <div class="cupom">
        <span class="cupom-valor">${h(valor)}<small>OFF</small></span>
        <span class="cupom-txt"><strong>${h(k.codigo)}</strong><small>Válido até ${h(new Date(k.validoAte).toLocaleDateString('pt-BR'))}</small></span>
      </div>
      <div class="grupo-botoes">
        <a class="botao botao-rosa" href="${h(k.link)}" target="_blank" rel="noopener">Usar na loja ${I.seta}</a>
        <button class="botao botao-claro" type="button" data-copiar="${h(k.codigo)}">${I.copiar} Copiar código</button>
      </div>`).join('')}`;
}

async function paginaCarrinho() {
  const cat = await catalogo();
  const link = cat.vip && cat.carrinho ? cat.carrinho : (cat.carrinho || (await config()).storeUrl);
  app.innerHTML = `
    <h1 class="pagina-titulo">Carrinho</h1>
    <p class="pagina-sub">Seu carrinho fica na loja Jessica Hair, com pagamento e frete seguros.${cat.vip ? ' Seu desconto VIP já vai junto.' : ''}</p>
    <div class="sucesso cartao">
      <span class="ok">${I.sacola}</span>
      <strong style="font-size:19px">Meu carrinho</strong>
      ${link ? `<a class="botao botao-rosa" href="${h(link)}" target="_blank" rel="noopener">Abrir meu carrinho ${I.seta}</a>` : '<p style="margin:0">A loja ainda não está conectada ao app.</p>'}
      <a class="botao botao-claro" href="/catalogo">Continuar comprando</a>
    </div>`;
}

// ───── Indique e ganhe ─────
async function paginaIndicar() {
  const r = await api('/api/indicacao');
  const STATUS = { pendente: 'aguardando o prazo de troca', liberada: 'comissão liberada', cancelada: 'último pedido cancelado' };
  if (!r.vip) {
    app.innerHTML = `
      <h1 class="pagina-titulo">Indique e ganhe</h1>
      <p class="pagina-sub"><strong>Ganhe dinheiro divulgando a nossa loja para suas amigas e nos stories.</strong> Clientes VIP ganham ${h(brl(r.comissaoCentavos))} por cada cabelo que a amiga indicada comprar na loja.</p>
      <div class="vv-conta">
        <div><span>Se 5 amigas comprarem 1 cabelo</span><b>${h(brl(r.comissaoCentavos * 5))}</b><small>para você sacar no Pix</small></div>
        <div><span>Se 10 amigas comprarem</span><b>${h(brl(r.comissaoCentavos * 10))}</b><small>e assim por diante</small></div>
        <p>O link de indicação é liberado para as clientes VIP. Assine e comece a ganhar.</p>
      </div>
      <div class="grupo-botoes"><a class="botao botao-ouro" href="https://pay.kiwify.com.br/fg5tGb3" target="_blank" rel="noopener">Quero ser VIP e ganhar ${I.seta}</a></div>`;
    return;
  }
  const texto = `Oi! Conheça a Jessica Hair, os cabelos que eu uso e indico. Compre pelo meu link: ${r.link}`;
  app.innerHTML = `
    <h1 class="pagina-titulo">Minha carteira digital</h1>
    <p class="pagina-sub">Acompanhe seus ganhos e resgate suas comissões.</p>
    <p class="pagina-sub"><strong>Ganhe dinheiro divulgando a nossa loja para suas amigas e nos stories.</strong> Mande seu link para as amigas ou coloque nos seus stories. Quando uma amiga comprar um cabelo pelo seu link, você ganha <strong>${h(brl(r.comissaoCentavos))} por cada cabelo</strong> que ela comprar na loja.</p>
    <div class="cartao" style="display:flex;flex-direction:column;gap:12px">
      <span style="font-size:13px;color:var(--texto-suave)">Seu link de indicação</span>
      <div class="protocolo" style="font-size:15px;word-break:break-all">${h(r.link)}</div>
      <a class="botao botao-rosa" href="https://wa.me/?text=${encodeURIComponent(texto)}" target="_blank" rel="noopener">Enviar no WhatsApp</a>
      <button class="botao botao-claro" type="button" id="copiar-link">${I.copiar} Copiar link</button>
    </div>
    <div class="numeros-cliente">
      <div><b>${h(brl(r.pendenteCentavos))}</b><span>Aguardando (${r.diasLiberacao} dias após a compra)</span></div>
      <div><b>${h(brl(r.saldoCentavos))}</b><span>Disponível para saque</span></div>
    </div>
    <div class="numeros-cliente"><div><b>${h(brl(r.saldoCentavos + r.saques.filter(x=>x.status==='pago').reduce((a,x)=>a+x.valorCentavos,0)))}</b><span>Total de ganhos liberados</span></div><div><b>${h(brl(r.pendenteCentavos))}</b><span>Saldo pendente</span></div></div><details class="faq-item"><summary>Como funcionam meus ganhos?</summary><div class="faq-resposta">Você recebe R$ 10 por pedido elegível realizado através do seu link de divulgação. As comissões ficam pendentes durante o prazo de liberação de 7 dias. Pedidos cancelados, devolvidos ou contestados não geram comissão definitiva. Após a liberação, você poderá solicitar o saque via Pix, sem valor mínimo.</div></details><div class="cartao saque" style="margin-top:12px">
      ${r.saques.some((x) => x.status === 'solicitado' || x.status === 'aprovado')
        ? `<p style="margin:0"><strong>Saque pedido!</strong> Pagamos no seu Pix em até ${r.prazoSaqueDias} dias.</p>`
        : r.saldoCentavos > 0 && r.saldoCentavos >= r.saqueMinimoCentavos
          ? `<button class="botao botao-ouro" type="button" id="abrir-saque">Sacar ${h(brl(r.saldoCentavos))}</button>
             <small>Pagamos no seu Pix em até ${r.prazoSaqueDias} dias.</small>`
          : `<button class="botao botao-claro" type="button" disabled>Sacar</button>
             <small>${r.saqueMinimoCentavos > 0 ? `O saque fica disponível a partir de ${h(brl(r.saqueMinimoCentavos))}.` : 'O saque fica disponível quando você tiver saldo liberado.'} Pagamos no seu Pix em até ${r.prazoSaqueDias} dias.</small>`}
      <form class="form" id="form-saque" hidden novalidate style="margin-top:14px;box-shadow:none;padding:0">
        <div class="campo"><label for="pix-tipo">Tipo da chave Pix</label>
          <select id="pix-tipo" name="tipo"><option value="cpf">CPF</option><option value="telefone">Celular</option><option value="email">E-mail</option><option value="aleatoria">Chave aleatória</option></select></div>
        <div class="campo"><label for="pix-chave">Chave Pix</label><input id="pix-chave" name="chave" type="text" autocomplete="off" maxlength="140" required></div>
        <div class="aviso" role="note">${I.check}<span>O Pix precisa estar no seu nome: <strong>${h(USUARIO.name)}</strong>. Não pagamos para chave de outra pessoa.</span></div>
        <label class="aceite"><input type="checkbox" name="emMeuNome" required> <span>Confirmo que esta chave Pix está no meu nome.</span></label>
        <p class="erro-form" role="alert"></p>
        <button class="botao botao-rosa" type="submit">Confirmar solicitação</button>
      </form>
    </div>
    ${r.saques.length ? `<h2 class="secao">Seus saques</h2><ul class="lista-amigas">${r.saques.map((x) => `<li><strong>${h(brl(x.valorCentavos))}</strong><span>${
      x.status === 'pago' ? `Pago em ${h(new Date(x.pagoEm).toLocaleDateString('pt-BR'))}`
      : x.status === 'recusado' ? `Não pago: ${h(x.motivo || '')} O valor voltou para o seu saldo.`
      : `Pedido em ${h(new Date(x.em).toLocaleDateString('pt-BR'))} · aguardando pagamento`}</span></li>`).join('')}</ul>` : ''}
    <h2 class="secao">Suas indicações (${r.amigas.length})</h2>
    ${r.amigas.length ? `<ul class="lista-amigas">${r.amigas.map((a) => `<li><strong>${h(a.nome)}</strong><span>${a.compras ? `${a.compras} compra(s) · ${h(STATUS[a.comissao] || a.comissao)}` : a.comissao === 'cancelada' ? 'pedido cancelado' : 'cadastrou · ainda não comprou'}</span></li>`).join('')}</ul>`
      : `<div class="vazio">${I.pessoas}<p style="margin:0"><strong>Nenhuma indicação ainda</strong><br>Compartilhe seu link com as amigas. Quando elas comprarem na loja pelo seu link, a comissão aparece aqui.</p></div>`}`;
  $('#copiar-link').addEventListener('click', () => copiar(r.link));
  const fs = $('#form-saque');
  $('#abrir-saque')?.addEventListener('click', (e) => { e.currentTarget.remove(); fs.hidden = false; fs.chave.focus(); });
  fs.addEventListener('submit', async (e) => {
    e.preventDefault();
    const erro = $('.erro-form', fs); erro.textContent = '';
    if (!fs.chave.value.trim()) { erro.textContent = 'Digite a sua chave Pix.'; return; }
    if (!fs.emMeuNome.checked) { erro.textContent = 'Confirme que a chave Pix está no seu nome.'; return; }
    const btn = $('button[type=submit]', fs); btn.disabled = true;
    try {
      const s = await api('/api/indicacao/saque', { method: 'POST', body: { tipo: fs.tipo.value, chave: fs.chave.value, emMeuNome: true } });
      toast(`Saque de ${brl(s.valorCentavos)} pedido! Pagamos em até ${s.prazoDias} dias.`);
      paginaIndicar();
    } catch (err) { erro.textContent = err.message; btn.disabled = false; }
  });
}

// ───── Perguntas frequentes ─────
const listaPerguntas = (perguntas) => `<div class="faq">${perguntas.map((p) => `
      <details class="faq-item"><summary>${h(p.pergunta)}</summary><div class="faq-resposta">${textoParaHtml(p.resposta)}</div></details>`).join('')}</div>`;

async function paginaPerguntas() {
  const [{ perguntas }, c] = await Promise.all([api('/api/faq'), config()]);
  app.innerHTML = `
    <h1 class="pagina-titulo">Perguntas frequentes</h1>
    <p class="pagina-sub">As dúvidas mais comuns das nossas clientes.</p>
    ${perguntas.length ? listaPerguntas(perguntas)
      : `<div class="vazio">${I.pergunta}<p style="margin:0"><strong>Em preparação</strong><br>Estamos reunindo as perguntas mais comuns.</p></div>`}
    <h2 class="secao">Não achou sua resposta?</h2>
    <div class="grupo-botoes" style="margin-top:0">
      <a class="botao botao-rosa" href="/suporte">Falar com o suporte</a>
      <a class="botao botao-claro" href="/manual">Ver o manual de cuidados</a>
    </div>`;
}

// ───── Instalação (PWA) ─────
let pedidoInstalacao = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedidoInstalacao = e; });
// Instalar direto (pedido da Jessica): tocar em Instalar não abre página de instrução.
// Android: abre a janelinha oficial de instalação na hora. iPhone: a Apple não deixa
// instalar por botão, então abre uma folhinha curta apontando pro Compartilhar do Safari.
function mostrarInstalarIphone() {
  document.querySelector('.inst-fundo')?.remove();
  const fundo = document.createElement('div');
  fundo.className = 'inst-fundo';
  fundo.innerHTML = `
    <div class="inst-folha" role="dialog" aria-label="Instalar aplicativo">
      <button type="button" class="inst-fechar" aria-label="Fechar">×</button>
      <img src="/icones/icone-512.png" alt="" class="inst-icone">
      <strong>Coloque a Jessica Hair na sua tela</strong>
      <p>1. Toque em <b>Compartilhar</b> ${I.compartilhar} na barra de baixo do Safari</p>
      <p>2. Toque em <b>Adicionar à Tela de Início</b> e depois em <b>Adicionar</b></p>
      <div class="inst-seta" aria-hidden="true">↓</div>
    </div>`;
  fundo.addEventListener('click', (e) => { if (e.target === fundo || e.target.closest('.inst-fechar')) fundo.remove(); });
  document.body.appendChild(fundo);
}
document.addEventListener('click', async (e) => {
  const a = e.target.closest('#pm-instalar, a[href="/instalar"]');
  if (!a || instalado()) return;
  if (pedidoInstalacao) {
    e.preventDefault();
    pedidoInstalacao.prompt();
    const r = await pedidoInstalacao.userChoice.catch(() => null);
    pedidoInstalacao = null;
    if (r?.outcome === 'accepted') toast('Instalando! O ícone aparece na sua tela inicial.');
  } else if (ehIphone()) {
    e.preventDefault();
    mostrarInstalarIphone();
  }
});
window.addEventListener('appinstalled', () => { pedidoInstalacao = null; try { localStorage.setItem('jh-baixou', '1'); } catch {} toast('Aplicativo instalado!'); api('/api/app/instalado', { method: 'POST', body: { novo: true } }).catch(() => {}); });
const instalado = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
// ───── Notificações push ─────
const pushSuportado = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const chaveParaBytes = (b64) => {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const bruto = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bruto, (c) => c.charCodeAt(0));
};
async function assinarPush() {
  const reg = await navigator.serviceWorker.ready;
  const { chave } = await api('/api/push/chave-publica');
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveParaBytes(chave) });
  const j = sub.toJSON();
  await api('/api/push/assinar', { method: 'POST', body: { endpoint: j.endpoint, keys: j.keys, aparelho: ehIphone() ? 'iPhone' : /android/i.test(navigator.userAgent) ? 'Android' : 'Computador' } });
  return sub;
}
async function ativarNotificacoes(silencioso = false) {
  if (!pushSuportado()) {
    if (ehIphone() && !instalado()) { mostrarInstalarIphone(); toast('Instale o app na tela inicial pra receber os avisos.'); }
    else toast('Este aparelho não recebe notificações do app.');
    return false;
  }
  const permissao = await Notification.requestPermission();
  if (permissao !== 'granted') { if (!silencioso) toast('Sem permissão, não conseguimos te avisar. Você pode ativar depois nas configurações do aparelho.'); return false; }
  try { await assinarPush(); if (!silencioso) toast('Notificações ativadas! Avisamos quando seu pedido andar. 💕'); return true; }
  catch { if (!silencioso) toast('Não foi possível ativar agora. Tente de novo.'); return false; }
}
const cartaoNotificacoes = () => '';

const cartaoInstalarRastreio = () => ''; const _cartaoAntigo = () => {
  if (instalado()) return '';
  return `<a class="pm-instalar" href="/instalar" id="pm-instalar" style="text-decoration:none">
      <span class="pm-ic">${I.sino}</span>
      <span class="pm-instalar-txt"><strong>Instale o aplicativo</strong><small>Para receber notificações sobre o seu pedido.</small></span>
      <span class="pm-instalar-btn">Instalar</span>
    </a>`;
};

// Notificações ativadas pra tudo, sem chatice (pedido da Jessica): ao abrir o app
// instalado, sobe uma folhinha simples com UM botão. Tocar nele é o gesto que o
// aparelho exige pra mostrar o "Permitir" uma única vez; depois assina sozinho.
function pedirAvisos() {
  if (!pushSuportado() || Notification.permission === 'granted') return;
  const negou = Notification.permission === 'denied';
  if (ehIphone() && !instalado()) return; // iPhone só recebe com o app na tela inicial
  if (document.querySelector('.inst-fundo')) return;
  const fundo = document.createElement('div');
  fundo.className = 'inst-fundo';
  fundo.innerHTML = `
    <div class="inst-folha" role="dialog" aria-label="Avisos do Clube">
      <button type="button" class="inst-fechar" aria-label="Fechar">×</button>
      <img src="/icones/icone-512.png" alt="" class="inst-icone">
      <strong>Quer receber nossos avisos? 💕</strong>
      <p>${negou ? 'Os avisos estão desligados neste aparelho. Pra ligar: Ajustes do iPhone → Notificações → Jessica Hair → Permitir.' : 'A gente te avisa quando seu pedido andar e quando tiver promoção.'}</p>
      ${negou ? '' : '<button type="button" class="botao botao-rosa" id="btn-permitir-avisos" style="width:100%;margin-top:12px">Permitir avisos</button>'}
    </div>`;
  fundo.addEventListener('click', async (e) => {
    if (e.target === fundo || e.target.closest('.inst-fechar')) { fundo.remove(); return; }
    if (e.target.closest('#btn-permitir-avisos')) {
      const ok = await ativarNotificacoes(true).catch(() => false);
      fundo.remove();
      if (ok) toast('Pronto! Você vai receber nossos avisos. 💕');
    }
  });
  document.body.appendChild(fundo);
}
// Assim que abre, toda vez (pedido da Jessica): quem ainda não colocou na tela
// inicial vê a folhinha de instalar (com × pra fechar); quem já colocou vê a de avisos.
function mostrarInstalarAndroid() {
  if (document.querySelector('.inst-fundo')) return;
  const fundo = document.createElement('div');
  fundo.className = 'inst-fundo';
  fundo.innerHTML = `
    <div class="inst-folha" role="dialog" aria-label="Instalar aplicativo">
      <button type="button" class="inst-fechar" aria-label="Fechar">×</button>
      <img src="/icones/icone-512.png" alt="" class="inst-icone">
      <strong>Coloque a Jessica Hair na sua tela</strong>
      <p>Um toque e o aplicativo fica na sua tela inicial, com avisos do seu pedido.</p>
      <button type="button" class="botao botao-rosa" id="btn-instalar-agora" style="width:100%;margin-top:12px">Instalar aplicativo</button>
    </div>`;
  fundo.addEventListener('click', async (e) => {
    if (e.target === fundo || e.target.closest('.inst-fechar')) { fundo.remove(); return; }
    if (e.target.closest('#btn-instalar-agora') && pedidoInstalacao) {
      fundo.remove();
      pedidoInstalacao.prompt();
      const r = await pedidoInstalacao.userChoice.catch(() => null);
      pedidoInstalacao = null;
      if (r?.outcome === 'accepted') toast('Instalando! O ícone aparece na sua tela inicial.');
    }
  });
  document.body.appendChild(fundo);
}
setTimeout(() => {
  // Na página de entrar/cadastrar não pede pra baixar (pedido da Jessica, 13/12/2026):
  // primeiro a cliente faz o cadastro/entrar; a folhinha aparece depois, já dentro.
  if (/^\/(entrar|cadastro)\/?$/.test(location.pathname)) return;
  // Folhinha de baixar só até a cliente baixar (pedido da Jessica, 13/12/2026).
  let jaBaixou = false;
  try { jaBaixou = !!localStorage.getItem('jh-baixou'); if (instalado()) localStorage.setItem('jh-baixou', '1'); } catch {}
  if (instalado() || jaBaixou) { pedirAvisos(); return; }
  if (ehIphone()) mostrarInstalarIphone();
  else if (pedidoInstalacao) mostrarInstalarAndroid();
  else pedirAvisos();
}, 900);
// Quem abre pelo ícone da tela inicial fica registrado pra Jessica ver na gestão.
const registrarInstalado = () => {
  if (!instalado()) return;
  // Primeira abertura pelo ícone (inclusive depois de apagar e instalar de novo): boas-vindas.
  let novo = false;
  try { novo = !localStorage.getItem('jh-instalado'); if (novo) localStorage.setItem('jh-instalado', '1'); } catch { /* sem armazenamento */ }
  api('/api/app/instalado', { method: 'POST', body: { novo } }).catch(() => {});
};

const ehIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

async function paginaInstalar() {
  // Caminho curto (pedido da Jessica): só a instrução do aparelho da cliente, sem abas iPhone/Android.
  const iphone = ehIphone();
  const passo = (n, icone, titulo, texto) => `
      <li class="passo-inst">
        <span class="passo-num">${n}</span>
        <div><strong>${titulo}</strong>${texto ? `<p>${texto}</p>` : ''}</div>
        ${icone ? `<span class="passo-icone">${icone}</span>` : ''}
      </li>`;
  const passos = iphone ? `<ol class="passos-inst">
      ${passo(1, I.compartilhar, 'Toque em Compartilhar', 'O quadrado com a setinha para cima, na barra de baixo do Safari (ou nos três pontinhos ao lado do endereço).')}
      ${passo(2, I.maisQuadrado, 'Toque em “Adicionar à Tela de Início”', 'Se não aparecer, arraste a lista para cima.')}
      ${passo(3, I.coroa, 'Toque em Adicionar e pronto!', 'A coroinha da Jessica Hair aparece na tela do seu celular.')}
    </ol>` : `<ol class="passos-inst">
      ${passo(1, I.baixar, 'Toque no botão “Instalar aplicativo”', 'Ele fica aqui em cima. Depois toque em <strong>Instalar</strong>.')}
      ${passo(2, I.menuPontos, 'Não apareceu o botão?', 'Toque nos três pontinhos do Chrome e escolha <strong>Instalar app</strong>.')}
      ${passo(3, I.coroa, 'Pronto!', 'A coroinha da Jessica Hair aparece na tela do seu celular.')}
    </ol>`;
  if (iphone && !instalado()) {
    // Sem tutorial (pedido da Jessica): abre direto o aviso embaixo da tela.
    app.innerHTML = `
    <h1 class="pagina-titulo">Instalar o aplicativo</h1>
    <p class="pagina-sub">Coloque a Jessica Hair na tela do seu celular. É grátis e não precisa baixar na loja de aplicativos.</p>
    <button class="botao botao-rosa" type="button" id="btn-instalar-iphone">Instalar aplicativo</button>`;
    $('#btn-instalar-iphone').addEventListener('click', mostrarInstalarIphone);
    mostrarInstalarIphone();
    return;
  }
  app.innerHTML = `
    <h1 class="pagina-titulo">Instalar o aplicativo</h1>
    <p class="pagina-sub">Coloque a Jessica Hair na tela do seu celular em 3 toques. É grátis e não precisa baixar na loja de aplicativos.</p>
    <div id="instalar-acao"></div>
    <div class="cartao" id="passos-inst">${passos}</div>
    <p style="color:var(--texto-suave);font-size:14px;margin-top:18px">Se preferir não instalar, o app também funciona normalmente pelo navegador.</p>`;
  const alvo = $('#instalar-acao');
  if (instalado()) {
    alvo.innerHTML = `<div class="aviso">${I.check}<span>O aplicativo já está instalado neste aparelho.</span></div>`;
    return;
  }
  if (!iphone) {
    alvo.innerHTML = `<button class="botao botao-rosa" type="button" id="btn-instalar">${I.baixar} Instalar aplicativo</button>`;
    $('#btn-instalar').addEventListener('click', async () => {
      if (pedidoInstalacao) {
        pedidoInstalacao.prompt();
        const r = await pedidoInstalacao.userChoice.catch(() => null);
        pedidoInstalacao = null;
        if (r?.outcome === 'accepted') alvo.innerHTML = `<div class="aviso">${I.check}<span>Instalando! O ícone aparece na sua tela inicial.</span></div>`;
      } else {
        document.getElementById('passos-inst').scrollIntoView({ behavior: 'smooth', block: 'center' });
        toast('Siga os passos abaixo para instalar.');
      }
    });
  }
}

// ───── Páginas legais ─────
async function paginaLegal(tipo) {
  const html = await fetch(`/legal/${tipo}.html`).then((r) => (r.ok ? r.text() : Promise.reject())).catch(() => null);
  app.innerHTML = html ? `<div class="legal" style="margin-top:20px">${html}</div>` : '<div class="vazio" style="margin-top:20px">Não foi possível carregar. Tente de novo.</div>';
}

// ───── Cadastro e entrada (obrigatórios para usar o app) ─────
let USUARIO = null;
let SESSAO_LIDA = false;
async function carregarSessao() {
  if (SESSAO_LIDA) return USUARIO;
  try { USUARIO = (await api('/api/auth/eu')).usuario; SESSAO_LIDA = true; }
  catch (e) { if (e.status) SESSAO_LIDA = true; throw e; }
  return USUARIO;
}
const destinoDepois = () => {
  const d = new URLSearchParams(location.search).get('volta') || '/';
  return d.startsWith('/') && !d.startsWith('//') && !/^\/(entrar|cadastro)/.test(d) ? d : '/';
};
const campoSenha = (id, rotulo, auto) => `
  <div class="campo"><label for="${id}">${rotulo}</label><input id="${id}" name="${id}" type="password" autocomplete="${auto}" required minlength="6" maxlength="200"></div>`;
const formatarZap = (input) => input.addEventListener('input', () => {
  const d = input.value.replace(/\D/g, '').slice(0, 11);
  input.value = d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}` : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
});

async function paginaEntrar() {
  if (USUARIO) return ir(destinoDepois());
  const c = await config();
  const volta = location.search;
  app.innerHTML = `
    <div class="entrada">
      <h1 class="pagina-titulo">Bem-vinda!</h1>
      <p class="pagina-sub">Entre com o seu WhatsApp e a sua senha.</p>
      <a class="primeira-vez" href="/cadastro${h(volta)}">
        <strong>Primeira vez no aplicativo?</strong>
        <span>Faça seu cadastro para acessar o manual de cuidados, acompanhar seu pedido e conhecer os benefícios do Clube. É rápido e gratuito.</span>
        <em>Fazer meu cadastro</em>
      </a>
      <form class="form" id="form-entrar" novalidate>
        <div class="campo"><label for="e-zap">WhatsApp com DDD</label><input id="e-zap" name="whatsapp" type="tel" inputmode="numeric" autocomplete="username" placeholder="(37) 99999-9999" required></div>
        ${campoSenha('e-senha', 'Senha', 'current-password')}
        <p class="erro-form" role="alert"></p>
        <button class="botao botao-rosa" type="submit">Entrar</button>
        <button class="link-simples" type="button" id="esqueci">Esqueci minha senha</button>
      </form>
      <p class="troca">Ainda não tem cadastro? <a href="/cadastro${h(volta)}">Criar meu cadastro</a></p>
    </div>`;
  const f = $('#form-entrar');
  formatarZap(f.whatsapp);
  $('#esqueci').addEventListener('click', () => {
    if (!c.whatsapp) { toast('Fale com a Jessica Hair para receber uma senha nova.'); return; }
    window.open(linkZap(c.whatsapp, 'Olá! Esqueci a senha do aplicativo Jessica Hair Club. Meu WhatsApp do cadastro é '), '_blank', 'noopener');
  });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const erro = $('.erro-form', f); erro.textContent = '';
    if (f.whatsapp.value.replace(/\D/g, '').length < 10) { erro.textContent = 'Informe seu WhatsApp com DDD.'; return; }
    if (!f['e-senha'].value) { erro.textContent = 'Informe sua senha.'; return; }
    const btn = $('button[type=submit]', f); btn.disabled = true;
    try {
      await api('/api/auth/entrar', { method: 'POST', body: { whatsapp: f.whatsapp.value, senha: f['e-senha'].value } });
      SESSAO_LIDA = false; await carregarSessao();
      ir(USUARIO?.trocarSenha ? '/conta/senha' : destinoDepois());
    } catch (err) { erro.textContent = err.message; btn.disabled = false; }
  });
}

async function paginaCadastro() {
  if (USUARIO) return ir(destinoDepois());
  app.innerHTML = `
    <div class="entrada">
      <h1 class="pagina-titulo">Criar meu cadastro</h1>
      <p class="pagina-sub">É rápido e gratuito. Com o cadastro você acessa o manual, o suporte e todas as novidades.</p>
      <form class="form" id="form-cadastro" novalidate>
        <div class="campo"><label for="c-nome">Seu nome</label><input id="c-nome" name="nome" type="text" autocomplete="name" required maxlength="120"></div>
        <div class="campo"><label for="c-zap">WhatsApp com DDD</label><input id="c-zap" name="whatsapp" type="tel" inputmode="numeric" autocomplete="username" placeholder="(37) 99999-9999" required></div>
        ${campoSenha('c-senha', 'Crie uma senha <span class="dica">(mínimo 6 caracteres)</span>', 'new-password')}
        ${campoSenha('c-senha2', 'Repita a senha', 'new-password')}
        <label class="aceite"><input type="checkbox" name="aceite" required> <span>Li e aceito os <a href="/termos" target="_blank">termos de uso</a> e a <a href="/privacidade" target="_blank">política de privacidade</a>.</span></label>
        <p class="erro-form" role="alert"></p>
        <button class="botao botao-rosa" type="submit">Criar cadastro</button>
      </form>
      <p class="troca">Já tem cadastro? <a href="/entrar${h(location.search)}">Entrar</a></p>
    </div>`;
  const f = $('#form-cadastro');
  formatarZap(f.whatsapp);
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const erro = $('.erro-form', f); erro.textContent = '';
    const senha = f['c-senha'].value;
    if (f.nome.value.trim().length < 3) { erro.textContent = 'Informe seu nome completo.'; return; }
    if (f.whatsapp.value.replace(/\D/g, '').length < 10) { erro.textContent = 'Informe seu WhatsApp com DDD.'; return; }
    if (senha.length < 6) { erro.textContent = 'A senha precisa ter pelo menos 6 caracteres.'; return; }
    if (senha !== f['c-senha2'].value) { erro.textContent = 'As duas senhas não são iguais.'; return; }
    if (!f.aceite.checked) { erro.textContent = 'Para criar o cadastro, aceite os termos de uso e a política de privacidade.'; return; }
    const btn = $('button[type=submit]', f); btn.disabled = true;
    try {
      await api('/api/clientes/cadastro', { method: 'POST', body: { nome: f.nome.value, whatsapp: f.whatsapp.value, senha, aceite: true, indica: new URLSearchParams(location.search).get('indica') || undefined } });
      SESSAO_LIDA = false; await carregarSessao();
      toast('Cadastro criado! Seja bem-vinda.');
      ir(destinoDepois());
    } catch (err) {
      erro.innerHTML = h(err.message) + (err.status === 409 ? ` <a href="/entrar${h(location.search)}">Entrar</a>` : '');
      btn.disabled = false;
    }
  });
}

async function paginaConta() {
  const vip=await souVip();
  const inicial=h(((USUARIO.name||'?').trim()[0]||'?').toUpperCase());
  const opcoes=[
   [I.pessoa,'Meus dados','Informações da minha conta.','#dados',0],
   [I.caixa,'Meus pedidos','Acompanhe seu histórico de compras.','/pedidos',0],
   [I.coroa,'Minha assinatura','Consulte e gerencie seu plano VIP.','#assinatura',1],
   [I.cadeado||I.info,'Alterar senha','Gerencie a segurança da sua conta.','/conta/senha',0],
   [I.sino||I.info,'Notificações','Gerencie suas preferências de avisos.','#notificacoes',0],
   [I.suporte,'Preciso de ajuda','Entre em contato com nossa equipe.','/suporte',0],
  ];
  app.innerHTML=`<section class="ps-pagina"><h1>Meu perfil</h1>
   <div class="ps-perfil"><span class="ps-avatar">${inicial}</span><div><strong>${h(USUARIO.name)}</strong><small>${h(fone(USUARIO.whatsapp||''))}</small><small>${vip?'Membro VIP':'Cliente Jessica Hair'}</small></div></div>
   <div class="ps-lista">${opcoes.map(([ic,t,d,href,v])=>`<a class="ps-opcao" href="${href}"><span class="ps-ic ${v?'ps-ouro':''}">${ic}</span><span><strong>${t}</strong><small>${d}</small></span><span class="ps-seta">${I.seta}</span></a>`).join('')}</div>
   <div id="dados" class="ps-info">Para alterar seu nome ou WhatsApp cadastrado, entre em contato com o <a href="/suporte">suporte</a>.</div>
   <div id="notificacoes" class="ps-info">Os avisos do Clube ficam ativados para você receber novidades e atualizações dos seus pedidos.</div>
   <section class="fid-card" id="assinatura"><h2>Minha assinatura</h2><p><b>Clube VIP Jessica Hair</b> · R$ 14,90/mês</p><p id="assinatura-status">Carregando…</p><div class="grupo-botoes"><a class="botao botao-rosa" href="/vip">Meus benefícios VIP</a><a class="botao botao-claro" href="https://pay.kiwify.com.br/fg5tGb3" target="_blank" rel="noopener">${vip?'Gerenciar na Kiwify':'Conhecer e assinar o Clube VIP'}</a></div></section><button class="ps-sair" id="sair">Sair da conta</button></section>`;
  api('/api/minha-assinatura').then(r=>{const a=r.assinaturas[0];const el=$('#assinatura-status');if(el)el.textContent=a?`Status: ${a.status} · adesão ${new Date(a.created_at).toLocaleDateString('pt-BR')} · renovação/vencimento ${a.current_period_end?new Date(a.current_period_end).toLocaleDateString('pt-BR'):'—'}`:'Você ainda não é VIP.';}).catch(()=>{});
  $('#sair').onclick=async()=>{await api('/api/auth/sair',{method:'POST',body:{}}).catch(()=>{});USUARIO=null;ir('/entrar');};
}
async function paginaPromocao() {
  const [c, cat] = await Promise.all([config(), catalogo()]);
  // "Ver todos" abre direto a loja da Nuvemshop (com o desconto da cliente, quando ela tem).
  const loja = cat.lojaComDesconto || (cat.carrinho || '').replace(/\/comprar\/?$/, '') || c.storeUrl;
  if (!cat.conectada || !cat.produtos.length) {
    app.innerHTML = `<h1 class="pagina-titulo">Promoção</h1>
      <div class="vazio" style="margin-top:18px">${I.sacola}<p style="margin:0"><strong>Os cabelos aparecem aqui em breve</strong><br>Enquanto isso, veja tudo na loja.</p>${c.storeUrl ? `<div class="grupo-botoes"><a class="botao botao-rosa" href="${h(c.storeUrl)}" target="_blank" rel="noopener">Ver a loja</a></div>` : ''}</div>`;
    return;
  }
  app.innerHTML = `
    <h1 class="pagina-titulo">Promoção</h1>
    <h2 class="vl-titulo">Mais vendidos</h2>
    ${vitrine(cat, cat.produtos)}
    ${loja ? `<div class="grupo-botoes"><a class="botao botao-rosa" href="${h(loja)}" target="_blank" rel="noopener">Ver todos na loja</a></div>` : ''}`;
}

async function paginaTrocarSenha() {
  const obrigatoria = !!USUARIO.trocarSenha;
  app.innerHTML = `
    <h1 class="pagina-titulo">${obrigatoria ? 'Crie uma senha nova' : 'Trocar minha senha'}</h1>
    <p class="pagina-sub">${obrigatoria ? 'Você entrou com uma senha provisória. Escolha agora a sua senha.' : 'Digite a senha atual e escolha a nova.'}</p>
    <form class="form" id="form-senha" novalidate>
      ${campoSenha('s-atual', obrigatoria ? 'Senha provisória' : 'Senha atual', 'current-password')}
      ${campoSenha('s-nova', 'Nova senha <span class="dica">(mínimo 6 caracteres)</span>', 'new-password')}
      ${campoSenha('s-nova2', 'Repita a nova senha', 'new-password')}
      <p class="erro-form" role="alert"></p>
      <button class="botao botao-rosa" type="submit">Salvar senha</button>
    </form>`;
  const f = $('#form-senha');
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const erro = $('.erro-form', f); erro.textContent = '';
    if (f['s-nova'].value.length < 6) { erro.textContent = 'A nova senha precisa ter pelo menos 6 caracteres.'; return; }
    if (f['s-nova'].value !== f['s-nova2'].value) { erro.textContent = 'As duas senhas não são iguais.'; return; }
    const btn = $('button[type=submit]', f); btn.disabled = true;
    try {
      await api('/api/clientes/senha', { method: 'POST', body: { atual: f['s-atual'].value, nova: f['s-nova'].value } });
      USUARIO.trocarSenha = false;
      toast('Senha salva!');
      ir(obrigatoria ? '/' : '/conta');
    } catch (err) { erro.textContent = err.message; btn.disabled = false; }
  });
}

// ───────────── Navegação ─────────────
const MENU = [
  ['/', 'Início', I.inicio], ['/promocao', 'Ofertas', I.etiqueta], ['/vip', 'Clube VIP', I.coroa],
  ['/suporte', 'Suporte', I.suporte], ['/conta', 'Perfil', I.pessoa],
];

const ROTAS = [
  [/^\/$/, paginaInicio, 'Jessica Hair Club'],
  [/^\/promocao\/?$/, paginaPromocao, 'Promoção'],
  [/^\/sorteios\/?$/, paginaSorteios, 'Sorteios exclusivos'],
  [/^\/manual\/?$/, paginaManual, 'Manual de cuidados'],
  [/^\/manual\/([\w-]+)\/?$/, paginaCategoria],
  [/^\/manual\/([\w-]+)\/([\w-]+)\/?$/, paginaArtigo],
  [/^\/suporte\/?$/, paginaSuporte, 'Suporte'],
  [/^\/rastreio\/?$/, paginaRastreio, 'Rastrear pedido'],
  [/^\/catalogo\/?$/, paginaCatalogo, 'Catálogo de produtos'],
  [/^\/lancamentos\/?$/, paginaLancamentos, 'Lançamentos'],
  [/^\/favoritos\/?$/, paginaFavoritos, 'Favoritos'],
  [/^\/cupons\/?$/, paginaCupons, 'Cupons de desconto'],
  [/^\/carrinho\/?$/, paginaCarrinho, 'Carrinho'],
  [/^\/indicar\/?$/, paginaIndicar, 'Indique e ganhe'],
  [/^\/produto\/\d+\/?$/, paginaProduto, 'Produto'],
  [/^\/pedidos\/?$/, paginaPedidos, 'Meus pedidos'],
  [/^\/notificacoes\/?$/, paginaNotificacoes, 'Notificações'],
  [/^\/perguntas\/?$/, paginaPerguntas, 'Perguntas frequentes'],
  [/^\/beneficios\/?$/, paginaBeneficios, 'Benefícios VIP'],
  [/^\/beneficios\/([a-z0-9-]+)\/?$/, paginaBeneficio, 'Benefícios VIP'],
  [/^\/vip\/?$/, paginaVip, 'Jessica Hair VIP'],
  [/^\/instalar\/?$/, paginaInstalar, 'Instalar aplicativo'],
  [/^\/entrar\/?$/, paginaEntrar, 'Entrar', true],
  [/^\/cadastro\/?$/, paginaCadastro, 'Criar cadastro', true],
  [/^\/conta\/?$/, paginaConta, 'Minha conta'],
  [/^\/conta\/senha\/?$/, paginaTrocarSenha, 'Trocar senha'],
  [/^\/privacidade\/?$/, () => paginaLegal('privacidade'), 'Política de privacidade', true],
  [/^\/termos\/?$/, () => paginaLegal('termos'), 'Termos de uso', true],
];

function desenharMenu(path) {
  $('#menu').innerHTML = MENU.map(([href, nome, icone]) => {
    const ativo = href === '/' ? path === '/' : path.startsWith(href) || (href === '/vip' && path.startsWith('/beneficios'));
    return `<a href="${href}" ${ativo ? 'aria-current="page"' : ''} ${href === '/vip' ? 'class="menu-vip"' : ''}>${icone}<span>${nome}</span></a>`;
  }).join('');
}


function barraInstalar(path){
 document.querySelector('.barra-instalar')?.remove();
 document.body.classList.remove('com-barra-instalar');
 if(!['/','/promocao','/vip','/suporte','/rastreio'].includes(path)) return;
 let jaBaixou=false; try{jaBaixou=!!localStorage.getItem('jh-baixou');}catch{}
 const notifOk=('Notification' in window)&&Notification.permission==='granted';
 let titulo,desc,botao,icone,acao;
 if(!instalado()&&!jaBaixou){
   if(path==='/rastreio'){titulo='Receba avisos do seu pedido';desc='Instale o app grátis e ative as notificações para acompanhar sua entrega.';icone=I.sino;}
   else{titulo='Instale nosso app grátis';desc='Tenha a Jessica Hair sempre à mão.';icone=I.celular||I.sino;}
   botao='Instalar';acao='instalar';
 } else if(!notifOk){
   titulo='Ative suas notificações';desc='Receba avisos sobre seus pedidos e novidades da Jessica Hair.';botao='Ativar';icone=I.sino;acao='ativar';
 } else return;
 const el=document.createElement('div');el.className='barra-instalar';
 el.innerHTML=`<span class="barra-ic">${icone}</span><span class="barra-txt"><strong>${titulo}</strong><small>${desc}</small></span><button type="button">${botao}</button>`;
 el.querySelector('button').onclick=async()=>{
   if(acao==='ativar'){await ativarNotificacoes();barraInstalar(path);return;}
   if(pedidoInstalacao){pedidoInstalacao.prompt();const r=await pedidoInstalacao.userChoice.catch(()=>null);pedidoInstalacao=null;if(r?.outcome==='accepted')toast('Instalando! Depois abra pelo ícone e ative as notificações.');}
   else if(ehIphone())mostrarInstalarIphone();
   else ir('/instalar');
 };
 document.body.appendChild(el);document.body.classList.add('com-barra-instalar');
}

async function rotear() {
  const path = location.pathname.replace(/\/+$/, '') || '/';
  document.querySelectorAll('.gaveta-fundo').forEach((g) => g.remove());
  try { await carregarSessao(); }
  catch (err) {
    app.innerHTML = `<div class="vazio" style="margin-top:24px">${I.info}<p><strong>Não foi possível carregar</strong><br>${h(err.message)}</p><div class="grupo-botoes"><button class="botao botao-claro" type="button" id="tentar">Tentar de novo</button></div></div>`;
    $('#tentar').addEventListener('click', rotear);
    return;
  }
  const rota = ROTAS.find(([re]) => re.test(path));
  // Sem cadastro, só as telas de entrar, cadastrar e as páginas legais abrem.
  if (!USUARIO && !(rota && rota[3])) {
    history.replaceState(null, '', path === '/' ? '/entrar' : `/entrar?volta=${encodeURIComponent(path + location.search)}`);
    return rotear();
  }
  if (USUARIO?.trocarSenha && path !== '/conta/senha' && !(rota && rota[3])) { history.replaceState(null, '', '/conta/senha'); return rotear(); }
  document.body.classList.toggle('sem-login', !USUARIO);
  // Largura da tela no computador: início e listas de produtos usam a tela larga; o resto fica centralizado.
  document.body.dataset.tela = path === '/' ? 'inicio' : /^\/(catalogo|lancamentos|favoritos)$/.test(path) ? 'lista' : 'pagina';
  $('#conta').hidden = !USUARIO;
  $('#conta').toggleAttribute('aria-current', path.startsWith('/conta'));
  if (USUARIO) await souVip();
  desenharMenu(path); barraInstalar(path);
  const voltar = $('#voltar');
  voltar.hidden = path === '/' || (!USUARIO && /^\/(entrar|cadastro)$/.test(path));
  if (rota) {
    const [re, fn, titulo] = rota;
    const m = re.exec(path);
    document.title = titulo ? (titulo === 'Jessica Hair Club' ? titulo : `${titulo} · Jessica Hair Club`) : 'Jessica Hair Club';
    if (USUARIO && titulo) api('/api/app/acesso', { method: 'POST', body: { tela: titulo, caminho: path } }).catch(() => {});
    app.innerHTML = '<div class="esqueleto" role="status" aria-label="Carregando"><i class="sk sk-titulo"></i><i class="sk sk-linha"></i><i class="sk sk-linha curta"></i><i class="sk sk-cartao"></i><div class="sk-dupla"><i class="sk sk-quadro"></i><i class="sk sk-quadro"></i></div><i class="sk sk-cartao"></i></div>';
    try {
      await fn(...m.slice(1).map(decodeURIComponent));
      const chamada = CHAMADAS[path];
      if (chamada && USUARIO && !(await souVip())) {
        const html = chamadaVip(await config(), ...chamada);
        if (path === '/catalogo') app.querySelector('.pagina-sub')?.insertAdjacentHTML('afterend', html);
        else app.querySelector('.h-rodape, footer') ? app.querySelector('.h-rodape, footer').insertAdjacentHTML('beforebegin', html) : app.insertAdjacentHTML('beforeend', html);
      }
    }
    catch (err) {
      if (err.status === 401) return;
      app.innerHTML = `<div class="vazio" style="margin-top:24px">${I.info}<p><strong>${err.status === 404 ? 'Página não encontrada' : 'Não foi possível carregar'}</strong><br>${h(err.status === 404 ? 'Este conteúdo não está disponível.' : err.message)}</p><div class="grupo-botoes"><a class="botao botao-claro" href="/">Voltar ao início</a></div></div>`;
    }
    return;
  }
  app.innerHTML = `<div class="vazio" style="margin-top:24px">${I.info}<p><strong>Página não encontrada</strong></p><div class="grupo-botoes"><a class="botao botao-claro" href="/">Voltar ao início</a></div></div>`;
}

// Seções aparecem com suavidade ao rolar (desligado para quem pede menos movimento).
const revelar = 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches
  ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visivel'); revelar.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' })
  : null;
function prepararRevelar() {
  if (!revelar) return;
  app.querySelectorAll('.r-titulo, .r-categorias, .r-vantagens, .r-banner').forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) return; // o que já está na tela não pisca
    el.classList.add('revelar'); revelar.observe(el);
  });
}

function ir(url) {
  history.pushState(null, '', url);
  app.scrollTo(0, 0);
  rotear().then(() => { prepararRevelar(); app.focus({ preventScroll: true }); });
}

document.addEventListener('click', (e) => {
  const fav = e.target.closest('[data-fav]');
  if (fav) {
    const ligado = fav.getAttribute('aria-pressed') === 'true';
    fav.setAttribute('aria-pressed', String(!ligado));
    fav.setAttribute('aria-label', ligado ? 'Salvar nos favoritos' : 'Tirar dos favoritos');
    api(`/api/favoritos/${fav.dataset.fav}`, { method: ligado ? 'DELETE' : 'POST' })
      .then(() => toast(ligado ? 'Tirado dos favoritos' : 'Salvo nos favoritos'))
      .catch((err) => { fav.setAttribute('aria-pressed', String(ligado)); toast(err.message); });
    return;
  }
  const copiar = e.target.closest('[data-copiar]');
  if (copiar) { navigator.clipboard?.writeText(copiar.dataset.copiar).then(() => toast('Código copiado!')).catch(() => toast(copiar.dataset.copiar)); return; }
  const rolar = e.target.closest('[data-rolar]');
  if (rolar) { document.getElementById(rolar.dataset.rolar)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  const benef = e.target.closest('[data-beneficio]');
  if (benef) { ir('/beneficios/' + ({ indicacao: 'influencer', sorteio: 'sorteios', ofertas: 'descontos', fidelidade: 'fidelidade' }[benef.dataset.beneficio] || '')); return; }
  const a = e.target.closest('a[href]');
  if (!a || a.target || a.hasAttribute('download') || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || url.pathname.startsWith('/midia/') || url.pathname.startsWith('/admin')) return;
  e.preventDefault();
  if (url.pathname + url.search !== location.pathname + location.search) ir(url.pathname + url.search);
});
window.addEventListener('popstate', () => rotear().then(prepararRevelar));
$('#voltar').innerHTML = I.voltar;
$('#conta').innerHTML = I.pessoa;
$('#voltar').addEventListener('click', () => (history.length > 1 ? history.back() : ir('/')));

const atualizarConexao = () => { $('#offline').hidden = navigator.onLine; };
window.addEventListener('online', atualizarConexao);
window.addEventListener('offline', atualizarConexao);
atualizarConexao();

if ('serviceWorker' in navigator) {
  // Quando uma versão nova do app assume, recarrega uma vez para a cliente ver a atualização sem precisar fechar o app.
  const jaTinhaControle = !!navigator.serviceWorker.controller;
  let recarregou = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (recarregou || !jaTinhaControle) return;
    recarregou = true;
    location.reload();
  });
  let registroSW = null;
  const atualizarSW = () => { registroSW?.update().catch(() => {}); };
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
    .then((reg) => { registroSW = reg; return reg.update(); })
    .catch(() => {}));
  // App retomado (PWA reaberto do segundo plano) tambem procura versao nova.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') atualizarSW(); });
  window.addEventListener('pageshow', atualizarSW);
}

// Sem tela de abertura: o app abre direto na primeira página.
rotear().then(() => prepararRevelar());
registrarInstalado();
if (pushSuportado() && Notification.permission === 'granted') assinarPush().catch(() => {});
