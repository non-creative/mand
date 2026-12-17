// Mand service worker: the app opens offline (the list itself is kept in localStorage).
// Shares nikhilkunnath.online with Morsel and Qorvexa, so it only ever touches caches named mand-*.
const CACHE = 'mand-v8';
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'vendor/qrcode.js', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/apple-touch-icon.png', 'icons/icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('mand-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  e.respondWith(
    fetch(req, { cache: 'no-cache' }).then(res => {   // always ask GitHub if it changed, so updates show at once
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(new Request(url.origin + url.pathname), copy)); }
      return res;
    }).catch(() => caches.match(new Request(url.origin + url.pathname)).then(r => r || caches.match('./')))
  );
});
