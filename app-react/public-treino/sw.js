// A versão offline é montada com os arquivos do mesmo build do Vite.
importScripts('./pwa-build.js');

const scope = new URL(self.registration.scope);
const cachePrefix = 'treino-pwa:' + scope.href + ':';
const cacheName = cachePrefix + '2-' + self.PWA_BUILD.build;
const legacyCache = 'treino-v2026-12uxP';
const shell = scope.href;
const indexPath = new URL('index.html', scope).pathname;
const base = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const baseUrls = base.map((url) => new URL(url, scope).href);
const precache = new Set([...baseUrls, ...self.PWA_BUILD.arquivos.map((url) => new URL(url, scope).href)]);
const staticDestinations = new Set(['script', 'style', 'image', 'font', 'manifest', 'audio', 'video', 'worker']);

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...precache].map((url) => new Request(url, {
      cache: baseUrls.includes(url) ? 'reload' : 'default',
    })));
    // A atualização espera as abas da versão anterior fecharem.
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
  if (request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname) || request.headers.has('range')) return;

  const isShell = request.mode === 'navigate' && (url.pathname === scope.pathname || url.pathname === indexPath);
  if (!isShell && !staticDestinations.has(request.destination)) return;
  if (isShell) {
    // A navegação online continua atual, e o HTML offline continua compatível com os arquivos instalados.
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(cacheName);
      return (await cache.match(shell)) || Response.error();
    }));
    return;
  }

  if (precache.has(url.href)) {
    event.respondWith(caches.open(cacheName)
      .then((cache) => cache.match(request))
      .catch(() => undefined)
      .then((response) => response || fetch(request)));
    return;
  }

  const network = fetch(request);
  event.waitUntil(network.then((response) => {
    if (!response.ok) return;
    const copy = response.clone();
    return caches.open(cacheName).then((cache) => cache.put(request, copy));
  }).catch(() => {
    // Offline ou falha de armazenamento: a resposta da rede não depende do cache.
  }));

  event.respondWith(network.catch(async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(request)) || Response.error();
  }));
});

// Aviso de fim do descanso (src/apps/treino/avisoDescanso.ts): chega sem conteúdo, mesmo com o app fechado.
self.addEventListener('push', (event) => {
  event.waitUntil((async () => {
    const padrao = { titulo: 'Descanso terminado', corpo: 'Hora da próxima série.' };
    const textos = await caches.match('./aviso-textos', { cacheName: 'mt-aviso-textos' }).then((r) => r && r.json()).catch(() => null) || padrao;
    for (const antigo of await self.registration.getNotifications().catch(() => [])) antigo.close();
    // Sempre mostra algo: o iPhone cancela a inscrição de quem recebe um aviso e não o mostra.
    await self.registration.showNotification(textos.titulo, { body: textos.corpo, icon: './icon-192.png', silent: false });
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const [aberta] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    return aberta ? aberta.focus() : self.clients.openWindow('./');
  })());
});
