// EdEx kiosk service worker: after the first online load the whole app works offline.
// Bump VERSION to drop old caches after a deploy.
const VERSION = "edex-v2";
const PRECACHE = ["/", "/manifest.webmanifest", "/brand/logo.png", "/icons/icon-192.png", "/icons/icon-512.png"];
const STATIC_RE = /\/_next\/static\/[^"'\s)\\]+/g;

async function precacheApp() {
  const cache = await caches.open(VERSION);
  await cache.addAll(PRECACHE);
  let routes = [];
  try {
    routes = await (await fetch("/offline-routes", { cache: "no-store" })).json();
  } catch {
    return;
  }
  // Cache each page's HTML plus the build assets it references (JS, CSS, and fonts inside CSS).
  const assets = new Set();
  await Promise.allSettled(
    routes.map(async (path) => {
      const res = await fetch(path, { cache: "no-store" });
      if (!res.ok) return;
      await cache.put(path, res.clone());
      for (const m of (await res.text()).match(STATIC_RE) ?? []) assets.add(m);
    }),
  );
  const css = [...assets].filter((a) => a.endsWith(".css"));
  await Promise.allSettled(
    css.map(async (href) => {
      const text = await (await fetch(href)).text();
      for (const m of text.match(STATIC_RE) ?? []) assets.add(m);
    }),
  );
  await Promise.allSettled([...assets].map((a) => cache.add(a)));
}

self.addEventListener("install", (event) => {
  event.waitUntil(precacheApp().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function putCopy(request, res) {
  if (res.ok) {
    const copy = res.clone();
    caches.open(VERSION).then((c) => c.put(request, copy));
  }
  return res;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  // RSC payloads for client navigation: network only. Failing fast makes Next fall back
  // to a full page load, which the navigation branch below serves from cache.
  if (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) {
    event.respondWith(fetch(request).catch(() => Response.error()));
    return;
  }

  // Pages: network-first, cached copy when offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => putCopy(url.pathname, res))
        .catch(async () => (await caches.match(url.pathname)) || (await caches.match("/")) || Response.error()),
    );
    return;
  }

  // Hashed build assets and public files: cache-first.
  if (url.pathname.startsWith("/_next/static/") || /\.(png|jpg|jpeg|svg|webp|woff2?|json|mp3|ogg)$/.test(url.pathname)) {
    event.respondWith(caches.match(request).then((hit) => hit || fetch(request).then((res) => putCopy(request, res))));
    return;
  }

  // Anything else (manifest, icons route): network-first with cache fallback.
  event.respondWith(
    fetch(request)
      .then((res) => putCopy(request, res))
      .catch(() => caches.match(request).then((hit) => hit || Response.error())),
  );
});
