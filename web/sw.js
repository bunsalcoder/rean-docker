/* Offline cache for crawlable chapter/lab pages and the reader shell. */
const PRECACHE_URL = "./assets/offline-precache.json";
const FALLBACK_CACHE = "rean-docker-offline";
const CACHE_PREFIX = "rean-docker-";

let cacheName = "";
let payloadPromise = null;

function cacheNameFor(version) {
  return version ? `${CACHE_PREFIX}${version}` : FALLBACK_CACHE;
}

function precacheRequest() {
  return new Request(new URL(PRECACHE_URL, self.location).href);
}

async function readPayloadFromCaches() {
  const request = precacheRequest();
  const direct = await caches.match(request);
  if (direct) return direct.json();
  for (const key of await caches.keys()) {
    if (!key.startsWith(CACHE_PREFIX)) continue;
    const hit = await (await caches.open(key)).match(request);
    if (hit) return hit.json();
  }
  return null;
}

async function loadPayload() {
  try {
    const res = await fetch(precacheRequest(), { cache: "no-cache" });
    if (res.ok) return { payload: await res.clone().json(), response: res };
  } catch (_) {
    /* offline, or the worker restarted without a network */
  }
  const cached = await readPayloadFromCaches();
  if (cached) return { payload: cached, response: null };
  throw new Error("offline precache missing");
}

async function openCache() {
  if (!payloadPromise) {
    payloadPromise = loadPayload().then(async ({ payload, response }) => {
      cacheName = cacheNameFor(payload && payload.version);
      const cache = await caches.open(cacheName);
      if (response) await cache.put(precacheRequest(), response);
      return { cache, payload };
    });
  }
  try {
    return await payloadPromise;
  } catch (err) {
    payloadPromise = null;
    throw err;
  }
}

async function matchCached(request) {
  const names = [];
  if (cacheName) names.push(cacheName);
  for (const key of await caches.keys()) {
    if (key.startsWith(CACHE_PREFIX) && !names.includes(key)) names.push(key);
  }
  for (const name of names) {
    const cache = await caches.open(name);
    const hit =
      (await cache.match(request)) || (await cache.match(request, { ignoreVary: true }));
    if (hit) return hit;
  }
  return (
    (await caches.match(request)) || (await caches.match(request, { ignoreVary: true }))
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    openCache()
      .then(({ cache, payload }) => {
        const urls = [...(payload.urls || [])];
        if (!urls.includes(PRECACHE_URL)) urls.push(PRECACHE_URL);
        return cache.addAll(urls);
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    openCache()
      .then(() => caches.keys())
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== cacheName)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then(async (response) => {
        if (response && response.ok) {
          try {
            const { cache } = await openCache();
            await cache.put(request, response.clone());
          } catch (_) {
            /* keep serving the live response even if the cache write fails */
          }
        }
        return response;
      })
      .catch(async () => {
        const cached = await matchCached(request);
        if (cached) return cached;
        if (request.mode === "navigate") {
          const fallback =
            (await matchCached("./404.html")) || (await matchCached("/404.html"));
          if (fallback) return fallback;
        }
        return Response.error();
      })
  );
});
