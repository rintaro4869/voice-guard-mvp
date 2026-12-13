const CACHE_PREFIX = "voiceguard-static-";
const CACHE_NAME = `${CACHE_PREFIX}app-operations-20261213`;

const CORE_ASSETS = [
  "/",
  "/index.html",
  "/styles.css",
  "/app.js",
  "/assets/app-operations.js",
  "/manifest.json",
  "/assets/icons/icon-192.png",
  "/assets/icons/icon-512.png",
  "/assets/icons/apple-touch-icon.png",
  "/assets/audio/young_polite/hai.mp3",
  "/assets/audio/young_polite/haai.mp3",
  "/assets/audio/young_polite/arigatou.mp3",
  "/assets/audio/young_polite/okidoki.mp3",
  "/assets/audio/young_polite/shoushou.mp3",
  "/assets/audio/young_blunt/hai.mp3",
  "/assets/audio/young_blunt/haai.mp3",
  "/assets/audio/young_blunt/arigatou.mp3",
  "/assets/audio/young_blunt/okidoki.mp3",
  "/assets/audio/young_blunt/shoushou.mp3"
];

const CORE_ASSET_PATHS = new Set(CORE_ASSETS);
const PUBLIC_ASSET_EXTENSION = /\.(?:css|js|json|png|jpe?g|svg|webp|wav|mp3|woff2?)$/i;

function isPublicNavigationPath(pathname) {
  return pathname === "/" || /^\/[a-z0-9-]+\.html$/i.test(pathname);
}

function isPublicAssetPath(pathname) {
  if (CORE_ASSET_PATHS.has(pathname)) {
    return true;
  }

  return pathname.startsWith("/assets/") && PUBLIC_ASSET_EXTENSION.test(pathname);
}

async function fetchAndCache(request, cacheKey) {
  const response = await fetch(request);
  if (response && response.status === 200 && response.type === "basic") {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(cacheKey, response.clone());
  }
  return response;
}

async function respondToAudioRange(request, response) {
  const range = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get("Range") ?? "");
  if (!range || (!range[1] && !range[2])) {
    return response;
  }

  const body = await response.arrayBuffer();
  const size = body.byteLength;
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
  const headers = new Headers(response.headers);
  headers.set("Accept-Ranges", "bytes");
  headers.delete("Content-Encoding");
  if (!Number.isSafeInteger(start) || start > end) {
    headers.set("Content-Range", `bytes */${size}`);
    headers.set("Content-Length", "0");
    return new Response(null, { status: 416, headers });
  }

  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(body.slice(start, end + 1), { status: 206, headers });
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS.map((path) => new Request(path, { cache: "reload" })))).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") {
    return;
  }

  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin || requestUrl.pathname === "/assets/app-policy.json") {
    return;
  }

  if (event.request.mode === "navigate") {
    if (!isPublicNavigationPath(requestUrl.pathname)) {
      return;
    }

    const cacheKey = requestUrl.pathname === "/" ? "/index.html" : requestUrl.pathname;

    event.respondWith(
      fetchAndCache(event.request, cacheKey)
        .catch(() =>
          caches.match(cacheKey).then((cachedResponse) => cachedResponse || caches.match("/index.html"))
        )
    );
    return;
  }

  if (!isPublicAssetPath(requestUrl.pathname)) {
    return;
  }

  event.respondWith(
    caches.match(requestUrl.pathname).then(async (cachedResponse) => {
      const response = cachedResponse ?? await fetchAndCache(event.request, requestUrl.pathname);

      // Media players can require a byte-range response even when offline.
      if (response.status === 200 && /\.(?:mp3|wav)$/i.test(requestUrl.pathname) && event.request.headers.has("Range")) {
        return respondToAudioRange(event.request, response);
      }
      return response;
    })
  );
});
