/* РетроКарта service worker */
const SHELL = 'rk-shell-v1';
const TILES = 'rk-tiles-v1';
const PRECACHE = [
  './',
  './index.html',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js'
];
const TILE_RE = /\/\d+\/\d+\/\d+(?:\.png|\.jpg|\.jpeg)?(?:\?|$)|\/tile\/\d+\/\d+\/\d+/;
const SWR_HOSTS = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'upload.wikimedia.org', 'commons.wikimedia.org'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(SHELL);
    await Promise.allSettled(PRECACHE.map(u => c.add(new Request(u, { mode: 'cors', credentials: 'omit' }))));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== SHELL && k !== TILES).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

async function trim(c, max) {
  const k = await c.keys();
  if (k.length > max) await Promise.all(k.slice(0, k.length - max).map(x => c.delete(x)));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try { const r = await fetch(req); const c = await caches.open(SHELL); c.put('./index.html', r.clone()); return r; }
      catch (err) { const c = await caches.open(SHELL); return (await c.match('./index.html')) || (await c.match('./')) || Response.error(); }
    })());
    return;
  }

  const isTile = TILE_RE.test(url.pathname) && (url.hostname.includes('openstreetmap') || url.hostname.includes('arcgisonline') || url.hostname.includes('mapwarper') || url.hostname.includes('wikimedia') || /\/\d+\/\d+\/\d+/.test(url.pathname));
  if (isTile) {
    e.respondWith((async () => {
      const c = await caches.open(TILES);
      const hit = await c.match(req);
      if (hit) return hit;
      try { const r = await fetch(req); if (r && (r.ok || r.type === 'opaque')) { c.put(req, r.clone()).then(() => trim(c, 900)); } return r; }
      catch (err) { return Response.error(); }
    })());
    return;
  }

  if (SWR_HOSTS.includes(url.hostname)) {
    e.respondWith((async () => {
      const c = await caches.open(SHELL);
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => null);
      return hit || (await net) || Response.error();
    })());
  }
});
