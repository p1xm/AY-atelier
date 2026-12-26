// الشبكة أولًا حتى تظهر التحديثات فورًا، والنسخة المحفوظة عند انقطاع الإنترنت.
const CACHE = "ay-v1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin || request.headers.has("range")) return;
  e.respondWith(
    fetch(request).then((res) => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(request, copy))); }
      return res;
    }).catch(async () => (await caches.match(request)) || Response.error())
  );
});
