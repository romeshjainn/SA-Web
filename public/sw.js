/* Vault service worker. Caches static assets; caches page shells only while offline access is on; never vault data. */
"use strict";

// <sw-rules> generated from lib/pwa/sw-rules.ts — kept identical by tests/pwa/sw-sync.test.ts
const SW_VERSION = "v1";
const CACHE_PREFIX = "vault-";
const SHELL_CACHE = CACHE_PREFIX + "shell-" + SW_VERSION;
const STATIC_CACHE = CACHE_PREFIX + "static-" + SW_VERSION;
const SHELL_CACHE_PREFIX = CACHE_PREFIX + "shell-";
const CURRENT_CACHES = [SHELL_CACHE, STATIC_CACHE];
const MAX_SHELL_ENTRIES = 40;
const MAX_STATIC_ENTRIES = 300;
const NEVER_CACHE_PREFIXES = ["/api", "/s", "/login"];
const OFFLINE_FALLBACK_PREFIXES = ["/login"];
const NEVER_CACHE_EXACT = ["/sw.js", "/manifest.webmanifest"];
const STATIC_PREFIXES = ["/_next/static/", "/icons/"];
const STATIC_EXACT = ["/favicon.ico"];
function matchesRoute(pathname, route) {
    return pathname === route || pathname.startsWith(route + "/");
}
function isNeverCachedPath(pathname) {
    if (NEVER_CACHE_EXACT.indexOf(pathname) !== -1)
        return true;
    return NEVER_CACHE_PREFIXES.some((route) => matchesRoute(pathname, route));
}
function hasOfflineFallbackOnly(pathname) {
    return OFFLINE_FALLBACK_PREFIXES.some((route) => matchesRoute(pathname, route));
}
function isImmutableAssetPath(pathname) {
    return pathname.startsWith("/_next/static/");
}
function isStaticAssetPath(pathname) {
    if (STATIC_EXACT.indexOf(pathname) !== -1)
        return true;
    return STATIC_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}
