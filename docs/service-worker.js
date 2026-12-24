const cachePrefix = 'tallyspace-phone-playtest-';
const cacheName = cachePrefix + '5e920a2d51f346b6';
const appFiles = ['./index.html', './offline.js', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const scope = self.registration.scope;
const home = new URL('./index.html', scope).href;
const appURLs = new Set(appFiles.map((file) => new URL(file, scope).href));

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(appFiles.map((file) => new Request(new URL(file, scope), { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const cacheKeys = await caches.keys();
    await Promise.all(cacheKeys.filter((key) => key.startsWith(cachePrefix) && key !== cacheName)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = '';
  const file = url.href === scope ? home : url.href;
  if (!appURLs.has(file)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(file)) ?? fetch(event.request);
  })());
});
