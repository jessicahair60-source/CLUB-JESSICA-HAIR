/* Painel da equipe Jessica Hair Club. */
'use strict';

const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const $ = (sel, root = document) => root.querySelector(sel);
const dataHora = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '');
const fone = (d) => (d && d.length >= 10 ? `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}` : d || '');
const main = $('#painel');
let EU = null;

async function api(path, opts = {}) {
  const init = { method: opts.method || 'GET', headers: {}, credentials: 'same-origin' };
  if (opts.form) init.body = opts.form;
  else if (opts.body !== undefined) { init.body = JSON.stringify(opts.body); init.headers['content-type'] = 'application/json'; }
  let res;
  try { res = await fetch(path, init); } catch { throw new Error('Sem conexão. Tente de novo.'); }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !path.startsWith('/api/auth')) { EU = null; telaLogin(); throw new Error('Sessão expirada.'); }
  if (!res.ok) throw new Error(data.erro || 'Não foi possível concluir.');
  return data;
}

function toast(msg) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const t = document.createElement('div');
  t.className = 'toast'; t.style.bottom = '24px'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

// ───── Login ─────
function telaLogin() {
  $('#abas').hidden = true; $('#sair').hidden = true;
  main.innerHTML = `
    <form class="form" id="login" style="max-width:420px;margin:40px auto 0" novalidate>
      <h1 style="margin:0;font-size:22px">Entrar no painel</h1>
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

// ───── Abas ─────
const ABAS = [
  ['resumo', 'Resumo', ['admin', 'atendente']],
  ['chamados', 'Chamados', ['admin', 'atendente']],
  ['manual', 'Manual', ['admin']],
  ['perguntas', 'Perguntas', ['admin']],
  ['clientes', 'Clientes', ['admin', 'atendente']],
  ['interesse', 'Lista VIP', ['admin']],
  ['config', 'Configurações', ['admin']],
  ['auditoria', 'Auditoria', ['admin']],
];

function desenharAbas(atual, abertos) {
  $('#abas').innerHTML = ABAS.filter((a) => a[2].includes(EU.role)).map(([id, nome]) =>
    `<a href="#${id}" ${id === atual ? 'aria-current="page"' : ''}>${nome}${id === 'chamados' && abertos ? `<span class="contador">${abertos}</span>` : ''}</a>`).join('');
}

async function rotear() {
  if (!EU) return;
  const [aba, ...resto] = (location.hash.slice(1) || 'resumo').split('/');
  const permitida = ABAS.find((a) => a[0] === aba && a[2].includes(EU.role)) ? aba : 'resumo';
  const resumo = await api('/api/admin/resumo').catch(() => null);
  desenharAbas(permitida, resumo?.chamadosAbertos);
  main.innerHTML = '<div class="carregando"></div>';
  try {
    if (permitida === 'resumo') telaResumo(resumo);
    else if (permitida === 'chamados') resto[0] ? await telaChamado(resto[0]) : await telaChamados();
    else if (permitida === 'manual') resto[0] === 'artigo' ? await telaArtigo(resto[1]) : resto[0] === 'categoria' ? await telaCategoria(resto[1]) : await telaManual();
    else if (permitida === 'perguntas') await telaPerguntas();
    else if (permitida === 'clientes') await telaClientes();
    else if (permitida === 'interesse') await telaInteresse();
    else if (permitida === 'config') await telaConfig();
    else if (permitida === 'auditoria') await telaAuditoria();
  } catch (err) {
    main.innerHTML = `<div class="vazio" style="margin-top:24px">${h(err.message)}</div>`;
  }
  main.focus({ preventScroll: true });
}

// ───── Resumo ─────
function telaResumo(r) {
  if (!r) { main.innerHTML = '<div class="vazio" style="margin-top:24px">Não foi possível carregar o resumo.</div>'; return; }
  main.innerHTML = `
    <h1 class="pagina-titulo">Olá, ${h(EU.name.split(' ')[0])}!</h1>
    <div class="numeros">
      <a class="numero" href="#chamados" style="text-decoration:none"><b>${r.chamadosAbertos}</b><span>Chamados aguardando</span></a>
      <div class="numero"><b>${r.chamadosHoje}</b><span>Chamados nas últimas 24h</span></div>
      <div class="numero"><b>${r.artigosPublicados}</b><span>Conteúdos publicados no manual</span></div>
      <div class="numero"><b>${r.interessadasVip}</b><span>Interessadas no VIP</span></div>
      <div class="numero"><b>${r.assinantesAtivas}</b><span>Assinantes VIP ativas</span></div>
    </div>
    <p style="color:var(--texto-suave);font-size:14px;margin-top:20px">Assinaturas, carteiras, indicações e cartões fidelidade aparecem aqui quando o pagamento for ligado (etapas 2 e 3).</p>`;
}

// ───── Chamados ─────
const STATUS = [['', 'Todos'], ['aberto', 'Recebidos'], ['em_atendimento', 'Em atendimento'], ['respondido', 'Respondidos'], ['finalizado', 'Finalizados']];
const tagStatus = (s, t) => `<span class="tag ${s === 'finalizado' ? 'verde' : s === 'respondido' ? 'cinza' : ''}">${h(t)}</span>`;

async function telaChamados() {
  const params = new URLSearchParams(sessionStorage.getItem('jh_filtro') || '');
  const { chamados } = await api(`/api/admin/suporte?${params}`);
  main.innerHTML = `
    <h1 class="pagina-titulo">Chamados de suporte</h1>
    <form class="filtros" id="filtro">
      <input name="busca" type="search" placeholder="Buscar por protocolo, nome, WhatsApp ou pedido" value="${h(params.get('busca') || '')}">
      <select name="status">${STATUS.map(([v, t]) => `<option value="${v}" ${params.get('status') === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <button class="botao botao-rosa pequeno" type="submit">Filtrar</button>
    </form>
    ${chamados.length ? `<table class="tabela responsiva"><thead><tr><th>Protocolo</th><th>Cliente</th><th>Motivo</th><th>Situação</th><th>Aberto em</th></tr></thead><tbody>
      ${chamados.map((c) => `<tr data-abrir="${c.id}" tabindex="0">
        <td data-r="Protocolo"><strong>${h(c.protocolo)}</strong>${c.anexos ? ` 📎${c.anexos}` : ''}</td>
        <td data-r="Cliente">${h(c.nome)}<br><small>${h(fone(c.whatsapp))}</small></td>
        <td data-r="Motivo">${h(c.motivo)}${c.pedido ? `<br><small>Pedido ${h(c.pedido)}</small>` : ''}</td>
        <td data-r="Situação">${tagStatus(c.status, c.statusTexto)}</td>
        <td data-r="Aberto em">${h(dataHora(c.criadoEm))}</td></tr>`).join('')}
    </tbody></table>` : '<div class="vazio">Nenhum chamado encontrado.</div>'}`;
  $('#filtro').addEventListener('submit', (e) => {
    e.preventDefault();
    const p = new URLSearchParams(new FormData(e.target));
    sessionStorage.setItem('jh_filtro', p.toString());
    rotear();
  });
  main.querySelectorAll('[data-abrir]').forEach((tr) => {
    const abrir = () => (location.hash = `chamados/${tr.dataset.abrir}`);
    tr.addEventListener('click', abrir);
    tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') abrir(); });
  });
}

async function telaChamado(id) {
  const { chamado: c } = await api(`/api/admin/suporte/${encodeURIComponent(id)}`);
  const zap = `https://wa.me/55${c.whatsapp}?text=${encodeURIComponent(`Olá, ${c.nome.split(' ')[0]}! Aqui é da Jessica Hair, sobre o seu chamado ${c.protocolo}.`)}`;
  main.innerHTML = `
    <p class="migalha"><a href="#chamados">← Chamados</a></p>
    <h1 class="pagina-titulo" style="margin-top:4px">${h(c.protocolo)} ${tagStatus(c.status, c.statusTexto)}</h1>
    <div class="duas-colunas">
      <section class="cartao">
        <div class="linha-info"><span>Cliente</span><strong>${h(c.nome)}</strong></div>
        <div class="linha-info"><span>WhatsApp</span><a href="${h(zap)}" target="_blank" rel="noopener">${h(fone(c.whatsapp))}</a></div>
        <div class="linha-info"><span>Motivo</span><span>${h(c.motivo)}</span></div>
        <div class="linha-info"><span>Pedido</span><span>${h(c.pedido || '—')}</span></div>
        <div class="linha-info"><span>Aberto em</span><span>${h(dataHora(c.criadoEm))}</span></div>
        ${c.finalizadoEm ? `<div class="linha-info"><span>Finalizado em</span><span>${h(dataHora(c.finalizadoEm))}</span></div>` : ''}
        <div class="linha-acoes" style="margin-top:12px">
          <select id="mudar-status" class="botao botao-claro pequeno" aria-label="Mudar situação">${STATUS.slice(1).map(([v, t]) => `<option value="${v}" ${v === c.status ? 'selected' : ''}>${t}</option>`).join('')}</select>
          <a class="botao botao-claro pequeno" href="${h(zap)}" target="_blank" rel="noopener">Chamar no WhatsApp</a>
        </div>
      </section>
      <section class="cartao">
        <strong>Anexos</strong>
        ${c.anexos.length ? `<div class="anexos-lista" style="margin-top:10px">${c.anexos.map((a) => `<a href="${h(a.url)}" target="_blank" rel="noopener">${a.tipo.startsWith('image/') && a.tipo !== 'image/heic' ? `<img src="${h(a.url)}" alt="">` : `<span class="doc">${a.tipo.startsWith('video/') ? 'VÍDEO' : a.tipo === 'image/heic' ? 'HEIC' : 'PDF'}</span>`}${h(a.nome || '')}</a>`).join('')}</div>` : '<p style="color:var(--texto-suave)">Nenhum anexo.</p>'}
      </section>
    </div>
    <div class="conversa">${c.mensagens.map((m) => `<div class="balao ${m.autor === 'equipe' ? 'cliente' : 'equipe'}">${h(m.texto)}<small>${m.autor === 'equipe' ? `Equipe${m.nomeAutor ? ` (${h(m.nomeAutor)})` : ''}` : 'Cliente'} · ${h(dataHora(m.em))}</small></div>`).join('')}</div>
    <form class="form" id="responder" novalidate>
      <div class="campo"><label for="r-txt">Responder à cliente</label><textarea id="r-txt" name="texto" maxlength="4000" placeholder="A cliente vê a resposta ao consultar o protocolo no app."></textarea></div>
      <p class="erro-form" role="alert"></p>
      <div class="linha-acoes">
        <button class="botao botao-rosa pequeno" type="submit" data-fin="0">Enviar resposta</button>
        <button class="botao botao-claro pequeno" type="submit" data-fin="1">Responder e finalizar</button>
      </div>
    </form>`;
  $('#mudar-status').addEventListener('change', async (e) => {
    try { await api(`/api/admin/suporte/${c.id}/status`, { method: 'POST', body: { status: e.target.value } }); toast('Situação atualizada.'); rotear(); }
    catch (err) { toast(err.message); }
  });
  const f = $('#responder');
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fin = e.submitter?.dataset.fin === '1';
    const erro = $('.erro-form', f);
    if (f.texto.value.trim().length < 2) return (erro.textContent = 'Escreva a resposta.');
    try {
      await api(`/api/admin/suporte/${c.id}/responder`, { method: 'POST', body: { texto: f.texto.value, finalizar: fin } });
      toast(fin ? 'Respondido e finalizado.' : 'Resposta enviada.');
      rotear();
    } catch (err) { erro.textContent = err.message; }
  });
}

