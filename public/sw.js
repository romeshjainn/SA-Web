/*
 * Personal Vault service worker — Phase 02 scaffold (requirement A03; ADR-0001 item 7: hand-written,
 * no library). Full offline app-shell caching is Phase 04; hardening is Phase 19.
 *
 * Security rules (docs/SECURITY_PRINCIPLES.md):
 * - Only an explicit allow-list is precached: the offline fallback page and the app icons.
 *   Neither contains user data. Nothing is cached opportunistically at runtime.
 * - `/api/*` requests are never intercepted or cached.
 * - Any response marked `Cache-Control: no-store` is never cached, except the precached
 *   `/offline` page: every HTML page is no-store because of the per-request CSP nonce, and the
 *   offline page is static and data-free by construction (src/app/offline/page.tsx).
 * - The new worker only activates when the page asks for it ({type: 'SKIP_WAITING'}) after the
 *   user accepted the update prompt.
 */

const CACHE_VERSION = "v1";
const CACHE_PREFIX = "pv-shell-";
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;
const OFFLINE_URL = "/offline";
const ICON_URLS = [
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
  "/icons/favicon-32.png",
  "/icons/icon.svg",
];

function isNoStore(response) {
  return /(^|,)\s*no-store\s*(,|$)/i.test(response.headers.get("cache-control") || "");
}

function isApiPath(url) {
  return url.pathname === "/api" || url.pathname.startsWith("/api/");
}

async function precache() {
  const cache = await caches.open(CACHE_NAME);

  const offline = await fetch(new Request(OFFLINE_URL, { cache: "reload", credentials: "omit" }));
  if (!offline.ok || offline.redirected) throw new Error("offline page unavailable");
  await cache.put(OFFLINE_URL, offline);

  await Promise.all(
    ICON_URLS.map(async (url) => {
      const response = await fetch(new Request(url, { cache: "reload", credentials: "omit" }));
      if (!response.ok || isNoStore(response)) throw new Error(`icon not cacheable: ${url}`);
      await cache.put(url, response);
    }),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.origin && event.origin !== self.location.origin) return;
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || isApiPath(url)) return;

  if (request.mode === "navigate") {
    // Network-first; responses are not stored. Offline → precached fallback page.
    event.respondWith(
      fetch(request).catch(async () => {
        const fallback = await caches.match(OFFLINE_URL, { cacheName: CACHE_NAME });
        return fallback || Response.error();
      }),
    );
    return;
  }

  if (ICON_URLS.includes(url.pathname)) {
    event.respondWith(
      caches
        .match(url.pathname, { cacheName: CACHE_NAME })
        .then((cached) => cached || fetch(request)),
    );
  }
});
