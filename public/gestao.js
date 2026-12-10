/* Área administrativa da Jessica: clientes, VIP e indicações. */
'use strict';

const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const $ = (sel, root = document) => root.querySelector(sel);
const data = (iso) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '');
const fone = (d) => (d && d.length >= 10 ? `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}` : d || '');
const reais = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const main = $('#gestao');
const janela = $('#janela');
const ESTADO = { filtro: 'todas', busca: '' };

async function api(path, opts = {}) {
  const init = { method: opts.method || 'GET', headers: {}, credentials: 'same-origin' };
  if (opts.body !== undefined) { init.body = JSON.stringify(opts.body); init.headers['content-type'] = 'application/json'; }
  let res;
  try { res = await fetch(path, init); } catch { throw new Error('Sem conexão. Tente de novo.'); }
  const d = await res.json().catch(() => ({}));
  if (res.status === 401 && !path.startsWith('/api/auth')) { telaLogin(); throw new Error('Sessão expirada.'); }
  if (!res.ok) throw new Error(d.erro || 'Não foi possível concluir.');
  return d;
}

function toast(msg) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const t = document.createElement('div');
  t.className = 'toast'; t.style.bottom = '24px'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

function telaLogin() {
  $('#sair').hidden = true;
  main.innerHTML = `
    <form class="form" id="login" style="max-width:420px;margin:40px auto 0" novalidate>
      <h1 style="margin:0;font-size:22px">Área administrativa</h1>
      <div class="campo"><label for="l-email">E-mail</label><input id="l-email" name="email" type="email" autocomplete="username" required></div>
      <div class="campo"><label for="l-senha">Senha</label><input id="l-senha" name="senha" type="password" autocomplete="current-password" required></div>
      <p class="erro-form" role="alert"></p>
      <button class="botao botao-rosa" type="submit">ENTRAR</button>
    </form>`;
  const f = $('#login');
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('button', f); btn.disabled = true;
    try {
      await api('/api/auth/entrar', { method: 'POST', body: { email: f.email.value, senha: f.senha.value } });
      await iniciar();
    } catch (err) { $('.erro-form', f).textContent = err.message; btn.disabled = false; }
  });
}

async function iniciar() {
  const { usuario } = await api('/api/auth/eu');
  if (!usuario) return telaLogin();
  if (usuario.role !== 'admin') {
    main.innerHTML = '<div class="vazio" style="margin-top:24px">Esta área é só da administração.</div>';
    return;
  }
  $('#sair').hidden = false;
  await telaClientes();
}

async function telaClientes() {
  const q = new URLSearchParams({ busca: ESTADO.busca, filtro: ESTADO.filtro === 'vip' ? 'vip' : '' });
  const r = await api('/api/gestao/clientes?' + q);
  main.innerHTML = `
    <h1 class="pagina-titulo">Clientes e membros</h1>
    <div class="numeros">
      <div class="numero"><b>${r.total}</b><span>Clientes cadastradas</span></div>
      <div class="numero"><b>${r.vip}</b><span>Membros VIP ativas</span></div>
    </div>
    <div class="cartao g-loja">
      ${r.nuvemshop.conectada
        ? `<span><strong>Nuvemshop conectada.</strong> Pedidos conferidos ${r.nuvemshop.ultimaSincronizacao ? 'em ' + h(new Date(r.nuvemshop.ultimaSincronizacao).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })) : 'ainda não'}. O app confere sozinho a cada 15 minutos.</span>
           <button class="botao botao-claro pequeno" type="button" id="sincronizar">Conferir pedidos agora</button>`
        : '<span><strong>Nuvemshop ainda não conectada.</strong> Quando conectar, os preços VIP, os cupons e as comissões de indicação passam a funcionar.</span>'}
    </div>
    <div class="g-abas" role="tablist">
      <button type="button" role="tab" data-filtro="todas" aria-selected="${ESTADO.filtro === 'todas'}">Todas</button>
      <button type="button" role="tab" data-filtro="vip" aria-selected="${ESTADO.filtro === 'vip'}">Membros VIP</button>
    </div>
    <form class="filtros" id="busca"><input name="busca" type="search" placeholder="Buscar por nome ou WhatsApp" value="${h(ESTADO.busca)}" aria-label="Buscar"><button class="botao botao-claro pequeno" type="submit">Buscar</button></form>
    ${r.clientes.length ? `<div class="g-lista">${r.clientes.map(cartao).join('')}</div>`
      : `<div class="vazio">${ESTADO.filtro === 'vip' ? 'Nenhuma membro VIP ainda.' : 'Nenhuma cliente encontrada.'}</div>`}`;
  main.querySelectorAll('[data-filtro]').forEach((b) => b.addEventListener('click', () => { ESTADO.filtro = b.dataset.filtro; telaClientes().catch((e) => toast(e.message)); }));
  $('#busca').addEventListener('submit', (e) => { e.preventDefault(); ESTADO.busca = e.target.busca.value.trim(); telaClientes().catch((er) => toast(er.message)); });
  $('#sincronizar')?.addEventListener('click', async (e) => {
    e.target.disabled = true;
    try {
      const s = await api('/api/gestao/nuvemshop/sincronizar', { method: 'POST', body: {} });
      toast(`${s.pedidos} pedido(s) conferido(s). ${s.novasComissoes} indicação(ões) nova(s).`);
      await telaClientes();
    } catch (err) { e.target.disabled = false; toast(err.message); }
  });
  const porId = Object.fromEntries(r.clientes.map((c) => [c.id, c]));
  main.querySelectorAll('[data-ativar]').forEach((b) => b.addEventListener('click', () => janelaAtivar(porId[b.dataset.ativar])));
  main.querySelectorAll('[data-desativar]').forEach((b) => b.addEventListener('click', () => janelaDesativar(porId[b.dataset.desativar])));
  main.querySelectorAll('[data-indic]').forEach((b) => b.addEventListener('click', () => janelaIndicacoes(porId[b.dataset.indic])));
}

