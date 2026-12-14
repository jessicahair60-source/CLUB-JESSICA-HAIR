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
  let res;
  try { res = await fetch(path, init); } catch { throw new Error('Sem conexão com a internet. Confira e tente de novo.'); }
  const data = await res.json().catch(() => ({}));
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
  [icoPorcento, 'Descontos exclusivos', 'Compre seus cabelos favoritos pagando menos.', '/beneficios/descontos'],
  [I.selo, 'Cartão fidelidade', `Acumule selos nas suas compras e ganhe ${pct}% de desconto ao completar seu cartão.`, '/beneficios/fidelidade'],
  [I.presente, 'Sorteios mensais', 'Tenha a chance de ganhar cabelos incríveis nas campanhas do Clube VIP.', '/beneficios/sorteios'],
  [I.pessoas, 'Seja influencer Jessica Hair', 'Indique nossos cabelos e ganhe comissões pelas vendas confirmadas através das suas indicações.', '/beneficios/influencer'],
  [I.carteira, 'Carteira digital', 'Acompanhe suas comissões e solicite seu resgate via Pix.', '/beneficios/carteira'],
  [I.etiqueta, 'Cupons exclusivos', 'Receba cupons e condições especiais para assinantes.', '/beneficios/cupons'],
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
  const vip = !!meu.vip;
  const [ind, ban] = await Promise.all([
    vip ? api('/api/indicacao').catch(() => null) : null,
    api('/api/banners').catch(() => ({ banners: [] })),
  ]);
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
  const instalar = instalado() ? '' : `
    <a class="pm-instalar" href="/instalar" id="pm-instalar">
      <span class="pm-ic">${icoCelular}</span>
      <span class="pm-instalar-txt"><strong>Instale o aplicativo</strong><small>Pra receber nossos avisos.</small></span>
      <span class="pm-instalar-btn">Instalar aplicativo</span>
    </a>`;
  const item = (ic, t, d, href, extra = '') => `<a class="pm-item" href="${href}"><span class="pm-ic pm-ic-ouro">${ic}</span><span class="pm-txt"><strong>${t}</strong><small>${d}</small></span>${extra}<span class="pm-seta">${I.seta}</span></a>`;

  const corpo = vip ? `
    ${carrossel}
    <section class="pm-painel">
      <div class="pm-painel-topo"><span class="pm-selo">${coroaCheia} Membro VIP</span><a href="/beneficios">Meus benefícios ${I.seta}</a></div>
      <div class="pm-painel-dados">
        <a href="/indicar"><small>Saldo na carteira</small><b>${h(brl(ind?.saldoCentavos || 0))}</b></a>
        <a href="/indicar"><small>Minhas indicações</small><b>${(ind?.amigas || []).length}</b></a>
      </div>
      <div class="pm-fid">
        <div class="pm-fid-topo"><span>Cartão fidelidade</span>${fidBreve(c) || `<b>${selos} de ${n} kits</b>`}</div>
        <div class="pm-coroas" aria-label="${selos} de ${n} kits">${Array.from({ length: n }, (_, i) => `<span class="${i < selos ? 'cheio' : ''}">${coroaCheia}</span>`).join('')}</div>
        ${c.fidelidadeAtiva === false ? '' : `<p>${selos >= n ? `Cartão completo! ${pct}% de desconto liberado.` : `Faltam ${n - selos} pra ganhar ${pct}% de desconto.`}</p>`}
      </div>
    </section>
    <section class="pm-bloco">
      <h2 class="pm-h2">Minhas vantagens</h2>
      <div class="pm-lista">
        ${item(I.pessoas, 'Indique e ganhe dinheiro', 'Receba R$ 10 por cada amiga que comprar.', '/beneficios/influencer')}
        ${item(I.carteira, 'Carteira digital', 'Acompanhe suas comissões e resgate seu saldo via Pix, sem valor mínimo de saque.', '/beneficios/carteira')}
        ${item(I.etiqueta, 'Cupons', 'Seus cupons VIP.', '/beneficios/cupons')}
        ${item(I.coroa, 'Ofertas VIP', 'Tenha acesso a preços diferenciados e promoções exclusivas para assinantes.', '/beneficios/descontos')}
        ${item(I.presente, 'Sorteios exclusivos', 'Concorra a cabelos e prêmios especiais.', '/beneficios/sorteios', '<em class="pm-breve">Em breve</em>')}
      </div>
    </section>
    ${rapido}` : `
    ${carrossel}
    ${rapido}
    <section class="pm-bloco">
      <h2 class="pm-h2">Vantagens VIP</h2>
      <div class="pm-lista">
        ${item(I.pessoas, 'Seja Influencer Jessica Hair', 'Ganhe R$ 10 por pedido realizado através da sua indicação. Com apenas duas indicações que viram compras, você já paga sua assinatura e ainda ganha dinheiro.', '/beneficios/influencer')}
        ${item(I.carteira, 'Carteira digital', 'Acompanhe suas comissões e resgate seu saldo via Pix, sem valor mínimo de saque.', '/beneficios/carteira')}
        ${item(I.selo, 'Cartão fidelidade', `Cada pedido vale uma coroinha! Complete ${n} coroinhas e ganhe ${pct}% de desconto.`, '/beneficios/fidelidade', fidBreve(c))}
        ${item(icoPorcento, 'Descontos exclusivos', 'Ganhe R$ 10 de desconto em cada pedido de cabelo, sem limite de compras por mês.', '/beneficios/descontos')}
        ${item(I.etiqueta, 'Cupons exclusivos', 'Aproveite cupons especiais para economizar ainda mais nas suas compras.', '/beneficios/cupons')}
        ${item(I.coroa, 'Ofertas VIP', 'Tenha acesso a preços diferenciados e promoções exclusivas para assinantes.', '/beneficios/descontos')}
        ${item(I.presente, 'Sorteios mensais', 'Todo mês, concorra a um cabelo lindo da Jessica Hair. Sorteio exclusivo para membros VIP com assinatura ativa.', '/beneficios/sorteios', '<em class="pm-breve">Em breve</em>')}
      </div>
      ${blocoConversao(c)}
    </section>`;

  app.innerHTML = `
    <header class="rx-topo pm-topo">
      <a class="rx-ic" href="/conta" aria-label="Meu perfil">${I.pessoa}</a>
      <a class="logo" href="/" aria-label="Jessica Hair Club, início"><span class="nome">Jessica Hair</span><span class="club">CLUB</span></a>
      <a class="rx-ic" href="/pedidos" aria-label="Notificações">${I.sino}</a>
    </header>
    <section class="pm-ola">
      <h1>Olá, ${primeiroNome}!</h1>
      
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
      <section class="bf-bloco">
        <h2>Como funciona?</h2>
        <div class="bf-cartao" aria-label="${pts} de ${n} pontos">
          <div class="bf-cartao-topo"><span>Cartão fidelidade</span>${emBreve ? '<em class="bf-breve">Em breve</em>' : `<b>${pts} de ${n} pontos</b>`}</div>
          <div class="bf-coroas">${Array.from({ length: n }, (_, i) => `<span class="${i < pts ? 'cheio' : ''}">${coroaCheia}</span>`).join('')}</div>
          ${emBreve ? '' : `<p>${pts >= n ? 'Cartão completo!' : `Faltam ${n - pts} ${n - pts === 1 ? 'ponto' : 'pontos'}.`}</p>`}
        </div>
      </section>`;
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
  const preco = c.vipPriceCents || 1490, desc = c.vipDiscountCents || 1000, com = c.referralCommissionCents || 1000;
  const meta = c.raffleGoal || 50, assinantes = c.vipAssinantes || 0, faltam = Math.max(meta - assinantes, 0);
  return `<section class="pm-bloco conv-bloco">
    <h2 class="pm-h2">A assinatura que se paga</h2>
    <div class="conv-conta">
      <p><strong>${h(brl(desc))}</strong><span>de desconto em cada cabelo</span></p>
      <p><strong>${h(brl(com))}</strong><span>por amiga que comprar pelo seu link</span></p>
      <p><strong>${h(brl(preco))}/mês</strong><span>indicando 2 amigas, já sobra dinheiro</span></p>
    </div>
    <div class="conv-travado">
      <p><strong>Entre hoje por apenas ${h(brl(preco))}/mês.</strong> Indicando 2 amigas você já recebe ${h(brl(com * 2))} — a assinatura se paga e ainda sobra dinheiro.</p>
      <p>Com <strong>todos os benefícios</strong> acima.</p>
    </div>
    <a class="pm-btn" href="${h(c.checkoutUrl || '/vip')}" target="_blank" rel="noopener">Entrar hoje por ${h(brl(preco))}/mês</a>
    <p class="conv-nota">Cancele quando quiser. Use o <strong>mesmo WhatsApp</strong> do aplicativo.</p>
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
  const [c, vip, meu, vitrineVip, regra] = await Promise.all([config(), souVip(), api('/api/clube/meu').catch(() => ({ selos: 0, selosNecessarios: 10 })), api('/api/vitrine-vip').catch(() => ({ produto: null })),
    api('/api/beneficios/assinatura').then((r) => r.beneficio).catch(() => null)]);
  const preco = h(brl(c.vipPriceCents || 1490));
  const desc = c.vipDiscountCents || 1000, kits = c.vipKitsPorMes ?? 2, com = c.referralCommissionCents || 1000;
  const normal = 17999, comVip = normal - desc;
  const n = meu.selosNecessarios || c.loyaltyStampsRequired || 10;
  const pct = c.loyaltyDiscountPercent || 50;
  const selos = vip ? Math.min(meu.selos || 0, n) : 3;
  const umaPaga = desc > (c.vipPriceCents || 1490);
  const destaque = umaPaga
    ? 'Com apenas uma compra com esse desconto, você já economiza mais do que o valor da mensalidade.'
    : desc * kits > (c.vipPriceCents || 1490)
      ? `Comprando ${kits} kits no mês com esse desconto, você já economiza mais do que o valor da mensalidade.`
      : '';
  const BEN = VANTAGENS_VIP(pct);
  const B = blocosVip(c, vip, meu, '#vip-assinar', vitrineVip.produto);
  const GRATIS = GRATUITOS;
  // Permissões reais: cupom do app vale para todas; comissão por indicação, carteira e selos só para VIP.
  const COMPARA = [
    ['Suporte ao cliente', true], ['Manual de cuidados', true], ['Rastreamento de pedidos', true],
    ...BEN.map(([, t]) => [t + (t === 'Sorteios mensais' ? ' (em breve)' : ''), false]),
  ];

  // Já é VIP: nada de vender de novo. Mostra "Você é VIP" e as missões pra aproveitar.
  if (vip) {
    const nome = (USUARIO?.name || '').split(' ')[0];
    const missoes = [
      [I.pessoas, 'Compartilhe e ganhe', `Mande seu link pras amigas e ganhe ${h(brl(com))} por cada cabelo que elas comprarem.`, '/indicar'],
      [icoPorcento, 'Compre com seu desconto', `Seu desconto VIP de ${h(brl(desc))} já entra sozinho no catálogo.`, '/catalogo'],
      [I.selo, 'Complete seu cartão fidelidade', `Você tem ${selos} de ${n} selos. Completando, o próximo cabelo sai com ${pct}% OFF.`, '/beneficios/fidelidade'],
      [I.etiqueta, 'Use seus cupons', 'Veja os cupons que estão esperando por você.', '/cupons'],
      [I.carteira, 'Confira sua carteira', 'Veja seu saldo de comissões e saque por Pix.', '/beneficios/carteira'],
      [I.presente, 'Sorteios mensais', 'Em breve: concorra a cabelos da Jessica Hair todo mês.', '/beneficios/sorteios'],
      [I.caminhao, 'Acompanhe seu pedido', 'Coloque o código e a gente te avisa quando andar.', '/rastreio'],
      [I.livro, 'Cuide do seu cabelo', 'Manual completo pra seu cabelo durar muito mais.', '/manual'],
    ];
    app.innerHTML = `
    <section class="jc-bloco" style="text-align:center">
      <span class="jv-ben-ic" style="margin:0 auto">${I.coroa}</span>
      <h1 class="jc-h2" style="margin-top:10px">Você é VIP${nome ? ', ' + h(nome) : ''}! 👑</h1>
      <p class="jc-desc">Aproveite tudo que o Clube preparou pra você. É só tocar e fazer:</p>
    </section>
    <section class="jc-bloco">
      <h2 class="jc-h2">Suas missões no Clube</h2>
      <nav class="jv-gratis" aria-label="Missões VIP">
        ${missoes.map(([ic, t, d, href]) => `<a href="${href}"><span class="jv-g-ic">${ic}</span><span><strong>${t}</strong><small>${d}</small></span><span class="jv-seta">${I.seta}</span></a>`).join('')}
      </nav>
    </section>
    ${B.fidelidade}`;
    return;
  }
  const sim = `<span class="jv-sim" aria-label="Incluído">${I.check}</span>`;
  const nao = '<span class="jv-nao" aria-label="Não incluído">—</span>';
  app.innerHTML = `
    <section class="jv-hero">
      <a class="jv-banner" href="${h(c.checkoutUrl || '/vip')}" target="_blank" rel="noopener" aria-label="Clube VIP Jessica Hair por apenas ${preco} por mês. Quero ser VIP">
        <img src="/inicio/banner-seja-vip.webp" width="1080" height="1182" alt="" fetchpriority="high" decoding="async">
      </a>
    </section>

    ${blocoConversao(c)}

    <section class="jc-bloco">
      <h2 class="jc-h2">Tudo que você ganha sendo VIP</h2>
      <nav class="jv-gratis" aria-label="Benefícios VIP">
        ${BEN.map(([ic, t, d, href]) => `<a href="${href}"><span class="jv-g-ic">${ic}</span><span><strong>${t}</strong><small>${d}</small></span><span class="jv-seta">${I.seta}</span></a>`).join('')}
      </nav>
    </section>

    <section class="jc-bloco">
      <h2 class="jc-h2">Dúvidas sobre o clube</h2>
    <div class="faq">
      <details class="faq-item"><summary>Posso cancelar quando quiser?</summary><div class="faq-resposta"><p>Pode. Você cancela quando quiser e as vantagens valem até o fim do mês já pago.</p></div></details>
      <details class="faq-item"><summary>Como uso o desconto?</summary><div class="faq-resposta"><p>No catálogo do app, toque no produto. Ele abre na loja já com o seu desconto VIP de ${h(brl(desc))}${kits ? `, em até ${kits} kits por mês` : ''}.</p></div></details>
      <details class="faq-item"><summary>Como recebo o dinheiro das indicações?</summary><div class="faq-resposta"><p>Você manda seu link para as amigas. A cada cabelo que elas comprarem, você ganha ${h(brl(com))}. Depois do prazo de troca, o valor fica disponível e você saca por Pix.</p></div></details>
    </div>
    </section>
    ${regra ? `
    <section class="jc-bloco">
      <details class="bf-regulamento"><summary>${h(regra.titulo)} ${I.seta}</summary>
        <ul>${regra.regulamento.map((l) => `<li>${h(l)}</li>`).join('')}</ul>
        ${regra.descricao.length ? `<div class="bf-cancelar">${regra.descricao.map((p) => `<p>${h(p)}</p>`).join('')}</div>` : ''}
      </details>
    </section>` : ''}`;
  const alvo = $('#vip-acao');
  if (!alvo) return;
  if (vip) {
    alvo.innerHTML = `<a class="jc-btn jc-btn-vip" href="/catalogo">Comprar com desconto</a>`;
    return;
  }
  if (c.subscriptionsOpen) {
    alvo.innerHTML = `<a class="jc-btn jc-btn-vip" href="${h(c.checkoutUrl || '/vip')}" target="_blank" rel="noopener">Quero fazer parte do clube</a><p style="text-align:center;color:#8C3A68;margin:10px 0 0">Na hora de finalizar o pagamento da sua assinatura, coloque o <b>mesmo WhatsApp</b> que você usa para entrar no aplicativo. É por ele que seu VIP libera automaticamente.</p>`;
    return;
  }
  alvo.innerHTML = `
    <form class="form jv-form" id="form-interesse" novalidate>
      <p class="jv-form-aviso"><strong>As assinaturas abrem em breve.</strong> Deixe seu WhatsApp e avisamos você assim que o clube abrir.</p>
      <div class="campo"><label for="i-nome">Seu nome</label><input id="i-nome" name="nome" type="text" autocomplete="name" required maxlength="120" value="${h(USUARIO?.name || '')}"></div>
      <div class="campo"><label for="i-zap">WhatsApp com DDD</label><input id="i-zap" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel" placeholder="(11) 98765-4321" required value="${h(fone(USUARIO?.whatsapp || ''))}"></div>
      <label class="aceite"><input type="checkbox" name="aceite" required> <span>Aceito receber o aviso da Jessica Hair no WhatsApp. Veja a <a href="/privacidade">política de privacidade</a>.</span></label>
      <p class="erro-form" role="alert"></p>
      <button class="jc-btn jc-btn-vip" type="submit">Quero fazer parte do clube</button>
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
// ───── Desenhos do passo a passo do manual ─────
const desenho = (d) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const R = 'fill="#FBD3E4"', O = 'fill="#F6DFA4"';
const ILUSTRA = {
  shampoo: desenho(`<path d="M20 8h8M24 8v5M21 13h6v4h-6z" ${O}/><path d="M17 17h14a2 2 0 0 1 2 2v19a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4V19a2 2 0 0 1 2-2z" ${R}/><path d="M19 26h10M19 31h7"/><circle cx="36" cy="11" r="2.5"/><circle cx="40" cy="18" r="1.8"/>`),
  condicionador: desenho(`<path d="M18 6h12v6H18z" ${O}/><path d="M16 12h16l-2 28a3 3 0 0 1-3 2h-6a3 3 0 0 1-3-2z" ${R}/><path d="M20 22h8M21 27h6"/>`),
  toalha: desenho(`<path d="M8 14h32v20H8z" ${R}/><path d="M8 20h32M8 28h32"/><path d="M14 34v6M22 34v6M30 34v6M36 34v6" stroke-width="1.6"/>`),
  escova: desenho(`<rect x="13" y="5" width="22" height="24" rx="11" ${R}/><path d="M24 29v14"/><path d="M21 33h6v10h-6z" ${O}/><g stroke-width="2.4"><path d="M19 12v.1M24 10v.1M29 12v.1M18 17v.1M24 16v.1M30 17v.1M19 22v.1M24 22v.1M29 22v.1"/></g>`),
  pente: desenho(`<path d="M6 16h36v8H6z" ${O}/><path d="M10 24v14M15 24v14M20 24v14M25 24v14M30 24v14M35 24v10M39 24v8"/>`),
  chapinha: desenho(`<path d="M8 38 30 10l4 3-20 28z" ${R}/><path d="M14 41 36 14l4 3-20 27z" ${O}/><path d="M33 9l3-4M39 16l4-2"/>`),
  babyliss: desenho(`<path d="M10 38l6-6" stroke-width="4"/><rect x="17" y="12" width="9" height="22" rx="4.5" transform="rotate(45 21.5 23)" ${R}/><path d="M28 8c4 0 6 3 4 6s-6 3-4 7 6 3 4 7" stroke-width="1.8"/>`),
  secador: desenho(`<path d="M8 16a10 10 0 0 1 10-8h14v16H18A10 10 0 0 1 8 16z" ${R}/><circle cx="18" cy="16" r="4"/><path d="M32 10l6-2v16l-6-2"/><path d="M22 24l-2 16h6l2-16" ${O}/><path d="M42 12h3M42 16h4M42 20h3"/>`),
  creme: desenho(`<path d="M10 22h28v14a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z" ${R}/><path d="M9 18h30v4H9z" ${O}/><path d="M18 18c0-5 3-8 6-8s4 2 3 4-4 1-3 4"/><path d="M17 30h14"/>`),
  borrifador: desenho(`<path d="M16 20h14v18a4 4 0 0 1-4 4h-6a4 4 0 0 1-4-4z" ${R}/><path d="M19 12h9l4 4h-6v4h-6z" ${O}/><path d="M36 10l4-2M36 15h5M36 20l4 2" stroke-width="1.8"/>`),
  lua: desenho(`<path d="M30 8a14 14 0 1 0 10 22A12 12 0 0 1 30 8z" ${O}/><path d="M12 10v4M10 12h4M38 6v3M36.5 7.5h3" stroke-width="1.8"/>`),
  dedos: desenho(`<path d="M16 26V12a3 3 0 0 1 6 0v10M22 20v-6a3 3 0 0 1 6 0v8M28 20a3 3 0 0 1 6 0v8c0 8-5 14-12 14-5 0-8-3-10-7l-4-7a3 3 0 0 1 5-3l3 4" ${R}/>`),
  termometro: desenho(`<path d="M20 30V10a4 4 0 0 1 8 0v20a8 8 0 1 1-8 0z" ${R}/><circle cx="24" cy="36" r="4" fill="#B5005A" stroke="none"/><path d="M24 34V18"/><path d="M32 12h6M32 18h4M32 24h6"/>`),
  tesoura: desenho(`<circle cx="14" cy="34" r="5" ${R}/><circle cx="26" cy="38" r="5" ${R}/><path d="M17 30 32 8M23 34 36 14"/><path d="M34 26l10 10M44 26 34 36" stroke="#B5005A" stroke-width="3"/>`),
  chuveiro: desenho(`<path d="M10 40V14a8 8 0 0 1 16 0" /><path d="M20 14h12l2 6H18z" ${O}/><path d="M22 26l-1 4M27 26v5M32 26l1 4M24 34l-1 4M30 34l1 4" stroke="#B5005A"/>`),
  relogio: desenho(`<circle cx="24" cy="26" r="15" ${R}/><path d="M24 17v9l6 4"/><path d="M20 6h8M24 6v5"/>`),
  oleo: desenho(`<path d="M20 6h8v6h-8z" ${O}/><path d="M18 12h12l2 6v18a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4V18z" ${O}/><path d="M24 22c-3 4-4 6-4 8a4 4 0 0 0 8 0c0-2-1-4-4-8z" fill="#fff"/>`),
  proibido: desenho(`<circle cx="24" cy="24" r="16" ${R}/><path d="M13 13l22 22" stroke="#B5005A" stroke-width="3"/>`),
  presilha: desenho(`<circle cx="24" cy="24" r="15" ${R}/><path d="M24 9v30M9 24h30" stroke-dasharray="3 3"/><path d="M14 12l4 4M34 12l-4 4" stroke="#B5005A" stroke-width="3"/>`),
  coque: desenho(`<circle cx="24" cy="14" r="8" ${O}/><path d="M14 46c0-12 4-22 10-22s10 10 10 22" ${R}/><path d="M18 20c2 2 4 3 6 3s4-1 6-3"/><path d="M20 10c2 2 6 2 8 0M18 15c3 2 9 2 12 0" stroke-width="1.6"/>`),
  coracao: desenho(`<path d="M24 40S8 30 8 18a8 8 0 0 1 16-2 8 8 0 0 1 16 2c0 12-16 22-16 22z" ${R}/>`),
  check: desenho(`<circle cx="24" cy="24" r="16" ${O}/><path d="M16 24l6 6 11-12" stroke-width="3"/>`),
  onda: desenho(`<path d="M4 30c4-4 8-4 12 0s8 4 12 0 8-4 12 0 4 2 4 2v10H4z" ${R}/><path d="M4 20c4-4 8-4 12 0s8 4 12 0 8-4 12 0"/><circle cx="36" cy="9" r="4" ${O}/>`),
};
const passoComDesenho = (e) => `<li>${ILUSTRA[e.desenho] ? `<span class="desenho">${ILUSTRA[e.desenho]}</span>` : '<span class="desenho"></span>'}<span>${h(e.texto)}</span></li>`;
// Agrupa "## Etapa" + passos em blocos com título.
function guiaEmEtapas(lista) {
  const blocos = [];
  for (const e of lista) {
    if (e.secao) blocos.push({ titulo: e.secao, itens: [] });
    else { if (!blocos.length) blocos.push({ titulo: '', itens: [] }); blocos.at(-1).itens.push(e); }
  }
  return blocos.map((b, i) => `${b.titulo ? `<h3 class="etapa-titulo"><span>${i + 1}</span>${h(b.titulo)}</h3>` : ''}<ul class="etapas">${b.itens.map((e) => (e.desenho === 'nota' ? `<li class="nota">${h(e.texto)}</li>` : passoComDesenho(e))).join('')}</ul>`).join('');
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

async function paginaSuporte() {
  const [c, vip] = await Promise.all([config(), souVip()]);
  const zap = c.whatsapp || '';
  app.innerHTML = `
    <h1 class="pagina-titulo">Suporte</h1>
    <img class="bf-banner" src="/inicio/banners/suporte.webp" width="1200" height="600" fetchpriority="high" decoding="async"
      alt="Suporte Jessica Hair Club. Precisou de ajuda? Fale com a nossa equipe de suporte: tire suas dúvidas, acompanhe seu pedido e receba orientações.">
    <nav class="pm-rapido sup-rapido" aria-label="Atalhos do suporte">
      <a href="/perguntas"><span class="pm-ic">${I.info}</span><strong>Dúvidas</strong></a>
      <a href="/rastreio"><span class="pm-ic">${I.caminhao}</span><strong>Rastrear pedido</strong></a>
    </nav>
    <h2 class="pd-h2" style="margin-top:26px">Abrir um chamado</h2>
    <p class="pd-sub">Área para a cliente abrir o seu chamado.</p>
    ${zap ? `
    <form class="pd-chamado" id="form-chamado" novalidate>
      <label for="ch-msg">Escreva o que você precisa</label>
      <textarea id="ch-msg" rows="6" maxlength="1500" placeholder="Ex.: Meu pedido ainda não chegou, código AB123456789BR."></textarea>
      <p class="erro-form" role="alert"></p>
      <button class="pd-btn" type="submit">${I.whatsapp || I.suporte} Enviar no Zap</button>
      <small>Abre o WhatsApp da Jessica Hair com a sua mensagem pronta.</small>
    </form>` : '<div class="vazio">O WhatsApp do suporte ainda não foi cadastrado.</div>'}
    <div class="aviso" role="note" style="margin-top:18px">${I.relogio}<span>Nosso prazo de resposta para suporte é de até ${h(c.supportResponseHours)} horas. Para agilizar o atendimento, não respondemos mensagens de áudio.</span></div>`;
  const f = $('#form-chamado');
  f?.addEventListener('submit', (e) => {
    e.preventDefault();
    const msg = f['ch-msg'].value.trim();
    const erro = $('.erro-form', f);
    if (!msg) { erro.textContent = 'Escreva o que você precisa antes de enviar.'; f['ch-msg'].focus(); return; }
    erro.textContent = '';
    const quem = `${vip ? 'Sou cliente VIP' : 'Sou cliente'} (${USUARIO?.name || ''}).`;
    window.open(linkZap(zap, `Olá! ${quem}\n\n${msg}`), '_blank', 'noopener');
  });
}

const linkZap = (zap, texto) => `https://wa.me/55${zap}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;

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
      try { localStorage.setItem('jh-ultimo-rastreio', cod); } catch { /* segue sem lembrar */ }
      const categoria = r.categoria || 'desconhecido';
      const detalhe = RT_CATEGORIAS[categoria];
      const [rotuloStatus, iconeStatus] = RT_STATUS[r.status] || RT_STATUS.em_transito;
      // Status não reconhecido: preserva a descrição original como título.
      const rotulo = detalhe?.titulo || r.descricaoAtual || r.eventos[0]?.descricao || rotuloStatus;
      const icone = detalhe?.icone || iconeStatus;
      const mensagens = detalhe
        ? detalhe.mensagem(r.transportadora === 'correios')
        : ['Seu pedido está em acompanhamento. Continue conferindo as atualizações por aqui. 💕'];
      const etapa = Math.min(4, Math.max(0, r.etapa ?? 1));
      const ultima = r.ultimaAtualizacao || r.eventos[0]?.data;
      const eventoAtual = r.eventos[0] || {};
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
        <ol class="linha-tempo">${r.eventos.map((ev, i) => {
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
    <h1 class="pagina-titulo">Indique e ganhe</h1>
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
    <div class="cartao saque" style="margin-top:12px">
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
        <button class="botao botao-rosa" type="submit">Confirmar saque</button>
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

const cartaoInstalarRastreio = () => {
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
  const [ind, meu, c] = await Promise.all([
    api('/api/indicacao').catch(() => ({ vip: false })),
    api('/api/clube/meu').catch(() => ({ vip: false, selos: 0, selosNecessarios: 10 })),
    config(),
  ]);
  const vip = !!(meu.vip || ind.vip);
  const n = meu.selosNecessarios || 10;
  const selos = vip ? Math.min(meu.selos || 0, n) : 0;
  const inicial = h(((USUARIO.name || '?').trim()[0] || '?').toUpperCase());
  app.innerHTML = `
    <h1 class="pagina-titulo">Perfil</h1>
    <div class="pd-perfil">
      <span class="pd-avatar" aria-hidden="true">${inicial}</span>
      <div><strong>${h(USUARIO.name)}</strong><small>${h(fone(USUARIO.whatsapp || '')) || '—'}${vip ? ' · Cliente VIP' : ''}</small></div>
    </div>
    <div class="pd-duo">
      <a class="pd-card" href="/indicar">
        <span class="pd-ic">${I.carteira}</span>
        <strong>Carteira</strong>
        ${vip ? `<span class="pd-valor">${h(brl(ind.saldoCentavos || 0))}</span><small>Resgate via Pix</small>` : `<small>${I.coroa} Exclusivo para VIP</small>`}
      </a>
      ${vip && ind.link
        ? `<button class="pd-card" type="button" id="copiar-link"><span class="pd-ic">${I.link || I.pessoas}</span><strong>Link de indicação</strong><small>Compartilhe com as amigas e ganhe comissão.</small><span class="pd-pilula">Copiar link</span></button>`
        : `<a class="pd-card" href="/vip"><span class="pd-ic">${I.pessoas}</span><strong>Link de indicação</strong><small>Liberado para clientes VIP.</small><span class="pd-pilula">Ser VIP</span></a>`}
    </div>
    <a class="pd-fid" href="${vip ? '/beneficios' : '/vip'}">
      <div class="pd-fid-topo"><strong>Cartão fidelidade</strong><span>${c.fidelidadeAtiva === false ? 'Em breve' : vip ? `${selos} de ${n}` : 'Exclusivo VIP'}</span></div>
      <div class="pd-coroas" aria-label="${selos} de ${n} selos">${Array.from({ length: n }, (_, i) => `<span class="${i < selos ? 'cheio' : ''}">${coroaCheia}</span>`).join('')}</div>
      <p>${vip ? (selos >= n ? 'Cartão completo! Seu próximo kit sai pela metade do preço.' : `Faltam ${n - selos} kits para o próximo sair pela metade do preço.`) : 'Assine o VIP e ganhe um selo a cada compra participante.'}</p>
    </a>
    <div class="pd-acoes">
      <a class="pd-acao" href="/conta/senha"><span class="pd-ic">${I.cadeado || I.info}</span><span>Trocar senha</span>${I.seta}</a>
      <a class="pd-acao pd-acao-rosa" href="/indicar"><span class="pd-ic">${I.pessoas}</span><span>Indique e ganhe</span>${I.seta}</a>
      <a class="pd-acao" href="/pedidos"><span class="pd-ic">${I.caixa}</span><span>Meus pedidos</span>${I.seta}</a>
    </div>
    <button class="botao botao-claro" type="button" id="sair" style="margin-top:16px;width:100%">Sair da conta</button>
    <p style="color:var(--texto-suave);font-size:14px;margin-top:14px">Para mudar seu nome ou WhatsApp, fale com o <a href="/suporte">suporte</a>.</p>`;
  $('#copiar-link')?.addEventListener('click', () => copiar(ind.link));
  $('#sair').addEventListener('click', async () => {
    await api('/api/auth/sair', { method: 'POST', body: {} }).catch(() => {});
    USUARIO = null;
    ir('/entrar');
  });
}

// ───── Promoção: banner do VIP e todos os cabelos da loja ─────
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
  desenharMenu(path);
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
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js')
    .then((reg) => reg.update())
    .catch(() => {}));
}

// Sem tela de abertura: o app abre direto na primeira página.
rotear().then(() => prepararRevelar());
registrarInstalado();
if (pushSuportado() && Notification.permission === 'granted') assinarPush().catch(() => {});
