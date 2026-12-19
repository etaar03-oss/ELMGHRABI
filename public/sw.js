const CACHE_NAME = 'elmghrabi-cloud-v4';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;

  // Always bypass HTTP cache for HTML navigations so fresh bundle hashes load after deploys
  if (event.request.mode === 'navigate' || reqUrl.pathname.endsWith('.html') || reqUrl.pathname.endsWith('/')) {
    event.respondWith(
      fetch(event.request.url, { cache: 'no-store' }).catch(() => caches.match(event.request))
    );
    return;
  }

  // Never serve cached HTML as an old hashed JS/CSS bundle
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
