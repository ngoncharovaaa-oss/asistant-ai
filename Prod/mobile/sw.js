const CACHE = "asistant-m-v1";
const SHELL = [
  "/m/",
  "/m/index.html",
  "/m/styles.css",
  "/m/app.js",
  "/m/manifest.webmanifest",
  "/m/assets/favicon.svg",
  "/m/assets/icon-192.png",
  "/m/assets/icon-512.png",
  "/m/assets/maskable-192.png",
  "/m/assets/maskable-512.png",
  "/m/assets/asya.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put("/m/", copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match("/m/"))
    );
    return;
  }

  if (url.pathname.startsWith("/m/")) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        });
      })
    );
  }
});