// ───── Manual ─────
async function telaManual() {
  const { categorias } = await api('/api/admin/manual/categorias');
  main.innerHTML = `
    <h1 class="pagina-titulo">Manual de cuidados</h1>
    <p class="pagina-sub">Toque em uma categoria para ver e cadastrar os conteúdos. Rascunhos não aparecem para as clientes.</p>
    <div class="lista">${categorias.map((c) => `
      <a class="item" href="#manual/categoria/${c.id}">
        ${c.capa ? `<img class="mini" src="${h(c.capa)}" alt="">` : '<span class="mini">📖</span>'}
        <span class="txt"><strong>${h(c.titulo)} ${c.ativa ? '' : '<span class="tag cinza">oculta</span>'}</strong><small>${c.publicados} publicado(s) · ${c.total - c.publicados} rascunho(s)</small></span>
      </a>`).join('')}</div>
    <form class="form" id="nova-cat" style="margin-top:20px" novalidate>
      <strong>Nova categoria</strong>
      <div class="campo"><label for="nc-titulo">Título</label><input id="nc-titulo" name="titulo" type="text" maxlength="80"></div>
      <p class="erro-form" role="alert"></p>
      <button class="botao botao-rosa pequeno" type="submit">Criar categoria</button>
    </form>`;
  $('#nova-cat').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/admin/manual/categorias', { method: 'POST', body: { titulo: e.target.titulo.value, posicao: categorias.length + 1 } });
      toast('Categoria criada.'); rotear();
    } catch (err) { $('.erro-form', e.target).textContent = err.message; }
  });
}

