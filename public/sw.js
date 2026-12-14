/* Service worker do Jessica Hair Club.
 * - Telas e estilos: guardados para abrir rápido e funcionar com internet fraca.
 * - Dados (/api): sempre buscados na hora; nunca guardados (nada de informação velha ou pessoal no aparelho).
 * - Manual: o último conteúdo visto fica disponível sem internet.
 */
const VERSAO = 'jh-v138';
const ESSENCIAIS = ['/', '/app.css', '/fontes.css', '/app.js', '/manifest.webmanifest', '/icones/icone-512.png',
  '/fontes/montserrat-latin-400-normal.woff2', '/fontes/montserrat-latin-600-normal.woff2', '/fontes/montserrat-latin-700-normal.woff2',
  '/fontes/montserrat-latin-800-normal.woff2', '/fontes/great-vibes-latin-400-normal.woff2', '/fontes/playfair-display-latin-700-normal.woff2'];

self.addEventListener('install', (e) => {
  // cache: 'reload' para não guardar arquivo velho do cache HTTP do navegador.
  e.waitUntil(caches.open(VERSAO)
    .then((c) => Promise.all(ESSENCIAIS.map((u) => fetch(u, { cache: 'reload' }).then((r) => { if (r.ok) return c.put(u, r); }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith('/admin') || url.pathname.startsWith('/api/admin') || url.pathname.startsWith('/api/auth') || url.pathname.startsWith('/api/suporte')) return;

  // Conteúdo do manual: rede primeiro, cópia guardada se estiver sem internet.
  if (url.pathname.startsWith('/api/manual') || url.pathname === '/api/config') {
    e.respondWith(fetch(req).then((r) => { if (r.ok) { const copia = r.clone(); caches.open(VERSAO).then((c) => c.put(req, copia)); } return r; }).catch(() => caches.match(req).then((r) => r || Response.json({ erro: 'Sem internet.' }, { status: 503 }))));
    return;
  }
  if (url.pathname.startsWith('/api/')) return;

  // Código e estilo do app: rede primeiro (atualização aparece na hora), cópia guardada sem internet.
  if (url.pathname === '/app.js' || url.pathname === '/app.css' || url.pathname === '/fontes.css') {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then((r) => {
      if (r.ok) { const copia = r.clone(); caches.open(VERSAO).then((c) => c.put(req, copia)); }
      return r;
    }).catch(() => caches.match(req)));
    return;
  }

  // Páginas: sempre o app (index.html), com a versão mais nova quando houver internet.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { const copia = r.clone(); caches.open(VERSAO).then((c) => c.put('/', copia)); return r; }).catch(() => caches.match('/')));
    return;
  }
  // Arquivos estáticos e fotos do manual: cópia guardada, atualizada em segundo plano.
  e.respondWith(caches.match(req).then((guardado) => {
    const rede = fetch(req).then((r) => { const ehVideo = (r.headers.get('content-type') || '').startsWith('video/');
      if (r.status === 200 && !ehVideo) { const copia = r.clone(); caches.open(VERSAO).then((c) => c.put(req, copia)); } return r; });
    return guardado || rede;
  }));
});

// Notificação push: mostra o aviso e abre a página certa ao tocar.
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { texto: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.titulo || 'Jessica Hair Club', {
    body: d.texto || 'Você tem uma novidade no Clube.',
    icon: '/icones/icone-512.png',
    badge: '/icones/icone-512.png',
    data: { url: d.url || '/' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const destino = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((janelas) => {
    for (const j of janelas) { if ('focus' in j) { j.navigate(destino); return j.focus(); } }
    return clients.openWindow(destino);
  }));
});
