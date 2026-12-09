// Sorz service worker: lets the installed app open without a connection.
//
// - App files (/_next/static, icons) never change once built, so they come
//   from the cache first.
// - Pages come from the network first. Each page you open is saved, and
//   when you're offline you get the saved copy, or /offline if there's none.
// - Saved pages hold your subscriptions, so they're deleted when you land on
//   the login page (after logging out). See src/components/clear-saved-pages.tsx.
// - Everything else (server actions, data requests, Supabase) goes straight
//   to the network; Next's useOffline retries those when you're back online.
//
// Bump VERSION to drop every old cache on the next visit.

const VERSION = "v1";
const STATIC_CACHE = `sorz-static-${VERSION}`;
const PAGES_CACHE = `sorz-pages-${VERSION}`;
const OFFLINE_URL = "/offline";
const PRECACHE = [
  OFFLINE_URL,
  "/icon-192.png",
  "/icon-512.png",
  "/manifest.webmanifest",
];
// Pages that are never saved: login screens and the email link handler.
const NO_SAVE = ["/login", "/signup", "/auth/", OFFLINE_URL];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  const keep = [STATIC_CACHE, PAGES_CACHE];
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !keep.includes(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(handlePage(request, url));
  } else if (
    url.pathname.startsWith("/_next/static/") ||
    PRECACHE.includes(url.pathname)
  ) {
    event.respondWith(cacheFirst(request));
  }
});

async function handlePage(request, url) {
  try {
    const response = await fetch(request);
    const landed = new URL(response.url || request.url).pathname;
    if (landed === "/login" || landed === "/signup") {
      // Logged out (or the session ended): forget the saved pages.
      await caches.delete(PAGES_CACHE);
    } else if (
      response.ok &&
      !response.redirected &&
      // Skip one-off URLs like /subs?saved=1, so a toast isn't replayed.
      !url.search &&
      !NO_SAVE.some((path) => url.pathname.startsWith(path))
    ) {
      const cache = await caches.open(PAGES_CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    const saved = await caches.match(request, { cacheName: PAGES_CACHE });
    if (saved) return saved;
    const offline = await caches.match(OFFLINE_URL, {
      cacheName: STATIC_CACHE,
    });
    return offline ?? Response.error();
  }
}

async function cacheFirst(request) {
  const saved = await caches.match(request);
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(STATIC_CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}