/** Campo de envio de foto/vídeo que devolve o id do arquivo. */
function campoMidia(nome, rotulo, atualId, atualUrl, tipo) {
  return `<div class="campo" data-midia="${nome}">
    <span class="rotulo">${rotulo}</span>
    <input type="hidden" name="${nome}" value="${h(atualId || '')}">
    <div class="previa">${atualUrl ? (tipo === 'video' ? `<video class="miniatura" src="${h(atualUrl)}" controls></video>` : `<img class="miniatura" src="${h(atualUrl)}" alt="">`) : ''}</div>
    <div class="linha-acoes" style="margin-top:8px">
      <label class="botao botao-claro pequeno">${atualId ? 'Trocar' : 'Enviar'} ${tipo === 'video' ? 'vídeo' : 'foto'}<input type="file" accept="${tipo === 'video' ? 'video/mp4,video/quicktime' : 'image/jpeg,image/png,image/webp'}" class="sr"></label>
      ${atualId ? '<button type="button" class="botao botao-claro pequeno" data-remover>Remover</button>' : ''}
    </div>
  </div>`;
}

function ligarCamposMidia(root) {
  root.querySelectorAll('[data-midia]').forEach((box) => {
    const hidden = box.querySelector('input[type=hidden]');
    const previa = box.querySelector('.previa');
    box.querySelector('input[type=file]').addEventListener('change', async (e) => {
      const arq = e.target.files[0];
      if (!arq) return;
      const fd = new FormData(); fd.append('arquivo', arq, arq.name);
      previa.innerHTML = '<div class="carregando" style="padding:20px 0"></div>';
      try {
        const r = await api('/api/admin/midia', { method: 'POST', form: fd });
        hidden.value = r.id;
        previa.innerHTML = r.tipo.startsWith('video/') ? `<video class="miniatura" src="${h(r.url)}" controls></video>` : `<img class="miniatura" src="${h(r.url)}" alt="">`;
        toast('Arquivo enviado. Lembre de salvar.');
      } catch (err) { previa.innerHTML = ''; toast(err.message); }
    });
    box.querySelector('[data-remover]')?.addEventListener('click', () => { hidden.value = ''; previa.innerHTML = ''; });
  });
}

