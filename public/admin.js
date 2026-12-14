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

// ───── Abas ─────
const ABAS = [
  ['resumo', 'Resumo', ['admin', 'atendente']],
  ['chamados', 'Chamados', ['admin', 'atendente']],
  ['manual', 'Manual', ['admin']],
  ['perguntas', 'Perguntas', ['admin']],
  ['banners', 'Banners', ['admin']],
  ['beneficios', 'Benefícios', ['admin']],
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
    else if (permitida === 'banners') await telaBanners();
    else if (permitida === 'beneficios') await telaBeneficios();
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
    <h2 class="secao-titulo">Clientes do Clube</h2>
    <div class="numeros">
      <a class="numero" href="#clientes" style="text-decoration:none"><b>${r.clientes ?? '—'}</b><span>Clientes cadastradas</span></a>
      <div class="numero"><b>${r.clientesHoje ?? '—'}</b><span>Entraram hoje</span></div>
      <div class="numero"><b>${r.assinantesAtivas}</b><span>VIP ativas</span></div>
      <div class="numero"><b>${r.instalaram ?? '—'}</b><span>Instalaram o app</span></div>
      <div class="numero"><b>${r.comNotificacoes ?? '—'}</b><span>Com notificações</span></div>
    </div>
    <h2 class="secao-titulo" style="margin-top:22px">Atendimento e conteúdo</h2>
    <div class="numeros">
      <a class="numero" href="#chamados" style="text-decoration:none"><b>${r.chamadosAbertos}</b><span>Chamados aguardando</span></a>
      <div class="numero"><b>${r.chamadosHoje}</b><span>Chamados nas últimas 24h</span></div>
      <div class="numero"><b>${r.artigosPublicados}</b><span>Conteúdos publicados no manual</span></div>
      <div class="numero"><b>${r.interessadasVip}</b><span>Interessadas no VIP</span></div>
    </div>
    <p style="color:var(--texto-suave);font-size:14px;margin-top:20px">Toque em Clientes cadastradas pra ver quem entrou, quem é VIP e quais telas cada uma acessou.</p>`;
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
const VALORES = [
  ['vip_discount_cents', 'Desconto VIP por pedido (R$)', 'reais'],
  ['vip_kits_per_month', 'Usos do cupom VIP por mês (0 = sem limite)', 'n'],
  ['referral_commission_cents', 'Comissão por pedido indicado (R$)', 'reais'],
  ['referral_release_days', 'Dias para liberar a comissão (após o pagamento)', 'n'],
  ['payout_min_cents', 'Resgate mínimo (R$, 0 = sem mínimo)', 'reais'],
  ['payout_days', 'Prazo para pagar o resgate (dias)', 'n'],
  ['loyalty_stamps_required', 'Pontos para completar o cartão', 'n'],
  ['loyalty_discount_percent', 'Desconto da recompensa (%)', 'n'],
  ['loyalty_grace_days', 'Dias que os pontos ficam guardados após o fim da assinatura', 'n'],
];
const reais = (c) => (c === undefined || c === null || c === '' ? '' : (Number(c) / 100).toFixed(2).replace('.', ','));

async function telaConfig() {
  const { config: c } = await api('/api/admin/config');
  main.innerHTML = `
    <h1 class="pagina-titulo">Configurações</h1>
    <form class="form" id="form-config" novalidate>
      <div class="campo"><label for="g-loja">Link do catálogo (loja virtual) <span class="dica">(abre na tela Catálogo)</span></label><input id="g-loja" name="store_url" type="text" inputmode="url" value="${h(c.store_url || '')}" placeholder="https://www.jessicahair.com.br"></div>
      <div class="campo"><label for="g-zap">WhatsApp da loja</label><input id="g-zap" name="whatsapp_number" type="tel" value="${h(c.whatsapp_number || '')}"></div>
      <div class="campo"><label for="g-prazo">Prazo de resposta do suporte (horas)</label><input id="g-prazo" name="support_response_hours" type="text" inputmode="numeric" value="${h(c.support_response_hours)}"></div>
      ${campoMidia('home_hero_media_id', 'Foto do destaque da página inicial', c.home_hero_media_id, c.home_hero_url, 'foto')}
      ${campoMidia('video_vip_media_id', 'Vídeo flutuante do Clube VIP (página inicial, qualidade original)', c.video_vip_media_id, c.video_vip_url, 'video')}
      <h2 class="secao-titulo" style="margin-top:22px">Valores dos benefícios</h2>
      <p class="dica">Valem para as regras do app e para os textos das páginas de benefícios. O que a cliente já conquistou não muda.</p>
      <div class="grade-2">
        ${VALORES.map(([k, rotulo, tipo]) => `<div class="campo"><label for="v-${k}">${rotulo}</label><input id="v-${k}" name="${k}" type="text" inputmode="${tipo === 'reais' ? 'decimal' : 'numeric'}" value="${h(tipo === 'reais' ? reais(c[k]) : (c[k] ?? ''))}"></div>`).join('')}
      </div>
      <h2 class="secao-titulo" style="margin-top:22px">Notificações programadas</h2>
      <p class="dica">Boas-vindas quando a cliente instala o app ou salva o primeiro rastreio. Depois, convite pra ser VIP (abre a página de benefícios).</p>
      <div class="campo"><label for="pm-bv-titulo">Boas-vindas — título</label><input id="pm-bv-titulo" name="bv_titulo" maxlength="80" value="${h(c.push_mensagens?.boasVindasTitulo || 'Seja bem-vinda ao Clube! 💕')}"></div>
      <div class="campo"><label for="pm-bv-texto">Boas-vindas — texto</label><input id="pm-bv-texto" name="bv_texto" maxlength="110" value="${h(c.push_mensagens?.boasVindasTexto || 'Que bom ter você aqui! Toque e veja os benefícios de ser VIP.')}"></div>
      <div class="campo"><label for="pm-cv-titulo">Convite VIP — título</label><input id="pm-cv-titulo" name="cv_titulo" maxlength="80" value="${h(c.push_mensagens?.conviteTitulo || 'Você já conhece o Clube VIP? 👑')}"></div>
      <div class="campo"><label for="pm-cv-texto">Convite VIP — texto</label><input id="pm-cv-texto" name="cv_texto" maxlength="110" value="${h(c.push_mensagens?.conviteTexto || 'Desconto em todo pedido por R$ 14,90/mês. Toque pra ver!')}"></div>
      <div class="grade-2">
        <div class="campo"><label for="pm-cv-horas">Convite VIP quantas horas depois das boas-vindas</label><input id="pm-cv-horas" name="cv_horas" type="text" inputmode="numeric" value="${h(c.push_mensagens?.conviteHorasDepois ?? 4)}"></div>
        <div class="campo"><label class="aceite"><input type="checkbox" name="cv_diario" ${c.push_mensagens?.conviteDiario === false ? '' : 'checked'}> <span>Repetir o convite 1x por dia (quem não é VIP)</span></label></div>
      </div>
      <p class="erro-form" role="alert"></p>
      <button class="botao botao-rosa pequeno" type="submit">Salvar configurações</button>
    </form>`;
  const f = $('#form-config');
  ligarCamposMidia(f);
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const valores = {};
      for (const [k, , tipo] of VALORES) {
        const v = f[k].value.trim();
        if (v === '') continue;
        valores[k] = tipo === 'reais' ? Math.round(Number(v.replace(/\./g, '').replace(',', '.')) * 100) : Number(v);
        if (!Number.isFinite(valores[k])) throw new Error('Confira os valores dos benefícios: use só números.');
      }
      await api('/api/admin/config', { method: 'PUT', body: { store_url: f.store_url.value, whatsapp_number: f.whatsapp_number.value, support_response_hours: f.support_response_hours.value, home_hero_media_id: f.home_hero_media_id.value || null, video_vip_media_id: f.video_vip_media_id.value || null, ...valores,
        push_mensagens: { boasVindasTitulo: f.bv_titulo.value, boasVindasTexto: f.bv_texto.value, conviteTitulo: f.cv_titulo.value, conviteTexto: f.cv_texto.value, conviteHorasDepois: Number(f.cv_horas.value) || 0, conviteDiario: f.cv_diario.checked } } });
      toast('Configurações salvas.');
    } catch (err) { $('.erro-form', f).textContent = err.message; }
  });
}

// ───── Benefícios do Clube VIP (páginas individuais no app) ─────
const STATUS_BEN = { ativo: 'Ativo', em_breve: 'Em breve', inativo: 'Inativo (página fora do ar)' };
async function telaBeneficios() {
  const [{ beneficios, marcadores }, { banners }] = await Promise.all([api('/api/admin/beneficios'), api('/api/admin/banners')]);
  const destinos = (atual) => `<option value="" ${!atual ? 'selected' : ''}>Sem botão</option>` + DESTINOS.map(([v, n]) => `<option value="${v}" ${v === atual ? 'selected' : ''}>${n}</option>`).join('')
    + (atual && !DESTINOS.some(([v]) => v === atual) ? `<option value="${h(atual)}" selected>${h(atual)}</option>` : '');
  main.innerHTML = `
    <h1 class="pagina-titulo">Benefícios</h1>
    <p class="pagina-sub">Textos das páginas de cada benefício no app. Cada linha de "Como funciona" e do "Regulamento" vira um item.
      Para puxar os valores das Configurações, use: ${Object.entries(marcadores).map(([k, n]) => `<code title="${h(n)}">{${k}}</code>`).join(' ')}.</p>
    ${beneficios.map((b) => `
    <form class="form ben-form" data-slug="${h(b.slug)}" style="margin-bottom:16px" novalidate>
      <strong>${h(b.nome)} <span class="tag ${b.status === 'ativo' ? '' : 'cinza'}">${h(STATUS_BEN[b.status])}</span> ${b.slug === 'assinatura' ? '<span class="tag cinza">aparece na página do Clube VIP</span>' : `<a href="/beneficios/${h(b.slug)}" target="_blank" rel="noopener">ver no app</a>`}</strong>
      ${b.bannerImagem ? `<div class="banner-previa"><img src="${h(b.bannerImagem)}" alt=""></div>` : ''}
      <div class="campo"><label>Banner <span class="dica">(cadastrado na aba Banners)</span></label><select name="bannerId"><option value="">Sem banner (título e ícone)</option>${banners.map((x) => `<option value="${x.id}" ${x.id === b.bannerId ? 'selected' : ''}>${h(x.titulo)}</option>`).join('')}</select></div>
      <div class="grade-2">
        <div class="campo"><label>Nome</label><input name="nome" type="text" maxlength="80" value="${h(b.nome)}"></div>
        <div class="campo"><label>Título</label><input name="titulo" type="text" maxlength="120" value="${h(b.titulo)}"></div>
      </div>
      <div class="campo"><label>Descrição <span class="dica">(linha em branco separa parágrafos)</span></label><textarea name="descricao" rows="4" maxlength="2000">${h(b.descricao)}</textarea></div>
      <div class="campo"><label>Como funciona <span class="dica">(um item por linha)</span></label><textarea name="comoFunciona" rows="4" maxlength="2000">${h(b.comoFunciona)}</textarea></div>
      <div class="campo"><label>Regulamento <span class="dica">(um item por linha)</span></label><textarea name="regulamento" rows="7" maxlength="4000">${h(b.regulamento)}</textarea></div>
      <div class="grade-2">
        <div class="campo"><label>Texto do botão <span class="dica">(para assinantes VIP)</span></label><input name="botaoTexto" type="text" maxlength="60" value="${h(b.botaoTexto)}"></div>
        <div class="campo"><label>Destino do botão</label><select name="botaoDestino">${destinos(b.botaoDestino)}</select></div>
        <div class="campo"><label>Situação</label><select name="status">${Object.entries(STATUS_BEN).map(([v, n]) => `<option value="${v}" ${b.status === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <div class="campo"><label>Ordem</label><input name="posicao" type="text" inputmode="numeric" value="${b.posicao}"></div>
      </div>
      <label class="aceite"><input type="checkbox" name="visivel" ${b.visivel ? 'checked' : ''}> <span>Mostrar na lista de benefícios</span></label>
      <p class="dica">Clientes gratuitas sempre veem o botão "Quero ser VIP". Em "Em breve", a assinante não vê botão.</p>
      <p class="erro-form" role="alert"></p>
      <button class="botao botao-rosa pequeno" type="submit">Salvar</button>
    </form>`).join('')}`;
  main.querySelectorAll('.ben-form').forEach((f) => f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const erro = $('.erro-form', f); erro.textContent = '';
    try {
      await api(`/api/admin/beneficios/${encodeURIComponent(f.dataset.slug)}`, { method: 'PUT', body: {
        nome: f.nome.value, titulo: f.titulo.value, descricao: f.descricao.value, comoFunciona: f.comoFunciona.value, regulamento: f.regulamento.value,
        botaoTexto: f.botaoTexto.value, botaoDestino: f.botaoDestino.value, bannerId: f.bannerId.value || null,
        posicao: f.posicao.value, visivel: f.visivel.checked, status: f.status.value } });
      toast('Benefício salvo.');
      await telaBeneficios();
    } catch (err) { erro.textContent = err.message; }
  }));
}

// ───── Gerenciar banners (carrossel do início do app) ─────
const DESTINOS = [
  ['/vip', 'Clube VIP (assinatura)'],
  ['/beneficios/descontos', 'Página: Descontos e ofertas VIP'], ['/beneficios/influencer', 'Página: Seja influencer'], ['/beneficios/carteira', 'Página: Carteira digital'],
  ['/beneficios/fidelidade', 'Página: Cartão fidelidade'], ['/beneficios/cupons', 'Página: Cupons exclusivos'], ['/beneficios/sorteios', 'Página: Sorteios mensais'],
  ['/conta', 'Perfil'], ['/indicar', 'Indique e ganhe'], ['/promocao', 'Ofertas (descontos)'], ['/sorteios', 'Sorteios'],
  ['/cupons', 'Cupons'], ['/manual', 'Manual de cuidados'], ['/suporte', 'Suporte'], ['/rastreio', 'Rastreio'],
];
const PUBLICOS = { todas: 'Todas as clientes', gratuitas: 'Só clientes gratuitas', vip: 'Só assinantes VIP' };
const paraCampoData = (iso) => { if (!iso) return ''; const d = new Date(iso); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
const deCampoData = (v) => (v ? new Date(v).toISOString() : null);

async function telaBanners() {
  const { banners } = await api('/api/admin/banners');
  const agora = Date.now();
  const noAr = (b) => b.ativo && (!b.inicio || new Date(b.inicio) <= agora) && (!b.fim || new Date(b.fim) > agora);
  const opcoesLink = (atual) => {
    const conhecido = DESTINOS.some(([v]) => v === atual);
    return DESTINOS.map(([v, n]) => `<option value="${v}" ${v === atual ? 'selected' : ''}>${n}</option>`).join('')
      + `<option value="outro" ${atual && !conhecido ? 'selected' : ''}>Outro endereço…</option>`;
  };
  const form = (b, i) => `
    <form class="form banner-form" data-banner="${b ? b.id : ''}" style="margin-bottom:16px" novalidate>
      <strong>${b ? `${i + 1}. ${h(b.titulo)}` : 'Novo banner'} ${b ? (noAr(b) ? '<span class="tag">no ar</span>' : `<span class="tag cinza">${b.ativo ? 'fora do período' : 'desativado'}</span>`) : ''}</strong>
      <div class="banner-previa" data-previa>${b && b.imagem ? `<img src="${h(b.imagem)}" alt="">` : '<span>Prévia do banner (formato 2:1)</span>'}</div>
      <input type="hidden" name="midia" value="">
      <div class="campo"><label>${b ? 'Trocar imagem' : 'Imagem do banner'} <span class="dica">(JPG, PNG ou WEBP, de preferência 1200×600)</span></label><input type="file" name="arquivo" accept="image/jpeg,image/png,image/webp"></div>
      <div class="campo"><label>Nome do banner</label><input name="titulo" type="text" maxlength="120" value="${h(b ? b.titulo : '')}" placeholder="Ex.: Promoção de Natal"></div>
      <div class="campo"><label>Ao tocar, abrir</label><select name="destino">${opcoesLink(b ? b.link : '/vip')}</select></div>
      <div class="campo" data-outro ${b && !DESTINOS.some(([v]) => v === b.link) ? '' : 'hidden'}><label>Endereço <span class="dica">(caminho do app, ex.: /vip, ou link https)</span></label><input name="link" type="text" maxlength="300" value="${h(b ? b.link : '')}"></div>
      <div class="campo"><label>Para assinantes VIP, abrir <span class="dica">(opcional; vazio = o mesmo destino)</span></label><select name="linkVip"><option value="">O mesmo destino</option>${DESTINOS.map(([v, n]) => `<option value="${v}" ${b && b.linkVip === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="campo"><label>Quem vê</label><select name="publico">${Object.entries(PUBLICOS).map(([v, n]) => `<option value="${v}" ${(b ? b.publico : 'todas') === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="grade-2">
        <div class="campo"><label>Começa em <span class="dica">(opcional)</span></label><input name="inicio" type="datetime-local" value="${paraCampoData(b && b.inicio)}"></div>
        <div class="campo"><label>Termina em <span class="dica">(opcional)</span></label><input name="fim" type="datetime-local" value="${paraCampoData(b && b.fim)}"></div>
      </div>
      <div class="campo"><label>Ordem</label><input name="posicao" type="text" inputmode="numeric" value="${h(b ? b.posicao : banners.length + 1)}"></div>
      <label class="aceite"><input type="checkbox" name="ativo" ${!b || b.ativo ? 'checked' : ''}> <span>Banner ativo</span></label>
      <p class="erro-form" role="alert"></p>
      <div class="linha-acoes">
        <button class="botao botao-rosa pequeno" type="submit">${b ? 'Salvar' : 'Adicionar banner'}</button>
        ${b ? `${i > 0 ? '<button class="botao botao-claro pequeno" type="button" data-subir>Subir</button>' : ''}${i < banners.length - 1 ? '<button class="botao botao-claro pequeno" type="button" data-descer>Descer</button>' : ''}<button class="botao botao-claro pequeno" type="button" data-excluir>Excluir</button>` : ''}
      </div>
    </form>`;
  const ativos = banners.filter(noAr);
  main.innerHTML = `
    <h1 class="pagina-titulo">Gerenciar banners</h1>
    <p class="pagina-sub">O carrossel do início do app mostra os banners ativos, nesta ordem, um a cada 5 segundos. O que você salvar aqui aparece no app na hora.</p>
    <h2 class="secao" style="font-size:18px;margin-top:8px">Prévia do carrossel (no ar agora)</h2>
    ${ativos.length ? `<div class="banner-carrossel">${ativos.map((b) => `<figure><img src="${h(b.imagem)}" alt=""><figcaption>${h(b.titulo)} · ${PUBLICOS[b.publico]}</figcaption></figure>`).join('')}</div>` : '<div class="vazio">Nenhum banner no ar agora.</div>'}
    <h2 class="secao" style="font-size:18px;margin-top:22px">Banners</h2>
    ${form(null)}
    ${banners.map((b, i) => form(b, i)).join('')}`;

  const corpo = (f, b) => {
    const destino = f.destino.value === 'outro' ? f.link.value.trim() : f.destino.value;
    return {
      titulo: f.titulo.value, midiaId: f.midia.value || null, link: destino, linkVip: f.linkVip.value || null,
      publico: f.publico.value, posicao: Number(f.posicao.value) || 0, ativo: f.ativo.checked,
      inicio: deCampoData(f.inicio.value), fim: deCampoData(f.fim.value),
    };
  };
  main.querySelectorAll('form[data-banner]').forEach((f) => {
    const id = f.dataset.banner;
    const b = banners.find((x) => x.id === id);
    const previa = f.querySelector('[data-previa]');
    f.destino.addEventListener('change', () => { f.querySelector('[data-outro]').hidden = f.destino.value !== 'outro'; });
    f.arquivo.addEventListener('change', async (e) => {
      const arq = e.target.files[0];
      if (!arq) return;
      previa.innerHTML = `<img src="${URL.createObjectURL(arq)}" alt="">`; // prévia antes de publicar
      const fd = new FormData(); fd.append('arquivo', arq, arq.name);
      try {
        const r = await api('/api/admin/midia', { method: 'POST', form: fd });
        if (!r.tipo.startsWith('image/')) throw new Error('Envie uma imagem (JPG, PNG ou WEBP).');
        f.midia.value = r.id;
        toast('Imagem pronta. Confira a prévia e toque em Salvar para publicar.');
      } catch (err) { f.arquivo.value = ''; previa.innerHTML = b && b.imagem ? `<img src="${h(b.imagem)}" alt="">` : ''; toast(err.message); }
    });
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
      try {
        await api(id ? `/api/admin/banners/${id}` : '/api/admin/banners', { method: id ? 'PUT' : 'POST', body: corpo(f, b) });
        toast('Banner salvo. Já aparece no app.'); rotear();
      } catch (err) { $('.erro-form', f).textContent = err.message; btn.disabled = false; }
    });
    const mover = async (delta) => {
      const i = banners.findIndex((x) => x.id === id);
      const outro = banners[i + delta];
      if (!outro) return;
      const ordem = banners.map((x) => x.id); [ordem[i], ordem[i + delta]] = [ordem[i + delta], ordem[i]];
      try {
        for (const [pos, bid] of ordem.entries()) {
          const x = banners.find((y) => y.id === bid);
          if (x.posicao === pos + 1) continue;
          await api(`/api/admin/banners/${bid}`, { method: 'PUT', body: { titulo: x.titulo, midiaId: null, link: x.link, linkVip: x.linkVip, publico: x.publico, posicao: pos + 1, ativo: x.ativo, inicio: x.inicio, fim: x.fim } });
        }
        toast('Ordem alterada.'); rotear();
      } catch (err) { toast(err.message); }
    };
    f.querySelector('[data-subir]')?.addEventListener('click', () => mover(-1));
    f.querySelector('[data-descer]')?.addEventListener('click', () => mover(1));
    f.querySelector('[data-excluir]')?.addEventListener('click', async () => {
      if (!confirm('Excluir este banner? Ele sai do app na hora.')) return;
      try { await api(`/api/admin/banners/${id}`, { method: 'DELETE' }); toast('Banner excluído.'); rotear(); } catch (err) { toast(err.message); }
    });
  });
}

// ───── Auditoria ─────
const ACOES = {
  'manual.categoria.criar': 'Criou categoria', 'manual.categoria.editar': 'Editou categoria', 'manual.categoria.excluir': 'Excluiu categoria',
  'manual.artigo.criar': 'Criou conteúdo', 'manual.artigo.editar': 'Editou conteúdo', 'manual.artigo.excluir': 'Excluiu conteúdo',
  'faq.criar': 'Criou pergunta frequente', 'beneficio.editar': 'Editou um benefício', 'banner.criar': 'Criou banner', 'banner.editar': 'Editou banner', 'banner.excluir': 'Excluiu banner', 'faq.editar': 'Editou pergunta frequente', 'faq.excluir': 'Excluiu pergunta frequente',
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
