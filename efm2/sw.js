/* EFM2 offline: the site, its questions and every summary or slide already opened stay on the device.
   Registered by app.js as sw.js?v=<version>. Nothing is downloaded in advance except what the page itself loads
   (the page sends that list once the worker is ready), so the 270 MB of slides are never cached at once. */
const V = new URL(self.location).searchParams.get('v') || '0';
const CORE = 'efm2-core', SLIDES = 'efm2-slides-4', FONTS = 'efm2-fonts', MAX_SLIDES = 700;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (![CORE, SLIDES, FONTS].includes(k)) await caches.delete(k);
  await self.clients.claim();
})()).then(() => { oldPages(); }));
/* The pages still open with an older version (SAM, 29 Dec 2026: everybody gets the new site). Each one is asked for its version:
   a page of 29 Dec 2026 or later answers, and reloads by itself when nothing is going on (update.js). An older one does not know
   the question: it is opened again, only while the person is not looking at it, so that no exam is cut (answers are always kept).
   When a page goes to the background it sends its progress: that request wakes this up. Once per page (?u=), never a loop.
   Not awaited by "activate": a page opened again waits for the worker to be active, and the worker would wait for the page. */
const SAID = new Set(); let asked = 0, late = true;   // late: there may be such a page
const isOld = c => !SAID.has(c.id) && !/[?&]u=/.test(c.url);
async function oldPages() {
  if (!late || Date.now() - asked < 10000) return; asked = Date.now();
  const all = () => self.clients.matchAll({ type: 'window' });
  for (const c of await all()) if (isOld(c)) c.postMessage({ t: 'ver', v: V });
  await new Promise(ok => setTimeout(ok, 4000));
  const l = (await all()).filter(isOld); late = l.length > 0;
  for (const c of l) if (c.visibilityState === 'hidden') try { const u = new URL(c.url); u.searchParams.set('u', V); await c.navigate(u.href); } catch (e) { }
}
// one copy per file: a new version (?v=) replaces the old one.
// Saving a copy must never break the page: the network answer is returned at once and saved on the side.
// When the device is full (QuotaExceededError) every write fails, so without this the whole site said
// "did not load / offline" while the network was fine. Full: the saved slides are dropped, then one more try.
function keep(cacheName, req, res, ev) {
  if (!res || !res.ok || res.type === 'opaque' && cacheName !== FONTS) return res;
  const copy = res.clone(), spare = res.clone();
  const job = save(cacheName, req, copy).catch(async err => {
    if (!isFull(err)) return;
    try { await caches.delete(SLIDES); await save(cacheName, req, spare); } catch (e) { }
  });
  if (ev && ev.waitUntil) try { ev.waitUntil(job); } catch (e) { }
  return res;
}
const isFull = err => !!err && (err.name === 'QuotaExceededError' || /quota/i.test(String(err.message || err)));
async function save(cacheName, req, res) {
  const c = await caches.open(cacheName);
  if (cacheName !== FONTS) for (const old of await c.keys(req, { ignoreSearch: true })) if (old.url !== req.url) await c.delete(old);
  await c.put(req, res);
  if (cacheName === SLIDES) { const ks = await c.keys(); for (let i = 0; i < ks.length - MAX_SLIDES; i++) await c.delete(ks[i]); }
}
async function fromCache(cacheName, req, loose) {
  try {
    const c = await caches.open(cacheName);
    return (await c.match(req)) || (loose ? await c.match(req, { ignoreSearch: true }) : undefined);
  } catch (e) { return undefined; }   // storage broken or full: the network answers
}
// the page sends the files it loaded: cache them (the first visit happens before the worker controls the page)
self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.t === 'ver') { if (e.source) SAID.add(e.source.id); return; }
  if (d.t !== 'keep' || !Array.isArray(d.urls)) return;
  e.waitUntil(Promise.all(d.urls.map(async u => {
    try { const url = new URL(u, self.location); if (url.origin !== self.location.origin || /\/clips\//.test(url.pathname)) return;
      const req = new Request(url.href), name = /\/(?:slides|labels|pics)\/.*\.webp$/.test(url.pathname) ? SLIDES : CORE;
      if (await fromCache(name, req)) return;
      await keep(name, req, await fetch(req), e); } catch (err) { }
  })));
});
self.addEventListener('fetch', e => {
  if (late && Date.now() - asked > 10000) e.waitUntil(oldPages());
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Google fonts: the same file forever
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(fromCache(FONTS, req).then(r => r || fetch(req).then(res => keep(FONTS, req, res, e))).catch(() => new Response('', { status: 504 })));
    return;
  }
  if (url.origin !== self.location.origin) return;   // Google sign-in, Firestore, Drive, YouTube: always the network
  if (url.searchParams.has('fresh')) return;   // update.js reads the version online: never a saved copy
  if (/\/clips\//.test(url.pathname)) return;   // the short videos: read piece by piece (Range), never saved on the device
  // the page itself: the network first (a new version shows at once), the saved copy without network
  if (req.mode === 'navigate') {
    // no-cache: the server is asked if the page has changed, never the copy of the last 10 minutes that the browser keeps
    let ask = req; try { ask = new Request(req, { cache: 'no-cache' }); } catch (err) { }
    e.respondWith(fetch(ask).then(res => keep(CORE, new Request(url.origin + url.pathname), res, e))
      .catch(async () => (await fromCache(CORE, new Request(url.origin + url.pathname), true)) || (await fromCache(CORE, new Request(new URL('index.html', self.location).href), true)) || (await fromCache(CORE, new Request(new URL('./', self.location).href), true)) || new Response('Offline', { status: 503 })));
    return;
  }
  const name = /\/(?:slides|labels|pics)\/.*\.webp$/.test(url.pathname) ? SLIDES : CORE;
  // files with a version (?v=) never change: the saved copy first; without network, an older version of the file is better than nothing
  e.respondWith((async () => {
    const hit = await fromCache(name, req);
    // a file without a version (images): the saved copy now, a fresh one saved for next time
    if (hit && !url.searchParams.has('v') && name === CORE) { e.waitUntil(fetch(req).then(res => keep(name, req, res, e)).catch(() => { })); return hit; }
    if (hit) return hit;
    try { return keep(name, req, await fetch(req), e); }
    catch (err) { const old = await fromCache(name, req, true); if (old) return old; throw err; }
  })());
});
