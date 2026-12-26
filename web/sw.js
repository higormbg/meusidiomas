// Service worker: guarda só o "casco" do app (HTML, CSS, JS, ícones). Nunca guarda respostas da API.

// Mantenha igual a CONFIG.VERSION (js/config.js). Mudar este valor publica uma versão nova.
const VERSION = 'mi-0.1.0';
const SHELL = [
  './', './index.html', './manifest.webmanifest', './css/app.css', './fonts/figtree.woff2',
  './js/app.js', './js/telas.js', './js/api.js', './js/ui.js', './js/config.js', './js/demo.js', './js/regras.js',
  './assets/icons/icon-192.png', './assets/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await Promise.all(SHELL.map(async (u) => {
      const res = await fetch(new Request(`${u}${u.includes('?') ? '&' : '?'}v=${VERSION}`, { cache: 'reload' }));
      if (!res.ok) throw new Error(`${u}: ${res.status}`);
      await cache.put(u, res);
    }));
    await self.skipWaiting();
  })());
});

// Só apaga os próprios caches: os outros apps ficam no mesmo endereço (higormbg.github.io).
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('mi-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.endsWith('/sw.js')) return;
  if (!url.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  event.respondWith(caches.open(VERSION).then(async (cache) => (await cache.match(event.request, { ignoreSearch: true })) || fetch(event.request)));
});

