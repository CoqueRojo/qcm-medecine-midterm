/* EFM2 offline: the site, its questions and every summary or slide already opened stay on the device.
   Registered by app.js as sw.js?v=<version>. Nothing is downloaded in advance except what the page itself loads
   (the page sends that list once the worker is ready), so the 120 MB of slides are never cached at once. */
const V = new URL(self.location).searchParams.get('v') || '0';
const CORE = 'efm2-core', SLIDES = 'efm2-slides-2', FONTS = 'efm2-fonts', AUDIO = 'efm2-audio', MAX_SLIDES = 700;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (![CORE, SLIDES, FONTS, AUDIO].includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));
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
  if (d.t !== 'keep' || !Array.isArray(d.urls)) return;
  e.waitUntil(Promise.all(d.urls.map(async u => {
    try { const url = new URL(u, self.location); if (url.origin !== self.location.origin) return;
      if (/\/audio\/.*\.mp3$/.test(url.pathname)) return;
      const req = new Request(url.href), name = /\/(?:slides|labels|pics)\/.*\.webp$/.test(url.pathname) ? SLIDES : CORE;
      if (await fromCache(name, req)) return;
      await keep(name, req, await fetch(req), e); } catch (err) { }
  })));
});
// the audio lessons: only those the user has downloaded (audio.js puts them in the cache) play without network.
// A player asks for a part of the file (Range), and Safari refuses an answer without it: the part is cut out of the saved copy.
async function audio(req) {
  let hit = await fromCache(AUDIO, req.url);
  if (!hit) try { return await fetch(req); } catch (err) { hit = await fromCache(AUDIO, req.url, true); if (!hit) throw err; }   // no network: an older version of the lesson
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || ''); if (!r || !(r[1] || r[2])) return hit;
  const b = await hit.blob(), n = b.size, s = r[1] ? +r[1] : Math.max(0, n - r[2]), end = r[1] && r[2] ? Math.min(+r[2], n - 1) : n - 1;
  if (s > end) return new Response('', { status: 416, headers: { 'Content-Range': `bytes */${n}` } });
  return new Response(b.slice(s, end + 1), { status: 206, headers: { 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${s}-${end}/${n}`, 'Content-Length': String(end - s + 1) } });
}
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Google fonts: the same file forever
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(fromCache(FONTS, req).then(r => r || fetch(req).then(res => keep(FONTS, req, res, e))).catch(() => new Response('', { status: 504 })));
    return;
  }
  if (url.origin !== self.location.origin) return;   // Google sign-in, Firestore, Drive, YouTube: always the network
  // the page itself: the network first (a new version shows at once), the saved copy without network
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => keep(CORE, new Request(url.origin + url.pathname), res, e))
      .catch(async () => (await fromCache(CORE, new Request(url.origin + url.pathname), true)) || (await fromCache(CORE, new Request(new URL('index.html', self.location).href), true)) || (await fromCache(CORE, new Request(new URL('./', self.location).href), true)) || new Response('Offline', { status: 503 })));
    return;
  }
  if (/\/audio\/.*\.mp3$/.test(url.pathname)) { e.respondWith(audio(req)); return; }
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
