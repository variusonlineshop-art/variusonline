const CACHE_NAME = "variusonline-cache-v3";
const CORE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./web-app-manifest-192x192.png",
  "./web-app-manifest-512x512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) =>
        Promise.all(
          ks.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)),
        ),
      ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;

  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin) return;

  const esCodigoOVista =
    u.pathname.endsWith(".js") ||
    u.pathname.endsWith(".html") ||
    u.pathname.endsWith(".css");

  if (esCodigoOVista) {
    e.respondWith(
      fetch(e.request)
        .then((r) => {
          if (r && r.ok) {
            const cp = r.clone();
            caches.open(CACHE_NAME).then((c) => c.put(e.request, cp));
          }
          return r;
        })
        .catch(() => caches.match(e.request)),
    );
    return;
  }

  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
