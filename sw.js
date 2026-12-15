/* Peach Plan offline cache.
   App files: served from the cache straight away, refreshed in the background.
   Google Fonts: cached the first time they load. */
const CACHE = 'peach-plan-v1';
const MOVES = ['squat', 'bridge', 'thrust', 'rdl', 'pulldown', 'press', 'row', 'stepup'];
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'icons/favicon-64.png',
  'icons/apple-touch-icon.png'
].concat(MOVES.flatMap(m => ['img/' + m + '-1.webp', 'img/' + m + '-2.webp']));

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== self.location.origin && !fonts) return;

  e.respondWith(caches.open(CACHE).then(cache =>
    cache.match(req, {ignoreSearch: req.mode === 'navigate'}).then(hit => {
      const net = fetch(req).then(res => {
        if (res && (res.ok || res.type === 'opaque')) cache.put(req.mode === 'navigate' ? './' : req, res.clone());
        return res;
      });
      if (hit) {
        net.catch(() => {});
        return hit;
      }
      return net.catch(() => cache.match('./'));
    })
  ));
});
