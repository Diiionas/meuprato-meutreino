/* Recebe o aviso mesmo com a página fechada: mostra a notificação e anota a hora em que chegou. */
importScripts('./dados.js');
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  const chegou = Date.now();
  e.waitUntil((async () => {
    // sempre mostra algo: o iPhone cancela a inscrição de quem recebe avisos e não mostra
    await self.registration.showNotification('Descanso terminado', { body: 'Hora da próxima série.', icon: './icone.png', silent: false });
    const p = await ler('pendente');
    if (!p) return;
    await gravar('pendente', null);
    const L = (await ler('testes')) || [];
    L.push({ id: p.fim, segundos: p.segundos, atraso: Math.round((chegou - p.fim) / 100) / 10 });
    await gravar('testes', L);
    for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage('chegou');
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => { const [c] = await self.clients.matchAll({ type: 'window' }); return c ? c.focus() : self.clients.openWindow('./'); })());
});
