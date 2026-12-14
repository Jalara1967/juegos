// Con internet coge la última versión; sin internet usa la copia guardada
const CACHE = 'juegos';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/theme.css', 'css/app.css',
  'js/app.js', 'js/ui.js', 'js/themes.js', 'js/packs.js', 'js/packs-extra.js', 'js/themes-ui.js', 'js/pictures.js',
  'games/registry.js', 'games/impostor/index.js', 'games/guessup/index.js',
  'js/party.js', 'games/bomba/index.js', 'games/prohibida/index.js', 'games/prohibida/cards.js',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
