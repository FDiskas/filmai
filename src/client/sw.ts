/// <reference lib="webworker" />

declare const self: ServiceWorkerGlobalScope;
declare const __BUILD_ID__: string;
declare const __PRECACHE_URLS__: readonly string[];

const SHELL_CACHE = `shell-${__BUILD_ID__}`;
const IMAGE_CACHE = "images";
const MAX_CACHED_IMAGES = 1_500;
const IMAGE_HOST = "image.tmdb.org";
const APP_SHELL_URL = "/index.html";
const PAGE_TIMEOUT_MS = 3_000;

const deleteOldShells = async (): Promise<void> => {
  const names = await caches.keys();
  await Promise.all(
    names
      .filter((name) => name !== SHELL_CACHE && name !== IMAGE_CACHE)
      .map((name) => caches.delete(name)),
  );
};

const trimImageCache = async (cache: Cache): Promise<void> => {
  const requests = await cache.keys();
  const oldest = requests.slice(0, Math.max(0, requests.length - MAX_CACHED_IMAGES));
  await Promise.all(oldest.map((request) => cache.delete(request)));
};

const respondWithImage = async (event: FetchEvent): Promise<Response> => {
  const cache = await caches.open(IMAGE_CACHE);
  const cached = await cache.match(event.request);
  if (cached) return cached;
  // Images allow CORS. Opaque responses would use far more of the storage quota.
  const response = await fetch(event.request.url, { mode: "cors", credentials: "omit" });
  if (response.ok) {
    event.waitUntil(
      cache.put(event.request, response.clone()).then(() => trimImageCache(cache)),
    );
  }
  return response;
};

const respondWithAsset = async (request: Request): Promise<Response> => {
  const cache = await caches.open(SHELL_CACHE);
  return (await cache.match(request)) ?? fetch(request);
};

/** Prefers the network, because the server writes the current relay URL into the page. */
const respondWithPage = async (request: Request): Promise<Response> => {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request, {
      signal: AbortSignal.timeout(PAGE_TIMEOUT_MS),
    });
    if (response.ok) {
      await cache.put(APP_SHELL_URL, response.clone());
      return response;
    }
  } catch {
    // Offline or too slow: the cached page below works without the network.
  }
  return (await cache.match(APP_SHELL_URL)) ?? Response.error();
};

const isServerOnlyPath = (pathname: string): boolean =>
  pathname.startsWith("/rpc") || pathname === "/health" || pathname === "/sw.js";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        cache.addAll(
          __PRECACHE_URLS__.map((url) => new Request(url, { cache: "reload" })),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(deleteOldShells().then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.hostname === IMAGE_HOST) {
    event.respondWith(respondWithImage(event));
  } else if (url.origin === location.origin && !isServerOnlyPath(url.pathname)) {
    event.respondWith(
      event.request.mode === "navigate"
        ? respondWithPage(event.request)
        : respondWithAsset(event.request),
    );
  }
});
