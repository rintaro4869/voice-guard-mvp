const CACHE_PREFIX = "voiceguard-static-";
const CACHE_NAME = `${CACHE_PREFIX}audio-range-20261213`;

const CORE_ASSETS = [
  "/",
  "/index.html",
  "/styles.css",
  "/app.js",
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

// A cached Response is a forward-only stream. Keep just the requested window.
async function readAudioWindow(stream, skip, length) {
  const output = new Uint8Array(length);
  const reader = stream.getReader();
  let offset = 0;
  try {
    while (offset < length) {
      const { done, value } = await reader.read();
      if (done) throw new TypeError("Incomplete audio response");
      if (skip >= value.byteLength) {
        skip -= value.byteLength;
        continue;
      }
      const chunk = value.subarray(skip, skip + length - offset);
      output.set(chunk, offset);
      offset += chunk.byteLength;
      skip = 0;
    }
    return output;
  } finally {
    reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

async function respondToAudioRange(request, response) {
  const range = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get("Range") ?? "");
  if (!range || (!range[1] && !range[2])) {
    return response;
  }

  // Encoded responses can have a wire length different from the decoded body.
  // Only use the length shortcut for complete, unencoded audio.
  const length = response.headers.get("Content-Length");
  const declared = Number(length);
  const sized = (declared >= 65536 || !range[2]) && declared > 0 && Number.isSafeInteger(declared)
    && /^\d+$/.test(length) && !response.headers.has("Content-Encoding")
    && typeof response.body?.getReader === "function";
  const body = sized ? null : await response.arrayBuffer();
  const size = sized ? declared : body.byteLength;
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
  const headers = new Headers(response.headers);
  headers.set("Accept-Ranges", "bytes");
  headers.delete("Content-Encoding");
  if (!Number.isSafeInteger(start) || start > end) {
    if (sized) response.body.cancel().catch(() => {});
    headers.set("Content-Range", `bytes */${size}`);
    headers.set("Content-Length", "0");
    return new Response(null, { status: 416, headers });
  }

  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));
  if (sized && start === 0 && end === size - 1) {
    return new Response(response.body, { status: 206, headers });
  }
  // For short recordings, setting up a reader costs more than consuming one chunk.
  const count = end - start + 1;
  // Cap speculative allocation even if Content-Length is incorrect.
  if (sized && size >= 65536 && count <= 256 * 1024) {
    return new Response(await readAudioWindow(response.body, start, count), { status: 206, headers });
  }
  const data = body ?? await response.arrayBuffer();
  return new Response(new Uint8Array(data, start, end - start + 1), { status: 206, headers });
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
  if (requestUrl.origin !== self.location.origin) {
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
