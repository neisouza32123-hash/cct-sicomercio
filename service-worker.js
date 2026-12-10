const CACHE="cct-sicomercio-26-27-v2";
const ASSETS=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","logo-sicomercio.png","organizar-escalas.html"];

self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("cct-sicomercio-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.mode === "navigate") {
    const scope = new URL(self.registration.scope);
    const url = new URL(req.url);
    if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
    const cacheKey = new URL(url.pathname, scope.origin).href;
    event.respondWith(
      fetch(req)
        .then(async resp => {
          if (resp.ok) {
            const copy = resp.clone();
            try {
              const cache = await caches.open(CACHE);
              await cache.put(cacheKey, copy);
            } catch {
              // A falha do cache não impede a resposta online.
            }
          }
          return resp;
        })
        .catch(() => caches.match(cacheKey))
    );
    return;
  }
  event.respondWith(
    caches.match(req).then(cached => {
      const network = fetch(req)
        .then(resp => {
          const copy = resp.clone();
          caches.open(CACHE).then(cache => cache.put(req, copy));
          return resp;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
