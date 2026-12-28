// Guarda o app no aparelho para abrir sem internet
const V = 'tarefas-fe74eb71', ARQ = ['./', 'index.html', 'core.js', 'dados.js', 'base.js', 'telas.js', 'tarefa.js', 'acoes.js', 'style.css', 'icone-180.png', 'icone-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(ARQ.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('tarefas-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => (await c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
