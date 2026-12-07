// CovXess Group service worker (WordPress): fresh pages from the network, theme files and
// fonts from cache, and the last home page when offline.
const CACHE = 'covxess-wp-v1';
const ASSETS = '__ASSETS__';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname.includes('/wp-admin') || url.pathname.includes('/wp-login') || url.search.includes('preview=')) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => {
      if (r.ok && url.origin === location.origin) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(req, c)); }
      return r;
    }).catch(() => caches.match(req).then((m) => m || caches.match(new URL('./', self.registration.scope).href))));
    return;
  }
  const cacheable = req.url.startsWith(ASSETS) || url.hostname.endsWith('gstatic.com') || url.hostname.endsWith('googleapis.com');
  if (!cacheable) return;
  e.respondWith(caches.match(req).then((m) => m || fetch(req).then((r) => { const c = r.clone(); caches.open(CACHE).then((x) => x.put(req, c)); return r; })));
});
