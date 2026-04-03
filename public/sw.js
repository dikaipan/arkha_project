/**
 * ARKHA Service Worker v2 — Offline-first map + app cache
 * Intercepts ALL tile providers: HOT OSM, CartoDB, Esri, OpenTopoMap, OSM standard
 * Stale-while-revalidate for tiles, network-first for app shell
 */

const APP_CACHE   = 'arkha-app-v2';
const TILE_CACHE  = 'arkha-tiles-v2';
const DATA_CACHE  = 'arkha-data-v2';
const MAX_TILES   = 2000; // max cached tiles per domain group

// App shell — everything needed to run offline
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.json',
];

// All tile domains we want to cache
const TILE_DOMAINS = [
  'tile.openstreetmap.org',
  'tile.openstreetmap.fr',      // HOT OSM
  'tile.opentopomap.org',
  'basemaps.cartocdn.com',      // CartoDB Dark/Light
  'server.arcgisonline.com',    // Esri Satellite
  'services.arcgisonline.com',  // Esri fallback
  'mt0.google.com',             // If ever needed
  'mt1.google.com',
];

// External scripts we want cached (Leaflet etc)
const ASSET_DOMAINS = [
  'unpkg.com',
  'cdn.jsdelivr.net',
  'cdnjs.cloudflare.com',
];

// ── Install: pre-cache app shell ──
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(APP_CACHE)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

// ── Activate: clean old caches ──
self.addEventListener('activate', event => {
  const VALID = [APP_CACHE, TILE_CACHE, DATA_CACHE];
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => !VALID.includes(k)).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// ── Helper: trim cache to max size ──
async function trimCache(cacheName, maxItems) {
  const cache = await caches.open(cacheName);
  const keys  = await cache.keys();
  if (keys.length > maxItems) {
    // Delete oldest (FIFO)
    const toDelete = keys.slice(0, keys.length - maxItems);
    await Promise.all(toDelete.map(k => cache.delete(k)));
  }
}

// ── Fetch handler ──
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // 1. MAP TILES — Cache-first (stale-while-revalidate)
  const isTile = TILE_DOMAINS.some(d => url.hostname.includes(d));
  if (isTile) {
    event.respondWith(
      caches.open(TILE_CACHE).then(async cache => {
        const cached = await cache.match(event.request);
        
        // Return cached immediately, revalidate in background
        const fetchPromise = fetch(event.request, {
          mode: 'cors',
          credentials: 'omit',
        }).then(res => {
          if (res && res.ok && res.status === 200) {
            cache.put(event.request, res.clone());
            trimCache(TILE_CACHE, MAX_TILES);
          }
          return res;
        }).catch(() => null);

        if (cached) return cached;
        
        // Not cached — fetch and wait
        const live = await fetchPromise;
        if (live && live.ok) return live;

        // Completely offline + not cached — return blank tile
        return new Response(
          // 1x1 transparent PNG (tile placeholder)
          atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='),
          { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' } }
        );
      })
    );
    return;
  }

  // 2. EXTERNAL ASSETS (Leaflet, fonts) — Cache-first
  const isAsset = ASSET_DOMAINS.some(d => url.hostname.includes(d));
  if (isAsset) {
    event.respondWith(
      caches.match(event.request).then(cached => {
        if (cached) return cached;
        return fetch(event.request).then(res => {
          if (res && res.ok) {
            caches.open(DATA_CACHE).then(cache => cache.put(event.request, res.clone()));
          }
          return res;
        });
      })
    );
    return;
  }

  // 3. NOMINATIM / API calls — Network-only (no cache, user wants live data)
  if (url.hostname.includes('nominatim') || url.hostname.includes('osrm') || url.hostname.includes('router.project-osrm')) {
    event.respondWith(
      fetch(event.request).catch(() =>
        new Response(JSON.stringify({ error: 'offline', results: [] }), {
          headers: { 'Content-Type': 'application/json' }
        })
      )
    );
    return;
  }

  // 4. APP SHELL — Network-first, fallback to cache
  event.respondWith(
    fetch(event.request)
      .then(res => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(APP_CACHE).then(cache => cache.put(event.request, clone));
        }
        return res;
      })
      .catch(() =>
        caches.match(event.request)
          .then(cached => cached || caches.match('/index.html'))
      )
  );
});

// ── Message handler: manual cache management from app ──
self.addEventListener('message', event => {
  const { type, payload } = event.data || {};

  if (type === 'CACHE_TILES') {
    // Download a batch of tiles for offline use
    const { tiles } = payload;
    caches.open(TILE_CACHE).then(async cache => {
      let done = 0;
      for (const url of tiles) {
        try {
          const cached = await cache.match(url);
          if (!cached) {
            const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
            if (res.ok) await cache.put(url, res);
          }
          done++;
          // Report progress every 10 tiles
          if (done % 10 === 0) {
            event.source?.postMessage({ type: 'CACHE_PROGRESS', done, total: tiles.length });
          }
        } catch { done++; }
      }
      event.source?.postMessage({ type: 'CACHE_DONE', done, total: tiles.length });
    });
  }

  if (type === 'CLEAR_TILE_CACHE') {
    caches.delete(TILE_CACHE).then(() => {
      event.source?.postMessage({ type: 'CACHE_CLEARED' });
    });
  }

  if (type === 'GET_CACHE_SIZE') {
    caches.open(TILE_CACHE).then(cache =>
      cache.keys().then(keys => {
        event.source?.postMessage({ type: 'CACHE_SIZE', count: keys.length });
      })
    );
  }
});