async function telaCategoria(id) {
  const [{ categorias }, { artigos }] = await Promise.all([api('/api/admin/manual/categorias'), api(`/api/admin/manual/artigos?categoria=${encodeURIComponent(id)}`)]);
  const c = categorias.find((x) => x.id === id);
  if (!c) throw new Error('Categoria não encontrada.');
  main.innerHTML = `
    <p class="migalha"><a href="#manual">← Manual</a></p>
    <h1 class="pagina-titulo" style="margin-top:4px">${h(c.titulo)}</h1>
    <div class="linha-acoes" style="margin:12px 0 16px"><a class="botao botao-rosa pequeno" href="#manual/artigo/novo-${c.id}">+ Novo conteúdo</a></div>
    ${artigos.length ? `<div class="lista">${artigos.map((a) => `
      <a class="item" href="#manual/artigo/${a.id}">
        ${a.capa ? `<img class="mini" src="${h(a.capa)}" alt="">` : '<span class="mini">📝</span>'}
        <span class="txt"><strong>${h(a.titulo)}</strong><small>${a.status === 'publicado' ? '<span class="tag verde">publicado</span>' : '<span class="tag">rascunho</span>'} · atualizado ${h(dataHora(a.atualizadoEm))}</small></span>
      </a>`).join('')}</div>` : '<div class="vazio">Nenhum conteúdo ainda. As clientes veem "Conteúdo em preparação".</div>'}
    <form class="form" id="form-cat" style="margin-top:24px" novalidate>
      <strong>Dados da categoria</strong>
      <div class="campo"><label for="c-titulo">Título</label><input id="c-titulo" name="titulo" type="text" maxlength="80" value="${h(c.titulo)}"></div>
      <div class="campo"><label for="c-desc">Descrição curta</label><input id="c-desc" name="descricao" type="text" maxlength="240" value="${h(c.descricao)}"></div>
      ${campoMidia('capaId', 'Foto da categoria', c.capaId, c.capa, 'foto')}
      <div class="campo"><label for="c-pos">Ordem na lista</label><input id="c-pos" name="posicao" type="text" inputmode="numeric" value="${h(c.posicao)}"></div>
      <label class="aceite"><input type="checkbox" name="ativa" ${c.ativa ? 'checked' : ''}> <span>Mostrar esta categoria para as clientes</span></label>
      <p class="erro-form" role="alert"></p>
      <div class="linha-acoes">
        <button class="botao botao-rosa pequeno" type="submit">Salvar categoria</button>
        <button class="botao botao-claro pequeno" type="button" id="excluir-cat">Excluir categoria</button>
      </div>
    </form>`;
  const f = $('#form-cat');
  ligarCamposMidia(f);
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api(`/api/admin/manual/categorias/${c.id}`, { method: 'PUT', body: { titulo: f.titulo.value, descricao: f.descricao.value, capaId: f.capaId.value || null, posicao: Number(f.posicao.value) || 0, ativa: f.ativa.checked } });
      toast('Categoria salva.'); rotear();
    } catch (err) { $('.erro-form', f).textContent = err.message; }
  });
  $('#excluir-cat').addEventListener('click', async () => {
    if (!confirm(`Excluir a categoria "${c.titulo}"?`)) return;
    try { await api(`/api/admin/manual/categorias/${c.id}`, { method: 'DELETE' }); toast('Categoria excluída.'); location.hash = 'manual'; }
    catch (err) { $('.erro-form', f).textContent = err.message; }
  });
}

