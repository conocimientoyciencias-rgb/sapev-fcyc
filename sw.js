const CACHE_NAME = "sapev-shell-v41";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./sapev-geo.js",
  "./sapev-flags.js",
  "./sapev-i18n.js?v=4",
  "./sapev-portal.js?v=13",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith("/firebase-applet-config.json")) return;
  if (url.pathname.endsWith("/sapev-firebase.js")) return;
  if (url.pathname.toLowerCase().endsWith(".pdf")) return;

  const isStaticAsset =
    url.pathname.endsWith("/sapev-geo.js") ||
    url.pathname.endsWith("/sapev-flags.js") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".webmanifest");

  if (isStaticAsset) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          const cc = String(res && res.headers ? (res.headers.get("cache-control") || "") : "").toLowerCase();
          if (res && res.status === 200 && !cc.includes("no-store")) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  // Network-first (revalidating HTTP cache) for HTML and app scripts; respect Cache-Control: no-store
  event.respondWith(
    fetch(req, { cache: "no-cache" })
      .then((res) => {
        const cc = String(res && res.headers ? (res.headers.get("cache-control") || "") : "").toLowerCase();
        if (res && res.status === 200 && !cc.includes("no-store")) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match("./index.html")))
  );
});
