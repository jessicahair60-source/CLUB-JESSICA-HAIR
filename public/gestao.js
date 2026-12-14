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
      <div class="campo"><label for="l-zap">Seu celular (WhatsApp)</label><input id="l-zap" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel" placeholder="(37) 99999-9999" required></div>
      <div class="campo"><label for="l-senha">Senha</label><input id="l-senha" name="senha" type="password" autocomplete="current-password" required></div>
      <p class="erro-form" role="alert"></p>
      <button class="botao botao-rosa" type="submit">ENTRAR</button>
    </form>`;
  const f = $('#login');
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('button', f); btn.disabled = true;
    try {
      await api('/api/auth/entrar', { method: 'POST', body: { whatsapp: f.whatsapp.value, senha: f.senha.value } });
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
    <h1 class="pagina-titulo">Clientes e membros 💕</h1>
    <p class="pagina-sub">Aqui você vê todas as clientes cadastradas no Clube, quem é VIP, quem instalou o aplicativo e quem ativou as notificações. Toque no WhatsApp da cliente pra falar com ela, ative ou desative o VIP, adicione uma cliente nova ou exclua quem não deve ficar.</p>
    <h2 class="g-secao">Números do seu Clube</h2>
    <div class="numeros">
      <div class="numero"><b>${r.total}</b><span>Clientes cadastradas</span></div>
      <div class="numero"><b>${r.vip}</b><span>Membros VIP ativas</span></div>
      <div class="numero"><b>${r.instalados ?? 0}</b><span>Instalaram o app</span></div>
      <div class="numero"><b>${r.comNotificacao ?? 0}</b><span>Com notificações</span></div>
    </div>
    <div class="cartao g-loja" style="display:block">
      <h2 class="g-secao" style="margin-top:0">Avisos pras clientes 🔔</h2><strong>Enviar notificação pra todo mundo</strong>
      <p style="margin:6px 0 12px">Promoção ou novidade direto no celular de quem ativou as notificações (${r.aparelhos ?? 0} aparelho(s)). Título curtinho e texto até 110 letras, pra ler tudo sem cortar.</p>
      <form id="form-notificacao" class="form" novalidate>
        <div class="campo"><label for="n-titulo">Título</label><input id="n-titulo" name="titulo" maxlength="45" placeholder="Ex.: Promoção relâmpago 💕"></div>
        <div class="campo"><label for="n-texto">Texto</label><input id="n-texto" name="texto" maxlength="110" placeholder="Ex.: Kit Cabeça Toda com preço especial só hoje. Toque pra ver!"></div>
        <div class="campo"><label for="n-url">Abrir ao tocar (opcional)</label><input id="n-url" name="url" maxlength="300" placeholder="/catalogo"></div>
        <p class="erro-form" role="alert"></p>
        <button class="botao botao-rosa" type="submit">Enviar notificação</button>
      </form>
    </div>
    <h2 class="g-secao">Sua loja</h2>
    <div class="cartao g-loja">
      ${r.nuvemshop.conectada
        ? `<span><strong>Nuvemshop conectada.</strong> Pedidos conferidos ${r.nuvemshop.ultimaSincronizacao ? 'em ' + h(new Date(r.nuvemshop.ultimaSincronizacao).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })) : 'ainda não'}. O app confere sozinho a cada 15 minutos.</span>
           <button class="botao botao-claro pequeno" type="button" id="sincronizar">Conferir pedidos agora</button>`
        : '<span><strong>Nuvemshop ainda não conectada.</strong> Quando conectar, os preços VIP, os cupons e as comissões de indicação passam a funcionar.</span>'}
    </div>
    <h2 class="g-secao">Lista de clientes</h2>
    <p class="pagina-sub" style="margin-bottom:10px">Use as abas pra ver todas, só as membros VIP ou os saques. Na busca, digite o nome ou o WhatsApp da cliente.</p>
    <div class="g-abas" role="tablist">
      <button type="button" role="tab" data-filtro="todas" aria-selected="${ESTADO.filtro === 'todas'}">Todas</button>
      <button type="button" role="tab" data-filtro="vip" aria-selected="${ESTADO.filtro === 'vip'}">Membros VIP</button>
      <button type="button" role="tab" data-filtro="saques" aria-selected="false">Saques</button>
    </div>
    <button class="botao botao-rosa" type="button" id="adicionar-cliente" style="width:100%;margin:14px 0 4px">+ Adicionar cliente</button>
    <form class="filtros" id="busca"><input name="busca" type="search" placeholder="Buscar por nome ou WhatsApp" value="${h(ESTADO.busca)}" aria-label="Buscar"><button class="botao botao-claro pequeno" type="submit">Buscar</button></form>
    ${r.clientes.length ? `<div class="g-lista">${r.clientes.map(cartao).join('')}</div>`
      : `<div class="vazio">${ESTADO.filtro === 'vip' ? 'Nenhuma membro VIP ainda.' : 'Nenhuma cliente encontrada.'}</div>`}`;
  main.querySelectorAll('[data-filtro]').forEach((b) => b.addEventListener('click', () => { ESTADO.filtro = b.dataset.filtro; (ESTADO.filtro === 'saques' ? telaSaques() : telaClientes()).catch((e) => toast(e.message)); }));
  $('#busca').addEventListener('submit', (e) => { e.preventDefault(); ESTADO.busca = e.target.busca.value.trim(); telaClientes().catch((er) => toast(er.message)); });
  $('#form-notificacao')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const btn = $('button[type=submit]', f);
    if (!confirm('Enviar esta notificação pra todo mundo que ativou?')) return;
    btn.disabled = true;
    try {
      const r2 = await api('/api/gestao/notificacoes/enviar', { method: 'POST', body: { titulo: f.titulo.value, texto: f.texto.value, url: f.url.value || undefined } });
      toast(`Notificação enviada pra ${r2.enviados} aparelho(s).`);
      f.reset();
    } catch (err) { $('.erro-form', f).textContent = err.message; }
    btn.disabled = false;
  });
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
  main.querySelectorAll('[data-excluir]').forEach((b) => b.addEventListener('click', () => janelaExcluir(porId[b.dataset.excluir])));
  main.querySelectorAll('[data-acessos]').forEach((b) => b.addEventListener('click', () => janelaAcessos(porId[b.dataset.acessos])));
  $('#adicionar-cliente')?.addEventListener('click', janelaAdicionar);
}

