const CACHE = 'sa1-dt-static-v2';
self.addEventListener('install', (e) => e.waitUntil(self.skipWaiting()));
self.addEventListener('activate', (e) => {
  e.waitUntil(Promise.all([caches.delete('sa1-dt-v1'), self.clients.claim()]));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // HTML and React Server Component responses contain current production data.
  if (e.request.method !== 'GET' || url.origin !== self.location.origin ||
      !url.pathname.startsWith('/_next/static/')) return;
  const response = fetch(e.request);
  e.waitUntil(response.then(async (res) => {
    if (!res.ok || !res.headers.get('cache-control')?.includes('immutable')) return;
    const copy = res.clone();
    const cache = await caches.open(CACHE);
    await cache.put(e.request, copy);
  }).catch(() => {}));
  e.respondWith(response.catch(async () =>
    (await caches.match(e.request, { cacheName: CACHE })) || Response.error()
  ));
});
