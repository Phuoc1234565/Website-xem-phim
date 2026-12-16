// Bump the version whenever the offline page or its artwork changes.
const PREFIX = "phimai-offline-v";
const CACHE = PREFIX + "1";
const OFFLINE = "/offline.html";
const ICONS = ["/icons/phim-192.png", "/icons/phim-512.png", "/icons/phim-maskable-512.png"];

self.addEventListener("install", event => {
  // These four public files are the only writes to Cache Storage. Never
  // forward a session cookie or follow a redirect to a dynamic page.
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(
    [OFFLINE, ...ICONS].map(path => new Request(path, {
      credentials: "omit", redirect: "error", cache: "no-store",
    })),
  )));
});

self.addEventListener("message", event => {
  if (event.data === "ACTIVATE_UPDATE") event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(name => name.startsWith(PREFIX) && name !== CACHE);
    await Promise.all(old.map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET" || request.headers.has("range")) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.destination === "image" && !url.search && ICONS.includes(url.pathname)) {
    event.respondWith(caches.match(url.pathname, { cacheName: CACHE })
      .then(icon => icon || fetch(request)));
    return;
  }
  // Leave API, Auth callbacks, RSC, media, preview and all writes to the
  // browser. Only full app navigations get a fallback on a network failure.
  if (request.mode !== "navigate" || request.destination !== "document") return;
  if (/^\/(?:api|auth|media|_next)(?:\/|$)/.test(url.pathname)) return;
  event.respondWith(fetch(request, { cache: "no-store" }).catch(async () =>
    (await caches.match(OFFLINE, { cacheName: CACHE })) || Response.error(),
  ));
});
