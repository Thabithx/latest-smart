const CACHE_NAME = 'ls-store-static-v2';
const CDN_IMAGE_CACHE = 'ls-store-cdn-images-v1';

// Static first-party assets eligible for Cache-First / SWR caching
function isStaticAsset(url) {
  if (url.origin !== self.location.origin) return false;
  const p = url.pathname;
  return (
    p.startsWith('/assets/') ||
    p.startsWith('/models/') ||
    p.startsWith('/draco/') ||
    p.startsWith('/images/') ||
    p.endsWith('.png') ||
    p.endsWith('.webp') ||
    p.endsWith('.svg') ||
    p.endsWith('.woff2')
  );
}

// Product photo CDNs (Cloudflare R2 & Cloudinary) cached locally for instant slow-data loads
function isExternalProductImage(url) {
  return (
    url.hostname.endsWith('.r2.dev') ||
    url.hostname === 'res.cloudinary.com'
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  const keep = new Set([CACHE_NAME, CDN_IMAGE_CACHE]);
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.pathname.startsWith('/api/')) return;

  if (isExternalProductImage(url)) {
    event.respondWith(
      caches.open(CDN_IMAGE_CACHE).then((cache) =>
        cache.match(request).then((cached) => {
          if (cached) return cached;
          return fetch(request).then((networkRes) => {
            if (networkRes && (networkRes.ok || networkRes.type === 'opaque')) {
              cache.put(request, networkRes.clone()).catch(() => {});
            }
            return networkRes;
          });
        })
      )
    );
    return;
  }

  if (!isStaticAsset(url)) return;

  // Immutable hashed assets, 3D GLBs, and Draco WASM: Cache-First (instant 0ms repeat load)
  const isImmutable =
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/models/') ||
    url.pathname.startsWith('/draco/');

  if (isImmutable) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(request).then((cached) => {
          if (cached) return cached;
          return fetch(request).then((networkRes) => {
            if (networkRes && networkRes.ok && networkRes.status === 200) {
              cache.put(request, networkRes.clone()).catch(() => {});
            }
            return networkRes;
          });
        })
      )
    );
    return;
  }

  // Other static images/icons: Stale-While-Revalidate
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((networkRes) => {
            if (networkRes && networkRes.ok && networkRes.status === 200) {
              cache.put(request, networkRes.clone()).catch(() => {});
            }
            return networkRes;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    )
  );
});
