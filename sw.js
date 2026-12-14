// 電波のない現場でも開けるように、画面のファイルを端末にしまっておく
const CACHE = "kfj-flightlog-v10";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./kfj-logo.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // 地図・住所・天気の問い合わせは、いつも新しいものを使うので端末にしまわない
  if (url.hostname.endsWith("gsi.go.jp") || url.hostname.endsWith("jma.go.jp") || url.hostname.endsWith("google.com")) return;
  // 自分のファイルと文字（フォント）は、まず端末から出し、裏で新しくする
  e.respondWith(
    caches.match(req, { ignoreSearch: url.origin === self.location.origin }).then(hit => {
      const net = fetch(req).then(res => {
        if (res && (res.ok || res.type === "opaque")) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
