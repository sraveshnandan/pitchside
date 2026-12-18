const C = "pitchside-v1";
const FILES = ["./", "./index.html", "./style.css", "./script.js", "./icon-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); self.skipWaiting() });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))) });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return; // API calls always go to the network
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});
