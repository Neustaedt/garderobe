// Legt die komplette App beim ersten Öffnen auf dem Gerät ab. Danach wird nichts mehr aus dem Netz benötigt.
// Nach Änderungen am Code VERSION erhöhen, damit Geräte die neue Fassung holen.
const VERSION = 'garderobe-1';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'fonts/instrument-sans.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/app.js', 'js/backup.js', 'js/config.js', 'js/db.js', 'js/images.js', 'js/store.js', 'js/ui.js',
  'js/color/harmony.js', 'js/color/pairs.js', 'js/color/palette.js', 'js/color/space.js', 'js/outfits/generator.js',
  'js/views/colors.js', 'js/views/editor.js', 'js/views/item.js', 'js/views/outfits.js', 'js/views/settings.js', 'js/views/wardrobe.js',
  'js/vision/analyse.js', 'js/vision/colors.js', 'js/vision/index.js', 'js/vision/kmeans.js', 'js/vision/maxflow.js', 'js/vision/segment.js', 'js/vision/worker.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('garderobe-') && x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