async function telaArtigo(ref) {
  const { categorias } = await api('/api/admin/manual/categorias');
  let a = { titulo: '', resumo: '', texto: '', status: 'rascunho', posicao: 0, videoLink: '' };
  if (ref.startsWith('novo-')) a.categoriaId = ref.slice(5);
  else a = (await api(`/api/admin/manual/artigos/${encodeURIComponent(ref)}`)).artigo;
  const cat = categorias.find((c) => c.id === a.categoriaId);
  main.innerHTML = `
    <p class="migalha"><a href="#manual/categoria/${h(a.categoriaId)}">← ${h(cat?.titulo || 'Manual')}</a></p>
    <h1 class="pagina-titulo" style="margin-top:4px">${a.id ? 'Editar conteúdo' : 'Novo conteúdo'}</h1>
    <form class="form" id="form-art" style="margin-top:12px" novalidate>
      <div class="campo"><label for="a-cat">Categoria</label><select id="a-cat" name="categoriaId">${categorias.map((c) => `<option value="${c.id}" ${c.id === a.categoriaId ? 'selected' : ''}>${h(c.titulo)}</option>`).join('')}</select></div>
      <div class="campo"><label for="a-titulo">Título</label><input id="a-titulo" name="titulo" type="text" maxlength="120" value="${h(a.titulo)}"></div>
      <div class="campo"><label for="a-resumo">Resumo <span class="dica">(aparece na lista)</span></label><input id="a-resumo" name="resumo" type="text" maxlength="300" value="${h(a.resumo)}"></div>
      <div class="campo"><label for="a-texto">Texto <span class="dica">(deixe uma linha em branco entre parágrafos; comece a linha com "- " para fazer lista)</span></label><textarea id="a-texto" name="texto" style="min-height:260px">${h(a.texto)}</textarea></div>
      ${campoMidia('capaId', 'Foto de capa', a.capaId, a.capa, 'foto')}
      ${campoMidia('videoId', 'Vídeo (enviar arquivo)', a.videoId, a.video, 'video')}
      <div class="campo"><label for="a-link">Ou link do vídeo <span class="dica">(YouTube, Instagram ou Vimeo)</span></label><input id="a-link" name="videoLink" type="text" inputmode="url" value="${h(a.videoLink || '')}" placeholder="https://www.youtube.com/watch?v=..."></div>
      <div class="campo"><label for="a-pos">Ordem na lista</label><input id="a-pos" name="posicao" type="text" inputmode="numeric" value="${h(a.posicao)}"></div>
      <fieldset class="campo" style="border:0;padding:0;margin:0"><legend class="rotulo">Situação</legend>
        <div class="chips"><label><input type="radio" name="status" value="rascunho" ${a.status === 'rascunho' ? 'checked' : ''}><span>Rascunho</span></label><label><input type="radio" name="status" value="publicado" ${a.status === 'publicado' ? 'checked' : ''}><span>Publicado</span></label></div>
      </fieldset>
      <p class="erro-form" role="alert"></p>
      <div class="linha-acoes">
        <button class="botao botao-rosa pequeno" type="submit">Salvar</button>
        ${a.id ? '<button class="botao botao-claro pequeno" type="button" id="excluir-art">Excluir</button>' : ''}
        ${a.id && a.status === 'publicado' && cat ? `<a class="botao botao-claro pequeno" href="/manual/${h(cat.slug)}/${h(a.slug)}" target="_blank" rel="noopener">Ver no app</a>` : ''}
      </div>
    </form>`;
  const f = $('#form-art');
  ligarCamposMidia(f);
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      categoriaId: f.categoriaId.value, titulo: f.titulo.value, resumo: f.resumo.value, texto: f.texto.value,
      capaId: f.capaId.value || null, videoId: f.videoId.value || null, videoLink: f.videoLink.value,
      posicao: Number(f.posicao.value) || 0, status: f.querySelector('input[name=status]:checked').value,
    };
    try {
      const r = await api(a.id ? `/api/admin/manual/artigos/${a.id}` : '/api/admin/manual/artigos', { method: a.id ? 'PUT' : 'POST', body });
      toast('Conteúdo salvo.');
      location.hash = `manual/artigo/${r.id}`;
      if (a.id) rotear();
    } catch (err) { $('.erro-form', f).textContent = err.message; }
  });
  $('#excluir-art')?.addEventListener('click', async () => {
    if (!confirm('Excluir este conteúdo? Não dá para desfazer.')) return;
    try { await api(`/api/admin/manual/artigos/${a.id}`, { method: 'DELETE' }); toast('Conteúdo excluído.'); location.hash = `manual/categoria/${a.categoriaId}`; }
    catch (err) { toast(err.message); }
  });
}

