/* First Fly service worker — offline-first shell.
   Strategy:
   - App shell (same-origin GET navigations + build assets): stale-while-revalidate
   - Google Fonts / cross-origin: network-first with cache fallback
*/
const VERSION = "firstfly-v1";
const SHELL = `${VERSION}-shell`;
const RUNTIME = `${VERSION}-runtime`;
const PRECACHE = ["/", "/index.html", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Navigations: serve cached shell instantly, refresh in the background.
  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(SHELL);
        const cached = (await cache.match("/index.html")) || (await cache.match("/"));
        const network = fetch(req)
          .then((res) => {
            if (res && res.ok) cache.put("/index.html", res.clone());
            return res;
          })
          .catch(() => null);
        return cached || (await network) || new Response("Offline", { status: 503 });
      })(),
    );
    return;
  }

  // Same-origin assets: stale-while-revalidate.
  if (url.origin === self.location.origin) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(RUNTIME);
        const cached = await cache.match(req);
        const network = fetch(req)
          .then((res) => {
            if (res && res.ok) cache.put(req, res.clone());
            return res;
          })
          .catch(() => null);
        return cached || (await network) || new Response("", { status: 504 });
      })(),
    );
    return;
  }

  // Cross-origin (fonts etc.): network first, then cache.
  event.respondWith(
    (async () => {
      const cache = await caches.open(RUNTIME);
      try {
        const res = await fetch(req);
        if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone());
        return res;
      } catch {
        return (await cache.match(req)) || new Response("", { status: 504 });
      }
    })(),
  );
});
