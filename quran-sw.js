self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window' }).then(w => w[0] ? w[0].focus() : clients.openWindow('./')));
});

const APP = 'quran-app', DATOS = 'quran-datos';
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(APP).then(c => c.addAll(['./'])));
});
self.addEventListener('activate', e => e.waitUntil(clients.claim()));

self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || req.headers.has('range') || u.hostname === 'cdn.islamic.network') return;
  const fijo = (u.hostname === 'api.alquran.cloud' && /\/(surah|ayah)/.test(u.pathname)) || u.hostname.startsWith('fonts.');
  const nombre = u.origin === location.origin ? APP : DATOS;
  e.respondWith((async () => {
    const caja = await caches.open(nombre);
    const guardado = await caja.match(req, { ignoreSearch: req.mode === 'navigate' });
    if (fijo && guardado) return guardado;
    try {
      const r = await fetch(req);
      if (r.ok || r.type === 'opaque') caja.put(req, r.clone()).catch(() => {});
      return r;
    } catch (err) {
      if (guardado) return guardado;
      if (req.mode === 'navigate') return caja.match('./');
      throw err;
    }
  })());
});