// ───── Perguntas frequentes ─────
async function telaPerguntas() {
  const { perguntas } = await api('/api/admin/faq');
  const form = (p, i) => `
    <form class="form" data-faq="${p ? p.id : ''}" style="margin-bottom:14px" novalidate>
      <strong>${p ? `Pergunta ${i + 1}` : 'Nova pergunta'} ${p && !p.ativa ? '<span class="tag cinza">oculta</span>' : ''}</strong>
      <div class="campo"><label>Pergunta</label><input name="pergunta" type="text" maxlength="200" value="${h(p ? p.pergunta : '')}"></div>
      <div class="campo"><label>Resposta</label><textarea name="resposta" maxlength="4000" style="min-height:100px">${h(p ? p.resposta : '')}</textarea></div>
      <div class="campo"><label>Ordem</label><input name="posicao" type="text" inputmode="numeric" value="${h(p ? p.posicao : perguntas.length + 1)}"></div>
      <label class="aceite"><input type="checkbox" name="ativa" ${!p || p.ativa ? 'checked' : ''}> <span>Mostrar para as clientes</span></label>
      <p class="erro-form" role="alert"></p>
      <div class="linha-acoes">
        <button class="botao botao-rosa pequeno" type="submit">${p ? 'Salvar' : 'Adicionar pergunta'}</button>
        ${p ? '<button class="botao botao-claro pequeno" type="button" data-excluir>Excluir</button>' : ''}
      </div>
    </form>`;
  main.innerHTML = `
    <h1 class="pagina-titulo">Perguntas frequentes</h1>
    <p class="pagina-sub">Aparecem na tela "Perguntas frequentes" do app, na ordem escolhida.</p>
    ${form(null)}
    ${perguntas.map((p, i) => form(p, i)).join('')}`;
  main.querySelectorAll('form[data-faq]').forEach((f) => {
    const id = f.dataset.faq;
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api(id ? `/api/admin/faq/${id}` : '/api/admin/faq', { method: id ? 'PUT' : 'POST', body: { pergunta: f.pergunta.value, resposta: f.resposta.value, posicao: Number(f.posicao.value) || 0, ativa: f.ativa.checked } });
        toast('Pergunta salva.'); rotear();
      } catch (err) { $('.erro-form', f).textContent = err.message; }
    });
    f.querySelector('[data-excluir]')?.addEventListener('click', async () => {
      if (!confirm('Excluir esta pergunta?')) return;
      try { await api(`/api/admin/faq/${id}`, { method: 'DELETE' }); toast('Pergunta excluída.'); rotear(); } catch (err) { toast(err.message); }
    });
  });
}

