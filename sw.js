const CACHE_PREFIX = 'sam-mag-baeume-';
const CACHE_NAME = `${CACHE_PREFIX}v10`;
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './manifest.json?v=9',
  './icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);

  if (request.method !== 'GET' || requestUrl.origin !== self.location.origin) {
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    let response;

    try {
      response = await fetch(request);
    } catch (networkError) {
      const cachedResponse = await cache.match(request);
      if (cachedResponse) return cachedResponse;

      if (request.mode === 'navigate') {
        const appShellUrl = new URL('./index.html', self.registration.scope);
        const appShell = await cache.match(appShellUrl.href);
        if (appShell) return appShell;
      }

      throw networkError;
    }

    if (response.ok) {
      try {
        await cache.put(request, response.clone());
      } catch (cacheError) {
        console.warn('Service Worker konnte die Antwort nicht cachen:', cacheError);
      }
    }

    return response;
  })());
});
