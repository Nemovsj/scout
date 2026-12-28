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
const VERSION = "scout-pwa-v2";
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

/*
 * Team push notifications. The server sends a small JSON payload:
 * { title, body, url, tag }. Nothing is cached here; a tap opens (or focuses)
 * the team page in a normal window so the user sees the live, login-gated app.
 */
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (error) {
    data = { title: "Scout", body: event.data ? event.data.text() : "" };
  }

  const title = typeof data.title === "string" && data.title ? data.title : "Scout";
  const options = {
    body: typeof data.body === "string" ? data.body : "",
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    data: {
      url:
        typeof data.url === "string" && data.url.startsWith("/") ? data.url : "/teams",
    },
  };
  if (typeof data.tag === "string" && data.tag) {
    options.tag = data.tag;
    options.renotify = true;
  }

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const path = typeof data.url === "string" && data.url.startsWith("/") ? data.url : "/teams";
  const targetUrl = new URL(path, self.location.origin).href;

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        for (const client of clients) {
          const url = new URL(client.url);
          if (url.origin !== self.location.origin) continue;
          if ("focus" in client) {
            if (url.href !== targetUrl && "navigate" in client) {
              client.navigate(targetUrl).catch(() => {});
            }
            return client.focus();
          }
        }
        return self.clients.openWindow(targetUrl);
      }),
  );
});