const TIPO_PIX = { cpf: 'CPF', telefone: 'Celular', email: 'E-mail', aleatoria: 'Chave aleatória' };
const STATUS_SAQUE = { solicitado: 'Aguardando pagamento', aprovado: 'Aguardando pagamento', pago: 'Pago', recusado: 'Recusado' };

async function telaSaques(todos = false) {
  const r = await api('/api/gestao/saques' + (todos ? '?status=todos' : ''));
  const hoje = Date.now();
  main.innerHTML = `
    <h1 class="pagina-titulo">Saques por Pix 💸</h1>
    <p class="pagina-sub">Aqui ficam os pedidos de saque das comissões de indicação. Faça o Pix no seu banco, confira se o nome é o da cliente e depois marque como pago.</p>
    <div class="g-abas" role="tablist">
      <button type="button" role="tab" data-filtro="todas" aria-selected="false">Todas</button>
      <button type="button" role="tab" data-filtro="vip" aria-selected="false">Membros VIP</button>
      <button type="button" role="tab" data-filtro="saques" aria-selected="true">Saques</button>
    </div>
    <p class="pagina-sub">Prazo de pagamento: ${r.prazoDias} dias. Antes de pagar, confira no seu banco se o nome que aparece no Pix é o mesmo da cliente.</p>
    <label class="aceite" style="margin:6px 0 12px"><input type="checkbox" id="ver-todos" ${todos ? 'checked' : ''}> <span>Mostrar também os já pagos e recusados</span></label>
    ${r.saques.length ? `<div class="g-lista">${r.saques.map((x) => {
      const aberto = x.status === 'solicitado' || x.status === 'aprovado';
      const atrasado = aberto && new Date(x.prazo).getTime() < hoje;
      return `
      <div class="g-cliente">
        <div>
          <div class="nome">${h(x.cliente)} <span class="tag ${x.status === 'pago' ? 'verde' : x.status === 'recusado' ? 'cinza' : ''}">${h(STATUS_SAQUE[x.status])}</span>${atrasado ? '<span class="tag" style="background:#FFE1E1;color:#B00020">Prazo vencido</span>' : ''}</div>
          <div class="info">
            <strong style="color:var(--texto);font-size:18px">${h(reais(x.valorCentavos))}</strong>
            ${x.whatsapp ? `<a href="https://wa.me/55${h(x.whatsapp)}" target="_blank" rel="noopener">${h(fone(x.whatsapp))}</a>` : ''}
          </div>
          <div class="info">
            <span>Pix (${h(TIPO_PIX[x.tipoPix] || x.tipoPix)}): <strong style="color:var(--texto)">${h(x.chavePix)}</strong></span>
            <span>Titular: <strong style="color:var(--texto)">${h(x.titular)}</strong></span>
          </div>
          <div class="info">
            <span>Pedido em ${h(data(x.pedidoEm))}</span>
            ${aberto ? `<span>Pagar até ${h(data(x.prazo))}</span>` : ''}
            ${x.status === 'pago' ? `<span>Pago em ${h(data(x.pagoEm))}</span>` : ''}
            ${x.status === 'recusado' ? `<span>Motivo: ${h(x.motivo)}</span>` : ''}
          </div>
        </div>
        ${aberto ? `<div class="acoes">
          <button class="botao botao-rosa" type="button" data-pago="${h(x.id)}">Marcar como pago</button>
          <button class="botao botao-claro" type="button" data-recusar="${h(x.id)}">Recusar</button>
        </div>` : ''}
      </div>`; }).join('')}</div>` : `<div class="vazio">${todos ? 'Nenhum saque ainda.' : 'Nenhum saque aguardando pagamento.'}</div>`}`;
  main.querySelectorAll('[data-filtro]').forEach((b) => b.addEventListener('click', () => { ESTADO.filtro = b.dataset.filtro; (ESTADO.filtro === 'saques' ? telaSaques() : telaClientes()).catch((e) => toast(e.message)); }));
  $('#ver-todos').addEventListener('change', (e) => telaSaques(e.target.checked).catch((er) => toast(er.message)));
  const porId = Object.fromEntries(r.saques.map((x) => [x.id, x]));
  main.querySelectorAll('[data-pago]').forEach((b) => b.addEventListener('click', () => {
    const x = porId[b.dataset.pago];
    abrir(`
      <h2>Marcar como pago</h2>
      <p style="margin:0">Você já fez o Pix de <strong>${h(reais(x.valorCentavos))}</strong> para <strong>${h(x.titular)}</strong> e o nome no banco era o dela?</p>
      <div class="linha-acoes"><button class="botao botao-rosa pequeno" type="button" id="confirmar">Sim, já paguei</button><button class="botao botao-claro pequeno" type="button" data-fechar>Cancelar</button></div>`);
    $('#confirmar', janela).addEventListener('click', async (e) => {
      e.target.disabled = true;
      try { await api(`/api/gestao/saques/${x.id}/pago`, { method: 'POST', body: {} }); janela.close(); toast('Saque marcado como pago.'); await telaSaques(todos); }
      catch (err) { e.target.disabled = false; toast(err.message); }
    });
  }));
  main.querySelectorAll('[data-recusar]').forEach((b) => b.addEventListener('click', () => {
    const x = porId[b.dataset.recusar];
    abrir(`
      <h2>Recusar saque</h2>
      <p style="margin:0 0 10px">O valor de <strong>${h(reais(x.valorCentavos))}</strong> volta para o saldo de ${h(x.cliente)}, e ela vê o motivo no app.</p>
      <label for="motivo" style="font-weight:600">Motivo</label>
      <select id="motivo"><option>A chave Pix não está no nome da cliente.</option><option>A chave Pix não existe ou está errada.</option></select>
      <div class="linha-acoes"><button class="botao botao-rosa pequeno" type="button" id="confirmar">Recusar</button><button class="botao botao-claro pequeno" type="button" data-fechar>Cancelar</button></div>`);
    $('#confirmar', janela).addEventListener('click', async (e) => {
      e.target.disabled = true;
      try { await api(`/api/gestao/saques/${x.id}/recusar`, { method: 'POST', body: { motivo: $('#motivo', janela).value } }); janela.close(); toast('Saque recusado. O valor voltou para a cliente.'); await telaSaques(todos); }
      catch (err) { e.target.disabled = false; toast(err.message); }
    });
  }));
}