// ───── Clientes cadastradas ─────
async function telaClientes(busca = '') {
  const { total, clientes } = await api('/api/admin/clientes?busca=' + encodeURIComponent(busca));
  main.innerHTML = `
    <h1 class="pagina-titulo">Clientes cadastradas</h1>
    <p class="pagina-sub">${total} cadastro(s) no aplicativo. Se uma cliente esqueceu a senha, gere uma senha provisória e mande para ela no WhatsApp.</p>
    <form class="form" id="form-busca" style="margin-bottom:16px"><div class="campo"><label for="b-cli">Buscar por nome ou WhatsApp</label><input id="b-cli" name="busca" type="text" value="${h(busca)}"></div><button class="botao botao-claro pequeno" type="submit">Buscar</button></form>
    ${clientes.length ? `<table class="tabela responsiva"><thead><tr><th>Nome</th><th>WhatsApp</th><th>Desde</th><th></th></tr></thead><tbody>
      ${clientes.map((c) => `<tr><td data-r="Nome">${h(c.nome)}</td><td data-r="WhatsApp">${c.whatsapp ? `<a href="https://wa.me/55${h(c.whatsapp)}" target="_blank" rel="noopener">${h(fone(c.whatsapp))}</a>` : '—'}</td><td data-r="Desde">${h(dataHora(c.desde))}</td>
        <td><button class="botao botao-claro pequeno" type="button" data-senha="${h(c.id)}" data-zap="${h(c.whatsapp || '')}" data-nome="${h(c.nome)}">Senha provisória</button></td></tr>`).join('')}
    </tbody></table>` : '<div class="vazio">Nenhuma cliente encontrada.</div>'}`;
  $('#form-busca').addEventListener('submit', (e) => { e.preventDefault(); telaClientes($('#b-cli').value); });
  main.querySelectorAll('[data-senha]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm(`Gerar uma senha provisória para ${b.dataset.nome}? A senha atual dela deixa de funcionar.`)) return;
    try {
      const { senha } = await api(`/api/admin/clientes/${b.dataset.senha}/senha-provisoria`, { method: 'POST', body: {} });
      const texto = `Olá, ${b.dataset.nome}! Sua senha provisória do aplicativo Jessica Hair Club é: ${senha}\nAo entrar, o app vai pedir para você criar uma senha nova.`;
      const cel = b.closest('td');
      cel.innerHTML = `<strong style="font-size:18px;letter-spacing:2px">${h(senha)}</strong><br>${b.dataset.zap ? `<a class="botao botao-rosa pequeno" href="https://wa.me/55${h(b.dataset.zap)}?text=${encodeURIComponent(texto)}" target="_blank" rel="noopener">Enviar no WhatsApp</a>` : ''}`;
    } catch (err) { toast(err.message); }
  }));
}

// ───── Lista de interesse VIP ─────
async function telaInteresse() {
  const { pessoas } = await api('/api/admin/vip-interesse');
  main.innerHTML = `
    <h1 class="pagina-titulo">Interessadas no VIP</h1>
    <p class="pagina-sub">Clientes que pediram aviso quando as assinaturas abrirem (${pessoas.length}).</p>
    ${pessoas.length ? `<table class="tabela responsiva"><thead><tr><th>Nome</th><th>WhatsApp</th><th>Pediu em</th></tr></thead><tbody>
      ${pessoas.map((p) => `<tr><td data-r="Nome">${h(p.nome)}</td><td data-r="WhatsApp"><a href="https://wa.me/55${h(p.whatsapp)}" target="_blank" rel="noopener">${h(fone(p.whatsapp))}</a></td><td data-r="Pediu em">${h(dataHora(p.em))}</td></tr>`).join('')}
    </tbody></table>` : '<div class="vazio">Ninguém na lista ainda.</div>'}`;
}

