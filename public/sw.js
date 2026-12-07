// Service worker: makes the app installable (Add to Home Screen) and keeps the
// static shell available when the connection is poor or gone. Firestore handles
// its own live connection and offline queue; this only touches GET requests for
// the app's own files and the Google Fonts it uses.
//
// Strategies
// - Hashed build files (/assets/*): cache first. Their names change whenever
//   their content does, so a cached copy is always correct, and the app opens
//   without waiting on the network.
// - Pages and other same-origin files: network first, but after NETWORK_WAIT_MS
//   fall back to the cached copy. On wifi with no internet this stops the app
//   hanging for the browser's long default timeout.
// - Fonts (Google Fonts): stale while revalidate, so text keeps its look offline.

const VERSION = "v4";
const SHELL_CACHE = `scorecard-shell-${VERSION}`;
const FONT_CACHE = `scorecard-fonts-${VERSION}`;
const KEEP = [SHELL_CACHE, FONT_CACHE];
const NETWORK_WAIT_MS = 3000;
const MAX_SHELL_ENTRIES = 150; // old hashed files from earlier deploys get trimmed

self.addEventListener("install", (event) => {
  // Cache the entry page right away so the very first offline open works even if
  // the visitor never navigated anywhere else.
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.add(new Request(self.registration.scope, { cache: "reload" })))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function cacheable(response) {
  return response && (response.ok || response.type === "opaque");
}

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

async function put(cacheName, request, response, max) {
  try {
    const cache = await caches.open(cacheName);
    await cache.put(request, response);
    if (max) await trim(cacheName, max);
  } catch {
    /* storage full or blocked: skip caching */
  }
}

function networkFirst(request, fallbackUrl) {
  const navigate = request.mode === "navigate";
  const lookup = () =>
    caches.match(request, { ignoreSearch: navigate }).then((hit) => hit || (fallbackUrl ? caches.match(fallbackUrl) : undefined));

  return new Promise((resolve) => {
    let done = false;
    const finish = (response) => {
      if (done) return;
      done = true;
      resolve(response);
    };
    const timer = setTimeout(() => {
      lookup().then((hit) => hit && finish(hit)); // no cached copy: keep waiting on the network
    }, NETWORK_WAIT_MS);

    fetch(request)
      .then((response) => {
        clearTimeout(timer);
        if (cacheable(response)) put(SHELL_CACHE, request, response.clone(), MAX_SHELL_ENTRIES);
        finish(response);
      })
      .catch(() => {
        clearTimeout(timer);
        lookup().then((hit) => finish(hit || Response.error()));
      });
  });
}

function cacheFirst(request) {
  return caches.match(request).then(
    (hit) =>
      hit ||
      fetch(request).then((response) => {
        if (cacheable(response)) put(SHELL_CACHE, request, response.clone(), MAX_SHELL_ENTRIES);
        return response;
      })
  );
}

function staleWhileRevalidate(request) {
  return caches.open(FONT_CACHE).then((cache) =>
    cache.match(request).then((hit) => {
      const refresh = fetch(request)
        .then((response) => {
          if (cacheable(response)) cache.put(request, response.clone()).catch(() => {});
          return response;
        })
        .catch(() => hit || Response.error());
      return hit || refresh;
    })
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }
  if (url.origin !== self.location.origin) return; // Firebase and everything else: untouched

  if (url.pathname.includes("/assets/")) {
    event.respondWith(cacheFirst(request));
    return;
  }
  event.respondWith(networkFirst(request, request.mode === "navigate" ? self.registration.scope : null));
});
