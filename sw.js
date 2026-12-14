// Con internet coge la última versión; sin internet usa la copia guardada
const CACHE = 'juegos';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/theme.css', 'css/app.css',
  'js/app.js', 'js/ui.js', 'js/themes.js', 'js/packs.js', 'js/packs-extra.js', 'js/themes-ui.js', 'js/pictures.js', 'js/photos.js', 'js/photo-titles.js',
  'games/registry.js', 'games/impostor/index.js', 'games/guessup/index.js',
  'js/party.js', 'games/bomba/index.js', 'games/prohibida/index.js', 'games/prohibida/cards.js',
  'icons/bunting.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Bungee&family=Nunito:wght@600;800&display=swap';
const isFont = url => /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url);
// Las letras se guardan para usarlas sin internet; si fallan, la app usa las del móvil
async function saveFonts(cache) {
  const res = await fetch(FONT_CSS);
  if (!res.ok) return;
  const css = await res.clone().text();
  await cache.put(FONT_CSS, res);
  await cache.addAll([...css.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]));
}
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE)
  .then(async c => { await c.addAll(FILES); await saveFonts(c).catch(() => {}); }).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (isFont(e.request.url)) return e.respondWith(caches.match(e.request, { ignoreVary: true }).then(hit => hit || fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  })));
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
