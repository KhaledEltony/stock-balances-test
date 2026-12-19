const V = "uac-stock-test-v13";
const SHELL = ["./", "index.html", "manifest.webmanifest", "data.csv", "dict.csv", "desc-ar.json"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  // balances data: network only, never cached by the service worker
  if (u.pathname.endsWith("data.csv")) return;
  // الصفحة نفسها: من الشبكة الأول عشان أي تحديث يظهر فورًا، ولو مفيش نت نستخدم النسخة المحفوظة
  if (e.request.mode === "navigate" || u.pathname.endsWith("index.html")) {
    e.respondWith(
      fetch(e.request).then(r => {
        if (r && r.ok) caches.open(V).then(c => c.put(e.request, r.clone()));
        return r;
      }).catch(() => caches.match(e.request).then(hit => hit || caches.match("index.html")))
    );
    return;
  }
  // باقي الملفات: من الكاش الأول مع تحديث في الخلفية
  e.respondWith(caches.match(e.request).then(hit => {
    const net = fetch(e.request).then(r => {
      if (r && r.ok) caches.open(V).then(c => c.put(e.request, r.clone()));
      return r;
    }).catch(() => hit);
    return hit || net;
  }));
});
