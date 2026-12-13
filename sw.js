// Offline support: caches the app's files so it opens with no signal
// (useful in a venue basement). Bump VERSION whenever you change any file,
// so phones pick up the new version.
const VERSION = "v50";
const FILES = [
  "./", "index.html", "manifest.webmanifest", "css/style.css", "icons/icon.svg",
  "js/app.js", "js/nav.js", "js/version.js", "js/storage.js", "js/geometry.js", "js/glyphs.js",
  "js/render.js", "js/background.js", "js/thumb.js", "js/theme.js",
  "js/screens/home.js", "js/screens/stage.js", "js/screens/calibrate.js",
  "js/screens/builder.js", "js/screens/settings.js",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// Network first, cache as fallback: you always get the newest files when online.
// "no-cache" makes the browser check with the server every time instead of
// reusing its own copy (GitHub Pages lets browsers keep files for 10 minutes,
// which made updates look like they hadn't arrived).
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const sameOrigin = new URL(e.request.url).origin === location.origin;
  const req = sameOrigin ? new Request(e.request.url, { cache: "no-cache", credentials: "same-origin" }) : e.request;
  e.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