function cartao(c) {
  const vip = c.vip
    ? `<span class="tag verde">VIP até ${h(data(c.vip.ate))}</span>${c.vip.manual ? '<span class="tag cinza">liberada por você</span>' : ''}`
    : '';
  return `
    <div class="g-cliente">
      <div>
        <div class="nome">${h(c.nome)} ${vip}${c.appInstalado ? '<span class="tag cinza">📱 app instalado</span>' : ''}${c.notificacoes ? '<span class="tag cinza">🔔 notificações</span>' : ''}</div>
        <div class="info">
          ${c.whatsapp ? `<a href="https://wa.me/55${h(c.whatsapp)}" target="_blank" rel="noopener">${h(fone(c.whatsapp))}</a>` : '<span>Sem WhatsApp</span>'}
          <span>Desde ${h(data(c.desde))}</span>
          <button type="button" class="link-indic" data-indic="${h(c.id)}">Indicou ${c.indicou}</button>
          ${c.indicadaPor ? `<span>Indicada por ${h(c.indicadaPor)}</span>` : ''}
          ${c.ultimaTela ? `<span>Última tela: <strong style="color:var(--texto)">${h(c.ultimaTela)}</strong> · ${h(new Date(c.ultimoAcesso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }))}</span>` : '<span>Ainda sem telas registradas</span>'}
        </div>
      </div>
      <div class="acoes">
        ${c.vip ? `<button class="botao botao-claro" type="button" data-desativar="${h(c.id)}">Desativar VIP</button>`
          : `<button class="botao botao-rosa" type="button" data-ativar="${h(c.id)}">Ativar VIP</button>`}
        <button class="botao botao-claro" type="button" data-acessos="${h(c.id)}">Telas acessadas</button>
        <button class="botao botao-claro" type="button" data-excluir="${h(c.id)}" style="color:#B00020">Excluir cliente</button>
      </div>
    </div>`;
}

