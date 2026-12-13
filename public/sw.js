/*
 * Dealer Kavach: a copy of the app itself on the phone, so it opens with no internet.
 *
 * Only the app's own files are kept here (the page, its code, fonts and pictures). The dealer's
 * data is kept by the app (lib/queryPersist.ts); nothing from the API is ever touched: it is
 * another site, and this worker only answers for this one.
 *
 * - The page: the network first, every time, so a new release is picked up at once. Only when
 *   the network fails, or gives nothing for 6 seconds, is the last copy used instead.
 * - /assets/*: a file's name changes whenever its content does, so a saved copy is always right.
 * - /fonts, /illustrations, the favicon: the saved copy now, a fresh one fetched behind it.
 *
 * To switch this off on every phone: replace this file with one that deletes the caches and
 * calls `self.registration.unregister()`. The page is asked for again on every visit (vercel.json
 * serves this file with max-age=0), so the replacement reaches each phone on its next open.
 */
const PAGES = 'dk-pages-v1';
const FILES = 'dk-files-v1';
const MAX_FILES = 400; // about two releases' worth of code and pictures
const PAGE_WAIT_MS = 6000;

self.addEventListener('install', (event) => {
  // Keep this release's page and its first files now: the visit that installs the worker
  // loaded them before the worker was there to see them.
  event.waitUntil(saveRelease().catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([PAGES, FILES]);
      for (const name of await caches.keys()) if (!keep.has(name)) await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(page(req));
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith(savedFirst(req));
  } else if (/^\/(fonts|illustrations)\//.test(url.pathname) || url.pathname === '/favicon.png') {
    event.respondWith(savedThenRefresh(req, event));
  }
});

async function saveRelease() {
  const res = await fetch('/', { cache: 'no-store' });
  if (!isHtml(res)) return;
  const html = await res.clone().text();
  await (await caches.open(PAGES)).put('/', res);
  const files = new Set(Array.from(html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g), (m) => m[1]));
  const cache = await caches.open(FILES);
  await Promise.all(
    [...files].map(async (path) => {
      if (await cache.match(path)) return;
      const file = await fetch(path);
      if (isKeepable(file)) await cache.put(path, file);
    }),
  );
}

async function page(req) {
  const cache = await caches.open(PAGES);
  const fresh = fetch(req).then(async (res) => {
    if (isHtml(res)) await cache.put('/', res.clone());
    return res;
  });
  const saved = await cache.match('/');
  if (!saved) return fresh;
  // The network, unless it fails or keeps the dealer waiting.
  const timer = new Promise((resolve) => setTimeout(() => resolve(null), PAGE_WAIT_MS));
  try {
    const first = await Promise.race([fresh, timer]);
    return first || saved;
  } catch {
    return saved;
  }
}

async function savedFirst(req) {
  const cache = await caches.open(FILES);
  const saved = await cache.match(req);
  if (saved) return saved;
  const res = await fetch(req);
  if (isKeepable(res)) await keep(cache, req, res.clone());
  return res;
}

async function savedThenRefresh(req, event) {
  const cache = await caches.open(FILES);
  const saved = await cache.match(req);
  const fresh = fetch(req).then(async (res) => {
    if (isKeepable(res)) await keep(cache, req, res.clone());
    return res;
  });
  if (saved) {
    event.waitUntil(fresh.catch(() => {}));
    return saved;
  }
  return fresh;
}

async function keep(cache, req, res) {
  await cache.put(req, res);
  const names = await cache.keys(); // oldest first
  for (const old of names.slice(0, Math.max(0, names.length - MAX_FILES))) await cache.delete(old);
}

function isKeepable(res) {
  return res && res.status === 200 && res.type === 'basic';
}

function isHtml(res) {
  return isKeepable(res) && (res.headers.get('content-type') || '').includes('text/html');
}
