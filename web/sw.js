/* Funzionamento offline: prima prova la rete (per ricevere gli aggiornamenti), poi la copia salvata. */
const CACHE = 'castle-crack';
const FILES = ['./', 'index.html', 'logic.js', 'scene3d.js', 'ui.js', 'version.js', 'manifest.json', 'icona-180.png', 'icona-192.png', 'icona-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