function cartao(c) {
  const vip = c.vip
    ? `<span class="tag verde">VIP até ${h(data(c.vip.ate))}</span>${c.vip.manual ? '<span class="tag cinza">liberada por você</span>' : ''}`
    : '';
  return `
    <div class="g-cliente">
      <div>
        <div class="nome">${h(c.nome)} ${vip}</div>
        <div class="info">
          ${c.whatsapp ? `<a href="https://wa.me/55${h(c.whatsapp)}" target="_blank" rel="noopener">${h(fone(c.whatsapp))}</a>` : '<span>Sem WhatsApp</span>'}
          <span>Desde ${h(data(c.desde))}</span>
          <button type="button" class="link-indic" data-indic="${h(c.id)}">Indicou ${c.indicou}</button>
          ${c.indicadaPor ? `<span>Indicada por ${h(c.indicadaPor)}</span>` : ''}
        </div>
      </div>
      <div class="acoes">
        ${c.vip ? `<button class="botao botao-claro" type="button" data-desativar="${h(c.id)}">Desativar VIP</button>`
          : `<button class="botao botao-rosa" type="button" data-ativar="${h(c.id)}">Ativar VIP</button>`}
      </div>
    </div>`;
}

function abrir(html) {
  janela.innerHTML = html;
  janela.showModal();
  janela.querySelectorAll('[data-fechar]').forEach((b) => b.addEventListener('click', () => janela.close()));
}

function janelaAtivar(c) {
  abrir(`
    <h2>Ativar VIP</h2>
    <p style="margin:0 0 12px">Liberar o clube VIP para <strong>${h(c.nome)}</strong>. Isto não registra pagamento: é uma liberação feita por você.</p>
    <label for="meses" style="font-weight:600">Por quanto tempo?</label>
    <select id="meses">${[1, 2, 3, 6, 12].map((m) => `<option value="${m}">${m} ${m === 1 ? 'mês' : 'meses'}</option>`).join('')}</select>
    <div class="linha-acoes"><button class="botao botao-rosa pequeno" type="button" id="confirmar">Ativar</button><button class="botao botao-claro pequeno" type="button" data-fechar>Cancelar</button></div>`);
  $('#confirmar', janela).addEventListener('click', async (e) => {
    e.target.disabled = true;
    try {
      const r = await api(`/api/gestao/clientes/${c.id}/vip`, { method: 'POST', body: { meses: Number($('#meses', janela).value) } });
      janela.close(); toast(`VIP ativado até ${data(r.ate)}.`); await telaClientes();
    } catch (err) { e.target.disabled = false; toast(err.message); }
  });
}

function janelaDesativar(c) {
  abrir(`
    <h2>Desativar VIP</h2>
    <p style="margin:0">Tirar o VIP de <strong>${h(c.nome)}</strong> agora? Ela perde os benefícios do clube na hora.</p>
    <div class="linha-acoes"><button class="botao botao-rosa pequeno" type="button" id="confirmar">Desativar</button><button class="botao botao-claro pequeno" type="button" data-fechar>Cancelar</button></div>`);
  $('#confirmar', janela).addEventListener('click', async (e) => {
    e.target.disabled = true;
    try {
      await api(`/api/gestao/clientes/${c.id}/vip`, { method: 'DELETE' });
      janela.close(); toast('VIP desativado.'); await telaClientes();
    } catch (err) { e.target.disabled = false; toast(err.message); }
  });
}

async function janelaIndicacoes(c) {
  abrir('<div class="carregando"></div>');
  try {
    const r = await api(`/api/gestao/clientes/${c.id}/indicacoes`);
    const STATUS = { pendente: 'aguardando prazo', liberada: 'liberada', cancelada: 'cancelada' };
    janela.innerHTML = `
      <h2>Indicações de ${h(r.nome)}</h2>
      ${r.pessoas.length ? `<p style="margin:0;font-weight:600">Pessoas que se cadastraram pelo link dela (${r.pessoas.length}):</p>
        <ul>${r.pessoas.map((p) => `<li>${h(p.nome)}${p.whatsapp ? ` · ${h(fone(p.whatsapp))}` : ''} <small style="color:var(--texto-suave)">(${h(data(p.desde))})</small></li>`).join('')}</ul>`
        : '<p style="margin:0">Ninguém se cadastrou pelo link dela ainda.</p>'}
      ${r.comissoes.length ? `<p style="margin:14px 0 0;font-weight:600">Comissões:</p>
        <ul>${r.comissoes.map((x) => `<li>${h(reais(x.valorCentavos))} · ${h(STATUS[x.status] || x.status)}${x.indicada ? ` · ${h(x.indicada)}` : ''}</li>`).join('')}</ul>` : ''}
      <div class="linha-acoes"><button class="botao botao-claro pequeno" type="button" data-fechar>Fechar</button></div>`;
    janela.querySelectorAll('[data-fechar]').forEach((b) => b.addEventListener('click', () => janela.close()));
  } catch (err) { janela.close(); toast(err.message); }
}

$('#sair').addEventListener('click', async () => {
  await api('/api/auth/sair', { method: 'POST', body: {} }).catch(() => {});
  telaLogin();
});

iniciar().catch(() => telaLogin());
