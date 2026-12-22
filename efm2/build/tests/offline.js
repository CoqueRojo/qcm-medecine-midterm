// Offline: the app is installable (manifest + service worker) and keeps the site, the questions and the summaries
// and slides already opened. Answers given offline go to the account when the network is back.
// Run: python3 -m http.server 8765 from the repo root, then: node offline.js [shots dir]  (needs playwright)
const { chromium, devices } = require('playwright');
const SHOTS = process.argv[2] || '/tmp';
const URL = 'http://localhost:8765/efm2/index.html';
let STORE = {}, NET = true;
const FAKE = `window.EFM2Account={init(c,onUser){setTimeout(()=>onUser({uid:'u1',name:'Sam',email:'sam@example.com',photo:''}),30)},signIn(){},signOut(){},
 async load(uid){if(!navigator.onLine) throw new Error('offline'); return await window.__load(uid)}, async save(uid,d){if(!navigator.onLine) throw new Error('offline'); await window.__save(uid,JSON.parse(JSON.stringify(d)))}};`;
const results = []; const check = (n, ok, i) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n, i === undefined ? '' : i); };
const errs = [];
const hash = (p, h) => p.evaluate(x => location.hash = x, h);
const answered = () => STORE.u1 ? Object.values(JSON.parse(STORE.u1.J).q).filter(r => r.a).length : 0;

(async () => {
  const b = await chromium.launch();
  for (const dev of ['iPhone 13', 'Desktop Chrome', 'iPad (gen 7)']) {
    STORE = {};
    const ctx = await b.newContext({ ...devices[dev] });
    await ctx.exposeFunction('__load', uid => STORE[uid] || null);
    await ctx.exposeFunction('__save', (uid, d) => { STORE[uid] = d; });
    await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={projectId:"x"};' }));
    await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
    await ctx.route('**fonts.g**', r => r.abort()); await ctx.route('**youtube**', r => r.abort());
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(dev + ': ' + e.message));
    const d = dev.replace(/[ ()]/g, '');
    // ---- 1. first visit: manifest, worker, the files of the page kept ----
    await p.goto(URL + '#/'); await p.waitForTimeout(1200);
    const man = await p.evaluate(async () => { const l = document.querySelector('link[rel=manifest]'); const r = await fetch(l.href); return r.ok ? r.json() : null; });
    check(dev + ': manifest with name, standalone, icons 192 and 512', man && man.short_name === 'EFM2' && man.display === 'standalone' && man.icons.some(i => i.sizes === '192x192') && man.icons.some(i => i.sizes === '512x512'));
    const icons = await p.evaluate(async () => (await Promise.all(['img/icon-192.png', 'img/icon-512.png', 'img/icon-mask.png', 'img/icon-180.png'].map(u => fetch(u).then(r => r.ok)))).every(Boolean));
    check(dev + ': icons are there', icons);
    const sw = await p.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; });
    check(dev + ': service worker active', sw);
    await p.waitForTimeout(2500);   // the worker saves the list sent by the page
    const kept = await p.evaluate(async () => { const c = await caches.open('efm2-core'); return (await c.keys()).map(r => r.url.replace(location.origin, '')); });
    check(dev + ': the page and its questions are kept after the first visit', kept.some(u => /data\/anat3\.js\?v=/.test(u)) && kept.some(u => /data\/bioc\.js\?v=/.test(u)) && kept.some(u => /app\.js\?v=/.test(u)) && kept.some(u => /efm2\/index\.html$/.test(u)), kept.length + ' files');
    // open one summary and its slides (the worker now controls the page)
    await hash(p, '#/s3/bioc/bc/summary/C1'); await p.waitForTimeout(1800);
    await p.click('[data-j="v"]').catch(() => { }); await p.waitForTimeout(1200);
    const slides0 = await p.evaluate(async () => (await (await caches.open('efm2-slides-2')).keys()).length);
    const allSlides = await p.evaluate(() => Object.keys(window.EFM2_DECKS || {}).length);
    check(dev + ': slides are kept only when seen (not the whole 120 MB)', slides0 > 0 && slides0 < 40, slides0 + ' slides kept');

    // ---- 2. no network: reload, the site opens, questions and the opened summary work ----
    await ctx.setOffline(true);
    await p.evaluate(() => { location.hash = '#/'; }); await p.reload(); await p.waitForTimeout(8000);   // the account read fails: the site opens after 6 s
    await p.screenshot({ path: `${SHOTS}/offline-home-${d}.png` });
    const home = await p.textContent('#app');
    check(dev + ': offline, the home page opens', /exam questions, for the January/.test(home) && !/Could not reach/.test(home));
    await hash(p, '#/s3/bioc/bc/summary/C1'); await p.waitForTimeout(1500);
    check(dev + ': offline, the summary already opened works', await p.isVisible('#deck .fcardx') && /Pre-analytical/i.test(await p.textContent('.shead h1')));
    const img = await p.evaluate(() => { const i = document.querySelector('#sview img'); return i ? i.complete && i.naturalWidth > 0 : null; });
    check(dev + ': offline, the slide already seen shows', img !== false, String(img));
    await p.screenshot({ path: `${SHOTS}/offline-summary-${d}.png` });
    await hash(p, '#/s3/bioc/bc/summary/C9'); await p.waitForTimeout(1500);
    check(dev + ': offline, a summary never opened says so', /did not load/.test(await p.textContent('#app')));
    await hash(p, '#/s3/anat3/neuro/exam'); await p.waitForTimeout(600);
    await p.click('[data-go="practice"]'); await p.waitForTimeout(500);
    for (let i = 0; i < 3; i++) { await p.click('.opt >> nth=0'); await p.click('[data-check]'); await p.waitForTimeout(120); const nx = await p.$('[data-next]'); if (nx) { await nx.click(); await p.waitForTimeout(120); } }
    const loc = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('efm2-v1')).q).filter(r => r.a).length);
    check(dev + ': offline, answers are kept on the device', loc === 3 && answered() === 0, loc + ' local, ' + answered() + ' in the account');
    await p.screenshot({ path: `${SHOTS}/offline-q-${d}.png` });
    // ---- 3. the network comes back: the answers go to the account ----
    await ctx.setOffline(false); await p.waitForTimeout(2500);
    check(dev + ': back online, the 3 answers reach the account', answered() === 3, answered());
    await hash(p, '#/stats'); await p.waitForTimeout(600);
    check(dev + ': Progress shows how to install the app', /Install the app|The app is installed/.test(await p.textContent('.setts')));
    await (await p.$('.setts')).screenshot({ path: `${SHOTS}/offline-install-${d}.png` });
    await ctx.close();
  }
  check('no page error', !errs.length, errs.join(' | '));
  await b.close();
  console.log(results.every(Boolean) ? 'ALL PASS' : 'SOME FAIL'); process.exit(results.every(Boolean) ? 0 : 1);
})();
