// Offline service worker for browser / PWA hosting. The Android WebView serves all assets from
// the APK with LOAD_NO_CACHE and does not rely on this worker.
const VERSION = 'partflow-v2.0.0';
const CORE = [
  './', './index.html', './offline.html', './manifest.webmanifest', './style.css', './tokens.css',
  './theme.js', './tokens.js', './nav.js', './model.js', './app.js', './mark.svg',
  './icons/favicon.svg', './icons/icon.svg', './icons/icon-maskable.svg', './icons/icon-monochrome.svg',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-192.png', './icons/maskable-512.png',
  './icons/apple-touch-180.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('partflow-') && key !== VERSION).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/qr.svg')) {
    // Dynamic QR payloads are generated locally; never cache them in SW.
    event.respondWith(fetch(req).catch(() => new Response('', { status: 503 })));
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const cached = await cache.match(req);
    if (req.mode === 'navigate') {
      try {
        const fresh = await fetch(req);
        if (fresh.ok) { cache.put(req, fresh.clone()); return fresh; }
      } catch {}
      return cached || await cache.match('./offline.html');
    }
    if (cached) return cached;
    const fresh = await fetch(req);
    if (fresh.ok) cache.put(req, fresh.clone());
    return fresh;
  })());
});
