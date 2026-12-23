const CACHE_PREFIX = "voiceguard-static-";
const CACHE_NAME = `${CACHE_PREFIX}markets-20261224-affiliate-pause`;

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

// Only cache explicit language URLs. /start is personalized and never cached.
const LANGUAGE_PAGES = new Set(["/en","/ko","/zh-hans","/hi","/es","/fr","/ar","/pt-br","/id","/bn","/ru","/en-apartment-intercom-delivery","/ko-intercom-delivery","/en-door-replies","/en-leave-at-my-door","/ko-unknown-visitor-intercom-safety","/ko-wallpad-intercom-speaker-check","/zh-hans-delivery-door-phrase","/zh-hans-apartment-intercom","/hi-apartment-intercom-delivery","/hi-hindi-delivery-instructions","/es-entrega-portero-automatico","/es-responder-cuando-llaman-puerta","/fr-repondre-livreur-interphone","/fr-consigne-livraison-appartement","/ar-delivery-instructions-apartment","/ar-apartment-intercom-delivery","/pt-br-entrega-portaria","/pt-br-interfone-condominio","/id-cara-menerima-paket-di-apartemen","/id-menjawab-ketukan-pintu","/bn-apartment-delivery-instructions","/bn-intercom-reply-delivery","/ru-otvetit-kureru-po-domofonu","/ru-bezopasno-otvetit-po-domofonu"]);
const GLOBAL_ASSETS = ["/assets/global/en-lite.js","/assets/global/en-metrics.js","/assets/global/tabs15.js",
  "/assets/global/voiceguard-20261214a.css",
  "/assets/global/voiceguard-20261214a.js",
  "/assets/icons/voiceguard-app-icon.png"
];

async function prepareOfflineAssets() {
  const pages = self.clients?.matchAll
    ? await self.clients.matchAll({type: "window", includeUncontrolled: true})
    : [];
  const visible = new Set(pages.map(client => new URL(client.url))
    .filter(url => url.origin === self.location.origin).map(url => url.pathname));
  const local = [...visible].filter(p => LANGUAGE_PAGES.has(p));
  const jp = !local.length || visible.has("/") || visible.has("/index.html");
  const players = new Set(["/en", "/ko", "/zh-hans", "/hi", "/es", "/fr", "/ar", "/pt-br", "/id", "/bn", "/ru"]);
  const shared = GLOBAL_ASSETS.filter(path => {
    if (jp) return true;
    if (path.endsWith('20261214a.js')) return false;
    if (path.endsWith('/tabs15.js')) return local.some(p=>players.has(p));
    return true;
  });
  const entries = new Set([...shared, ...local, ...(jp ? CORE_ASSETS : [])]);
  const cache = await caches.open(CACHE_NAME);
  await cache.addAll([...entries].map(path => new Request(path, {cache: "reload"})));
  return self.skipWaiting();
}

const CORE_ASSET_PATHS = new Set(CORE_ASSETS);
const PUBLIC_ASSET_EXTENSION = /\.(?:css|js|json|png|jpe?g|svg|webp|wav|mp3|woff2?)$/i;

function isPublicNavigationPath(pathname) {
  if (pathname === "/start" || pathname === "/start/") return false;
  return LANGUAGE_PAGES.has(pathname) || pathname === "/" || /^\/[a-z0-9-]+\.html$/i.test(pathname);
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
    await cache.put(cacheKey, response.clone()).catch(() => {}); // Quota must not block live playback.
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
    prepareOfflineAssets()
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
          caches.match(cacheKey).then((cachedResponse) => cachedResponse || Response.error())
        )
    );
    return;
  }

  if (!isPublicAssetPath(requestUrl.pathname)) {
    return;
  }

  event.respondWith(
    caches.match(requestUrl.pathname).then(async (cachedResponse) => {
      // International MP3s are compact. Download just the requested clip, then handle
      // ranges from that copy so repeated taps can work without a second fetch.
      const rangedClip = /^\/assets\/audio\/(?:[a-z-]+\/[abc]|young_(?:blunt|polite))\/[a-z]+\.mp3$/.test(requestUrl.pathname)
        && !CORE_ASSET_PATHS.has(requestUrl.pathname) && event.request.headers.has("Range");
      const miss = () => fetchAndCache(rangedClip ? new Request(requestUrl.pathname) : event.request, requestUrl.pathname);
      const response = cachedResponse ?? await miss();

      // Media players can require a byte-range response even when offline.
      if (response.status === 200 && /\.(?:mp3|wav)$/i.test(requestUrl.pathname) && event.request.headers.has("Range")) {
        return respondToAudioRange(event.request, response);
      }
      return response;
    })
  );
});
