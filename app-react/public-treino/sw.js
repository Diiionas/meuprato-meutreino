// Guarda recursos estáticos do app e oferece a página inicial offline.
const scope = new URL(self.registration.scope);
const cachePrefix = 'treino-pwa:' + scope.href + ':';
const cacheName = cachePrefix + '1';
const legacyCache = 'treino-v2026-12uxP';
const shell = scope.href;
const indexPath = new URL('index.html', scope).pathname;
const base = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const staticDestinations = new Set(['script', 'style', 'image', 'font', 'manifest', 'audio', 'video', 'worker']);

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(base.map((url) => new URL(url, scope).href));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key === legacyCache || (key.startsWith(cachePrefix) && key !== cacheName))
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;

  const isShell = request.mode === 'navigate' && (url.pathname === scope.pathname || url.pathname === indexPath);
  if (!isShell && !staticDestinations.has(request.destination)) return;
  const key = isShell ? shell : request;

  const network = fetch(request);
  event.waitUntil(network.then((response) => {
    if (!response.ok || (isShell && response.redirected)) return;
    const copy = response.clone();
    return caches.open(cacheName).then((cache) => cache.put(key, copy));
  }).catch(() => {
    // Offline ou falha de armazenamento: a resposta da rede não depende do cache.
  }));

  event.respondWith(network.catch(async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(key)) || Response.error();
  }));
});
