// Service worker for the installed app.
//
// It does two things:
//   1. Keeps the app's own static files (scripts, styles, fonts, icons) on the
//      phone, so the app opens fast.
//   2. Shows /offline.html when a page cannot be loaded.
//
// It never keeps pages or data. Those always come from the network, so a
// signed-out user is never shown someone's saved page, and Supabase requests
// are not touched at all.
//
// Change VERSION to make every phone drop its saved files.
const VERSION = "v1";
const OFFLINE_CACHE = `nutri-offline-${VERSION}`;
const STATIC_CACHE = `nutri-static-${VERSION}`;
const OFFLINE_URL = "/offline.html";
// Files under /_next/static have a hash in their name, so a new build adds
// new entries. The oldest are dropped past this count.
const MAX_STATIC_ENTRIES = 150;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(OFFLINE_CACHE)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: "reload" })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = [OFFLINE_CACHE, STATIC_CACHE];
      for (const name of await caches.keys()) {
        if (!keep.includes(name)) await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // A page: always from the network. With no connection, the offline page.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const offline = await caches.match(OFFLINE_URL);
        return offline ?? Response.error();
      }),
    );
    return;
  }

  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/")
  ) {
    event.respondWith(cacheFirst(event, request));
  }
});

/** Saved copy when there is one, otherwise the network, saving the reply. */
async function cacheFirst(event, request) {
  const cache = await caches.open(STATIC_CACHE);
  const saved = await cache.match(request);
  if (saved) return saved;

  const response = await fetch(request);
  if (response.ok) {
    const copy = response.clone();
    event.waitUntil(cache.put(request, copy).then(() => trim(cache)));
  }
  return response;
}

/** Drops the oldest entries: cache.keys() lists them in the order added. */
async function trim(cache) {
  const keys = await cache.keys();
  const extra = keys.length - MAX_STATIC_ENTRIES;
  for (const key of keys.slice(0, Math.max(0, extra))) await cache.delete(key);
}
