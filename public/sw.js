/*
 * Scout service worker.
 *
 * What it does:
 *  - Keeps the offline page and app icons on the device.
 *  - Shows the offline page when a page cannot be loaded (network error).
 *  - Caches content-hashed /_next/static files so repeat visits are fast.
 *
 * What it never does:
 *  - It does not cache API responses, page HTML, or anything behind a login.
 *    Feed, profile, messages and settings data stay out of the cache, so a
 *    shared phone never shows the last user's pages offline and a new deploy
 *    is never hidden behind a stale copy.
 */
const VERSION = "scout-pwa-v1";
const OFFLINE_URL = "/offline.html";
const PRECACHE = [
  OFFLINE_URL,
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // API calls always go straight to the network and are never stored.
  if (url.pathname.startsWith("/api/")) return;

  // Page loads: network first. Only when the network is unreachable, show the
  // static offline page instead of the browser's error screen.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(VERSION);
        return (await cache.match(OFFLINE_URL)) || Response.error();
      }),
    );
    return;
  }

  // Build assets and icons are static files with unique names: cache first.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.open(VERSION).then(async (cache) => {
        const hit = await cache.match(request);
        if (hit) return hit;
        const response = await fetch(request);
        if (response && response.ok && response.type === "basic") {
          cache.put(request, response.clone());
        }
        return response;
      }),
    );
  }
});
