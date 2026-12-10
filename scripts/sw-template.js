// GearsGears service worker: önbellek önce (karma adlı dosyalar), sayfa için ağ önce.
const CACHE = "gg-__HASH__";
const FILES = __FILES__;
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["./", ...FILES])).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith("gg-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  if (r.mode === "navigate") {
    e.respondWith(
      fetch(r)
        .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put("./", copy)); return res; })
        .catch(() => caches.match("./", { ignoreVary: true })),
    );
    return;
  }
  if (r.url.endsWith(".pdf")) return; // büyük dosyalar önbelleğe girmez
  e.respondWith(caches.match(r.url, { ignoreVary: true }).then((hit) => hit || fetch(r)));
});