function abrir(html) {
  janela.innerHTML = html;
  janela.showModal();
  janela.querySelectorAll('[data-fechar]').forEach((b) => b.addEventListener('click', () => janela.close()));
}


function janelaAdicionar() {
  abrir(`
    <h2>Adicionar cliente</h2>
    <p style="margin:0 0 12px">Ela entra no Clube com esse WhatsApp e essa senha provisória, e troca a senha na primeira entrada.</p>
    <form id="form-adicionar" class="form" novalidate>
      <div class="campo"><label for="a-nome">Nome</label><input id="a-nome" name="nome" required maxlength="120"></div>
      <div class="campo"><label for="a-zap">WhatsApp com DDD</label><input id="a-zap" name="whatsapp" type="tel" inputmode="tel" placeholder="(37) 99999-9999" required></div>
      <div class="campo"><label for="a-senha">Senha provisória</label><input id="a-senha" name="senha" required minlength="6" placeholder="Ex.: jessica123"></div>
      <p class="erro-form" role="alert"></p>
      <div class="linha-acoes"><button class="botao botao-rosa pequeno" type="submit">Adicionar</button><button class="botao botao-claro pequeno" type="button" data-fechar>Cancelar</button></div>
    </form>`);
  $('#form-adicionar', janela).addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target; const btn = $('button[type=submit]', f); btn.disabled = true;
    try {
      await api('/api/gestao/clientes', { method: 'POST', body: { nome: f.nome.value, whatsapp: f.whatsapp.value, senha: f.senha.value } });
      janela.close(); toast('Cliente adicionada!'); await telaClientes();
    } catch (err) { $('.erro-form', f).textContent = err.message; btn.disabled = false; }
  });
}

function janelaExcluir(c) {
  abrir(`
    <h2>Excluir cliente</h2>
    <p style="margin:0">Excluir <strong>${h(c.nome)}</strong> do Clube? Ela some da lista e não consegue mais entrar com esse WhatsApp.</p>
    <div class="linha-acoes"><button class="botao botao-rosa pequeno" type="button" id="confirmar" style="background:#B00020">Sim, excluir</button><button class="botao botao-claro pequeno" type="button" data-fechar>Cancelar</button></div>`);
  $('#confirmar', janela).addEventListener('click', async (e) => {
    e.target.disabled = true;
    try {
      await api(`/api/gestao/clientes/${c.id}`, { method: 'DELETE' });
      janela.close(); toast('Cliente excluída.'); await telaClientes();
    } catch (err) { e.target.disabled = false; toast(err.message); }
  });
}

async function janelaAcessos(c) {
  abrir('<div class="carregando"></div>');
  try {
    const r = await api(`/api/gestao/clientes/${c.id}/acessos`);
    janela.innerHTML = `
      <h2>Telas que ${h(r.nome)} acessou</h2>
      ${r.acessos.length ? `<ul>${r.acessos.map((a) => `<li><strong>${h(a.tela)}</strong> <small style="color:var(--texto-suave)">${h(new Date(a.em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }))}</small></li>`).join('')}</ul>`
        : '<p style="margin:0">Nenhuma tela registrada ainda. O registro começa a partir de agora.</p>'}
      <div class="linha-acoes"><button class="botao botao-claro pequeno" type="button" data-fechar>Fechar</button></div>`;
    janela.querySelectorAll('[data-fechar]').forEach((b) => b.addEventListener('click', () => janela.close()));
  } catch (err) { janela.close(); toast(err.message); }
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
