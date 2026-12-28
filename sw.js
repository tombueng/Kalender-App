// Offline-Betrieb: immer zuerst das Netz (aktuelle Version), ohne Netz die zuletzt gespeicherten Dateien.
const CACHE = 'kalender-app-1';
const FILES = ['./', 'index.html', 'css/app.css', 'icon.svg', 'favicon.ico', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  ...['app', 'birthdays', 'collage', 'designs', 'exporter', 'holidays', 'imageEditor', 'kinder', 'kinder2', 'layouts', 'render', 'store', 'util', 'zip'].map(n => `js/${n}.js`)];
const URLS = new Set(FILES.map(f => new URL(f, self.registration.scope).href));

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll([...URLS].map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kalender-app-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = e.request.url.split(/[?#]/)[0];
  if (e.request.method !== 'GET' || !URLS.has(url)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const r = await fetch(url, { cache: 'no-cache' });
      if (r.ok) e.waitUntil(cache.put(url, r.clone()));
      return r;
    } catch (err) {
      const hit = await cache.match(url);
      if (hit) return hit;
      throw err;
    }
  })());
});