// ───── Configurações ─────
async function telaConfig() {
  const { config: c } = await api('/api/admin/config');
  main.innerHTML = `
    <h1 class="pagina-titulo">Configurações</h1>
    <form class="form" id="form-config" novalidate>
      <div class="campo"><label for="g-loja">Link do catálogo (loja virtual) <span class="dica">(abre na tela Catálogo)</span></label><input id="g-loja" name="store_url" type="text" inputmode="url" value="${h(c.store_url || '')}" placeholder="https://www.jessicahair.com.br"></div>
      <div class="campo"><label for="g-zap">WhatsApp da loja</label><input id="g-zap" name="whatsapp_number" type="tel" value="${h(c.whatsapp_number || '')}"></div>
      <div class="campo"><label for="g-prazo">Prazo de resposta do suporte (horas)</label><input id="g-prazo" name="support_response_hours" type="text" inputmode="numeric" value="${h(c.support_response_hours)}"></div>
      ${campoMidia('home_hero_media_id', 'Foto do destaque da página inicial', c.home_hero_media_id, c.home_hero_url, 'foto')}
      <p class="erro-form" role="alert"></p>
      <button class="botao botao-rosa pequeno" type="submit">Salvar configurações</button>
    </form>`;
  const f = $('#form-config');
  ligarCamposMidia(f);
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/admin/config', { method: 'PUT', body: { store_url: f.store_url.value, whatsapp_number: f.whatsapp_number.value, support_response_hours: f.support_response_hours.value, home_hero_media_id: f.home_hero_media_id.value || null } });
      toast('Configurações salvas.');
    } catch (err) { $('.erro-form', f).textContent = err.message; }
  });
}

// ───── Auditoria ─────
const ACOES = {
  'manual.categoria.criar': 'Criou categoria', 'manual.categoria.editar': 'Editou categoria', 'manual.categoria.excluir': 'Excluiu categoria',
  'manual.artigo.criar': 'Criou conteúdo', 'manual.artigo.editar': 'Editou conteúdo', 'manual.artigo.excluir': 'Excluiu conteúdo',
  'faq.criar': 'Criou pergunta frequente', 'faq.editar': 'Editou pergunta frequente', 'faq.excluir': 'Excluiu pergunta frequente',
  'suporte.responder': 'Respondeu chamado', 'suporte.status': 'Mudou situação do chamado', 'config.alterar': 'Alterou configuração',
};
async function telaAuditoria() {
  const { registros } = await api('/api/admin/auditoria');
  main.innerHTML = `
    <h1 class="pagina-titulo">Auditoria</h1>
    <p class="pagina-sub">Toda alteração feita pela equipe fica registrada aqui (últimas 200).</p>
    ${registros.length ? `<table class="tabela responsiva"><thead><tr><th>Quando</th><th>Quem</th><th>O quê</th></tr></thead><tbody>
      ${registros.map((r) => `<tr><td data-r="Quando">${h(dataHora(r.created_at))}</td><td data-r="Quem">${h(r.quem || '—')}</td><td data-r="O quê">${h(ACOES[r.action] || r.action)}${r.entity === 'settings' ? ` (${h(r.entity_id)})` : ''}</td></tr>`).join('')}
    </tbody></table>` : '<div class="vazio">Nenhum registro ainda.</div>'}`;
}

// ───── Início ─────
async function iniciar() {
  const { usuario } = await api('/api/auth/eu');
  if (!usuario || (usuario.role !== 'admin' && usuario.role !== 'atendente')) {
    if (usuario) await api('/api/auth/sair', { method: 'POST' }).catch(() => {});
    return telaLogin();
  }
  EU = usuario;
  $('#abas').hidden = false; $('#sair').hidden = false;
  rotear();
}

$('#sair').addEventListener('click', async () => { await api('/api/auth/sair', { method: 'POST' }).catch(() => {}); EU = null; telaLogin(); });
window.addEventListener('hashchange', rotear);
iniciar().catch(() => telaLogin());