function isRscRequest(url, headers) {
    return (url.searchParams.has("_rsc") ||
        headers.get("rsc") !== null ||
        headers.get("next-router-prefetch") !== null ||
        headers.get("next-action") !== null);
}
function classifyRequest(request, origin) {
    if (request.method !== "GET")
        return "bypass";
    let url;
    try {
        url = new URL(request.url);
    }
    catch {
        return "bypass";
    }
    if (url.origin !== origin)
        return "bypass";
    if (url.protocol !== "https:" && url.protocol !== "http:")
        return "bypass";
    if (request.headers.get("range") !== null)
        return "bypass";
    if (request.headers.get("authorization") !== null)
        return "bypass";
    if (isRscRequest(url, request.headers))
        return "bypass";
    const isDocument = request.mode === "navigate" && (request.destination === "document" || request.destination === "");
    if (hasOfflineFallbackOnly(url.pathname))
        return isDocument ? "network" : "bypass";
    if (isNeverCachedPath(url.pathname))
        return "bypass";
    if (isStaticAssetPath(url.pathname))
        return "static";
    if (url.pathname.startsWith("/_next/"))
        return "bypass";
    return isDocument ? "navigation" : "bypass";
}
const NEXT_DYNAMIC_CACHE_CONTROL = "private, no-cache, no-store, max-age=0, must-revalidate";
function hasNoStoreOrPrivate(cacheControl) {
    return /(^|[\s,])(no-store|private)($|[\s,=])/.test(cacheControl);
}
function carriesAuthNoStore(headers) {
    const pragma = (headers.get("pragma") || "").toLowerCase();
    const expires = (headers.get("expires") || "").trim();
    return pragma.indexOf("no-cache") !== -1 || expires === "0";
}
function isNextDynamicShell(headers) {
    const cacheControl = (headers.get("cache-control") || "").trim().toLowerCase();
    return cacheControl === NEXT_DYNAMIC_CACHE_CONTROL && !carriesAuthNoStore(headers);
}
function isCacheableResponse(response, strategy) {
    if (strategy === "bypass" || strategy === "network")
        return false;
    if (response.status !== 200)
        return false;
    if (response.type !== "basic")
        return false;
    if (response.redirected)
        return false;
    if ((response.headers.get("vary") || "").indexOf("*") !== -1)
        return false;
    const cacheControl = (response.headers.get("cache-control") || "").toLowerCase();
    if (strategy === "static")
        return !hasNoStoreOrPrivate(cacheControl);
    const contentType = (response.headers.get("content-type") || "").toLowerCase();
    if (!contentType.startsWith("text/html"))
        return false;
    if (carriesAuthNoStore(response.headers))
        return false;
    return !hasNoStoreOrPrivate(cacheControl) || isNextDynamicShell(response.headers);
}
function shellCacheKey(requestUrl) {
    const url = new URL(requestUrl);
    return url.origin + url.pathname;
}
function isWarmableUrl(candidate, origin) {
    if (typeof candidate !== "string" || candidate.length === 0 || candidate.length > 512)
        return false;
    let url;
    try {
        url = new URL(candidate, origin);
    }
    catch {
        return false;
    }
    if (url.origin !== origin || url.search !== "" || url.hash !== "")
        return false;
    if (isNeverCachedPath(url.pathname) || url.pathname.startsWith("/_next/"))
        return false;
    return !isStaticAssetPath(url.pathname);
}
function isObsoleteCache(name) {
    return name.startsWith(CACHE_PREFIX) && CURRENT_CACHES.indexOf(name) === -1;
}
function escapeHtml(value) {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}
const OFFLINE_PAGE_CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
function offlinePageHtml(pathname) {
    const retry = escapeHtml(pathname.startsWith("/") && !pathname.startsWith("//") ? pathname : "/");
    return ('<!doctype html><html lang="en"><head><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">' +
        '<meta name="theme-color" media="(prefers-color-scheme: light)" content="#f7f9fc">' +
        '<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0b0d12">' +
        '<meta name="robots" content="noindex"><title>Offline · Vault</title><style>' +
        ":root{color-scheme:light dark;--bg:oklch(0.982 0.004 255);--fg:oklch(0.19 0.02 262);--card:oklch(1 0 0);" +
        "--muted:oklch(0.5 0.016 260);--border:oklch(0.918 0.007 258);--primary:oklch(0.4 0.1 265);--primary-fg:oklch(0.985 0.004 250)}" +
        "@media (prefers-color-scheme:dark){:root{--bg:oklch(0.16 0.01 260);--fg:oklch(0.96 0.005 250);--card:oklch(0.205 0.012 260);" +
        "--muted:oklch(0.7 0.012 255);--border:oklch(1 0 0 / 9%);--primary:oklch(0.8 0.09 265);--primary-fg:oklch(0.18 0.035 265)}}" +
        "*{box-sizing:border-box}body{margin:0;min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:max(16px,env(safe-area-inset-top)) 16px max(16px,env(safe-area-inset-bottom));" +
        "background:var(--bg);color:var(--fg);font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif;-webkit-font-smoothing:antialiased}" +
        "main{width:100%;max-width:400px;border:1px solid var(--border);border-radius:12px;background:var(--card);padding:24px;text-align:center}" +
        ".mark{display:inline-flex;width:40px;height:40px;align-items:center;justify-content:center;border-radius:10px;background:var(--primary);color:var(--primary-fg)}" +
        "h1{margin:16px 0 6px;font-size:18px;font-weight:600;letter-spacing:-0.01em}p{margin:0;font-size:14px;line-height:1.55;color:var(--muted)}" +
        ".actions{display:flex;flex-direction:column;gap:8px;margin-top:20px}" +
        "a{display:flex;min-height:44px;align-items:center;justify-content:center;border-radius:8px;font-size:14px;font-weight:500;text-decoration:none}" +
        ".primary{background:var(--primary);color:var(--primary-fg)}.secondary{border:1px solid var(--border);color:var(--fg)}" +
        "a:focus-visible{outline:2px solid var(--primary);outline-offset:2px}" +
        "</style></head><body><main>" +
        '<span class="mark" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M2 2l20 20"/><path d="M5.78 5.78A6 6 0 0 0 7 17h10"/><path d="M21 15.3A4.5 4.5 0 0 0 17.5 9h-1.79A7 7 0 0 0 9.4 4.6"/></svg></span>' +
        "<h1>You're offline</h1>" +
        "<p>This page isn't saved on this device. Reconnect to open it.</p>" +
        '<div class="actions"><a class="primary" href="' +
        retry +
        '">Try again</a>' +
        (retry === "/" ? "" : '<a class="secondary" href="/">Go to overview</a>') +
        "</div>" +
        "</main></body></html>");
}
// </sw-rules>

const OFFLINE_HEADERS = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store",
  "Content-Security-Policy": OFFLINE_PAGE_CSP,
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let index = 0; index < keys.length - maxEntries; index += 1) {
    await cache.delete(keys[index]);
  }
}

