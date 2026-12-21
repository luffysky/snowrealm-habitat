// 每次部署自動產生新版號的 sw.js，舊快取在 activate 時全清，
// PWA 不會卡在舊版。版號來源：Vercel commit SHA，否則 build 時間。
import { writeFileSync } from "node:fs";
const version = (process.env.VERCEL_GIT_COMMIT_SHA || "").slice(0, 12) ||
  `build-${new Date().toISOString().replace(/[^0-9]/g, "").slice(0, 14)}`;
const sw = `/* SnowRealm Habitat service worker — generated at build, do not edit.
   Pages: network-first (no-store). Hashed static: cache-first.
   Unhashed assets: stale-while-revalidate. Private/API: never cached. */
const VERSION = "habitat-${version}";
const STATIC_CACHE = VERSION + "-static";
const PAGE_CACHE = VERSION + "-pages";
const PRECACHE = ["/", "/icons/icon-192.png", "/icons/icon-512.png", "/manifest.webmanifest"];
const NEVER_CACHE = [/^\\/api\\//, /^\\/gift\\//, /^\\/login/, /^\\/account/, /^\\/habitat/, /^\\/collection/, /^\\/admin/];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (NEVER_CACHE.some((re) => re.test(url.pathname))) return;
  const hashed = url.pathname.startsWith("/_next/static/");
  const asset = url.pathname.startsWith("/assets/") || url.pathname.startsWith("/icons/") ||
    /\\.(?:png|jpg|jpeg|webp|avif|ico|woff2?)$/.test(url.pathname);
  if (hashed) {
    event.respondWith(caches.match(request).then((hit) => hit || fetch(request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(STATIC_CACHE).then((c) => c.put(request, copy)); }
      return res;
    })));
    return;
  }
  if (asset) { // stale-while-revalidate：先給快取，背景更新，下次就是新圖
    event.respondWith(caches.match(request).then((hit) => {
      const fresh = fetch(request).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(STATIC_CACHE).then((c) => c.put(request, copy)); }
        return res;
      }).catch(() => hit);
      return hit || fresh;
    }));
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(fetch(request, { cache: "no-store" }).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(PAGE_CACHE).then((c) => c.put(request, copy)); }
      return res;
    }).catch(() => caches.match(request).then((hit) => hit || caches.match("/"))));
  }
});
`;
writeFileSync(new URL("../public/sw.js", import.meta.url), sw);
console.log(`gen-sw: VERSION habitat-${version}`);
