/// <reference lib="webworker" />

declare const self: ServiceWorkerGlobalScope;
declare const __BUILD_ID__: string;
declare const __PRECACHE_URLS__: readonly string[];

const SHELL_CACHE = `shell-${__BUILD_ID__}`;
/** Another name than before, so that images without an age limit are deleted. */
const IMAGE_CACHE = "film-images";
const MAX_CACHED_IMAGES = 1_500;
const IMAGE_PATH_PREFIX = "/images/";
const DAY_MS = 24 * 60 * 60 * 1_000;
/** The TMDB terms forbid to keep an image for longer than 6 months. */
const MAX_IMAGE_AGE_MS = 150 * DAY_MS;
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

const isExpired = (image: Response): boolean => {
  const loadedAt = Date.parse(image.headers.get("date") ?? "");
  return Number.isNaN(loadedAt) || Date.now() - loadedAt > MAX_IMAGE_AGE_MS;
};

const deleteExpiredImages = async (): Promise<void> => {
  const cache = await caches.open(IMAGE_CACHE);
  for (const request of await cache.keys()) {
    const image = await cache.match(request);
    if (image && isExpired(image)) await cache.delete(request);
  }
};

const trimImageCache = async (cache: Cache): Promise<void> => {
  const requests = await cache.keys();
  const oldest = requests.slice(0, Math.max(0, requests.length - MAX_CACHED_IMAGES));
  await Promise.all(oldest.map((request) => cache.delete(request)));
};

const respondWithImage = async (event: FetchEvent): Promise<Response> => {
  const cache = await caches.open(IMAGE_CACHE);
  const cached = await cache.match(event.request);
  if (cached && !isExpired(cached)) return cached;
  const response = await fetch(event.request);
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
      const html = await response.clone().text();
      // The page of a newer build needs files that this cache does not have.
      if (html.includes(__BUILD_ID__)) await cache.put(APP_SHELL_URL, response.clone());
      return response;
    }
  } catch {
    // Offline or too slow: the cached page below works without the network.
  }
  return (await cache.match(APP_SHELL_URL)) ?? Response.error();
};

const isServerOnlyPath = (pathname: string): boolean =>
  pathname.startsWith("/rpc") ||
  pathname.startsWith("/api/") ||
  pathname === "/health" ||
  pathname === "/sw.js";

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
  event.waitUntil(
    Promise.all([deleteOldShells(), deleteExpiredImages()]).then(() =>
      self.clients.claim(),
    ),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== location.origin || isServerOnlyPath(url.pathname)) return;
  if (url.pathname.startsWith(IMAGE_PATH_PREFIX)) {
    event.respondWith(respondWithImage(event));
  } else if (event.request.mode === "navigate") {
    event.waitUntil(deleteExpiredImages());
    event.respondWith(respondWithPage(event.request));
  } else {
    event.respondWith(respondWithAsset(event.request));
  }
});
