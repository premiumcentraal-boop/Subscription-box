/* Subbox service worker: an offline shell and instant repeat visits.
   Pages: network first, cached copy when offline. Scripts, styles and images: served from cache, refreshed in the background.
   Never touches the API or other origins, so codes and passwords are never stored here. */
const CACHE = "subbox-v1";
const SHELL = ["app.html?p=web", "app.css", "app.js", "motion.js", "brands.js", "tokens.css", "icon.svg", "../site/boot.js"];

self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match("app.html?p=web"))));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => {
    const fresh = fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; });
    return hit ? (e.waitUntil(fresh.catch(() => {})), hit) : fresh;
  }));
});
