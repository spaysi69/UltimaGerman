// Offline use when the course runs from your own web address. Pages first try the network, recordings and data come from the cache.
const V = 'ug-5';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(['./', 'index.html', 'css/app.css']))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const put = r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; };
  e.respondWith(/\/(audio\/.*\.mp3|img|fonts|vendor)/.test(u.pathname) ? caches.match(e.request).then(r => r || fetch(e.request).then(put)) : fetch(e.request).then(put).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