async function isShellEnabled() {
  return caches.has(SHELL_CACHE);
}

async function storeShell(url, response) {
  if (await isShellEnabled()) await storeResponse(SHELL_CACHE, shellCacheKey(url), response, MAX_SHELL_ENTRIES);
}

async function carryShellOptIn() {
  const names = await caches.keys();
  if (names.some((name) => name.startsWith(SHELL_CACHE_PREFIX))) await caches.open(SHELL_CACHE);
}

async function storeResponse(cacheName, key, response, maxEntries) {
  try {
    const cache = await caches.open(cacheName);
    await cache.put(key, response);
    await trimCache(cacheName, maxEntries);
  } catch {
    return;
  }
}

async function warmUrls(urls) {
  const origin = self.location.origin;
  const unique = Array.from(new Set(urls.filter((url) => isWarmableUrl(url, origin)))).slice(0, MAX_SHELL_ENTRIES);
  for (const candidate of unique) {
    if (!(await isShellEnabled())) return;
    const url = new URL(candidate, origin).href;
    try {
      const response = await fetch(url, { credentials: "same-origin", redirect: "follow", cache: "no-cache" });
      if (isCacheableResponse(response, "navigation")) {
        await storeShell(url, response);
      }
    } catch {
      return;
    }
  }
}

async function clearAllCaches() {
  const names = await caches.keys();
  await Promise.all(names.filter((name) => name.startsWith(CACHE_PREFIX)).map((name) => caches.delete(name)));
}

function offlineResponse(request) {
  return new Response(offlinePageHtml(new URL(request.url).pathname), { status: 503, headers: OFFLINE_HEADERS });
}

async function fetchNavigation(event) {
  const preload = event.preloadResponse ? await event.preloadResponse : undefined;
  return preload || fetch(event.request);
}

async function handleNetworkNavigation(event) {
  try {
    return await fetchNavigation(event);
  } catch {
    return offlineResponse(event.request);
  }
}

async function handleNavigation(event) {
  const request = event.request;
  try {
    const response = await fetchNavigation(event);
    if (isCacheableResponse(response, "navigation")) {
      event.waitUntil(storeShell(request.url, response.clone()));
    }
    return response;
  } catch {
    if (await isShellEnabled()) {
      const cache = await caches.open(SHELL_CACHE);
      const cached = await cache.match(shellCacheKey(request.url));
      if (cached) return cached;
    }
    return offlineResponse(request);
  }
}

async function handleStatic(event) {
  const request = event.request;
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  if (cached && isImmutableAssetPath(new URL(request.url).pathname)) return cached;
  const network = fetch(request)
    .then((response) => {
      if (isCacheableResponse(response, "static")) {
        return storeResponse(STATIC_CACHE, request, response.clone(), MAX_STATIC_ENTRIES).then(() => response);
      }
      return response;
    })
    .catch(() => undefined);
  if (cached) {
    event.waitUntil(network);
    return cached;
  }
  const response = await network;
  return response || Response.error();
}

self.addEventListener("install", (event) => {
  event.waitUntil(carryShellOptIn().then(() => warmUrls(["/"])));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter(isObsoleteCache).map((name) => caches.delete(name)));
      if (self.registration.navigationPreload) {
        await self.registration.navigationPreload.enable().catch(() => undefined);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const strategy = classifyRequest(event.request, self.location.origin);
  if (strategy === "navigation") event.respondWith(handleNavigation(event));
  else if (strategy === "network") event.respondWith(handleNetworkNavigation(event));
  else if (strategy === "static") event.respondWith(handleStatic(event));
});

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || typeof data !== "object" || typeof data.type !== "string") return;
  const reply = (message) => {
    if (event.ports && event.ports[0]) event.ports[0].postMessage(message);
  };
  if (data.type === "SKIP_WAITING") {
    event.waitUntil(self.skipWaiting());
  } else if (data.type === "WARM_URLS" && Array.isArray(data.urls)) {
    event.waitUntil(
      caches
        .open(SHELL_CACHE)
        .then(() => warmUrls(data.urls.slice(0, MAX_SHELL_ENTRIES)))
        .then(() => reply({ type: "WARMED" })),
    );
  } else if (data.type === "CLEAR_CACHES") {
    event.waitUntil(clearAllCaches().then(() => reply({ type: "CLEARED" })));
  } else if (data.type === "GET_VERSION") {
    reply({ type: "VERSION", version: SW_VERSION });
  }
});
