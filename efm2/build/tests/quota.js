// A full device: when the browser has no room left to save files (QuotaExceededError), the site must still open,
// its chapters must load and the slides must turn. Before the fix every file failed and the site looked offline.
// Run: python3 -m http.server 8765 from the repo root, then: node quota.js  (needs playwright)
const { chromium, devices } = require('playwright');
const BASE = 'http://localhost:8765/';
const FAKE = `window.EFM2Account={init(c,onUser){setTimeout(()=>onUser({uid:'u1',name:'Sam',email:'s@x.com',photo:''}),30)},signIn(){},signOut(){},async load(){return null},async save(){}};`;
const results = []; const check = (n, ok, i) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n, i === undefined ? '' : i); };
(async () => {
  const b = await chromium.launch();
  for (const dev of ['Desktop Chrome', 'iPhone 13']) {
    const ctx = await b.newContext({ ...devices[dev] });
    await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={projectId:"x"};' }));
    await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
    await ctx.route('**fonts.g**', r => r.abort()); await ctx.route('**youtube**', r => r.abort());
    const p = await ctx.newPage(); const errs = [], failed = [];
    p.on('pageerror', e => errs.push(e.message));
    ctx.on('requestfailed', r => { if (r.url().startsWith(BASE)) failed.push(r.url().replace(BASE, '')); });
    // almost no room: the first files fill it, every later write fails
    const s = await ctx.newCDPSession(p); await s.send('Storage.overrideQuotaForOrigin', { origin: new URL(BASE).origin, quotaSize: 400000 });
    await p.goto(BASE + 'efm2/index.html#/'); await p.waitForTimeout(3000);
    await p.evaluate(() => location.hash = '#/s3/bioc/bc/summary/C1'); await p.waitForTimeout(2500);
    check(dev + ': device full, a chapter still loads', !/did not load/.test(await p.textContent('#app')) && /Pre-analytical/i.test(await p.textContent('#app')));
    await p.click('[data-j="v"]').catch(() => { }); await p.waitForSelector('.sv-b[data-sv="1"]', { timeout: 8000 }).catch(() => { });
    let bad = 0;
    for (let i = 0; i < 12; i++) {
      await p.click('.sv-b[data-sv="1"]');
      const n = await p.textContent('.sv-n b');
      await p.waitForFunction(n => { const im = document.querySelector('.sv-stage img'), m = document.querySelector('.sv-msg'); return (im.src.endsWith('/' + n + '.webp') && im.complete) || !m.hidden; }, n, { timeout: 10000 }).catch(() => { });
      if (await p.evaluate(() => !document.querySelector('.sv-msg').hidden)) bad++;
    }
    check(dev + ': device full, 12 slides turn', bad === 0, bad + ' failed');
    await p.reload(); await p.waitForTimeout(3000);
    const app = (await p.innerText('#app')).replace(/\s+/g, ' ');
    check(dev + ': device full, the site opens again after a reload', /Pre-analytical/i.test(app) && !/did not load/.test(app), app.slice(0, 80));
    check(dev + ': no file failed', failed.length === 0 && errs.length === 0, failed.slice(0, 4).concat(errs.slice(0, 2)).join(' | '));
    await ctx.close();
  }
  await b.close();
  const ok = results.filter(Boolean).length; console.log(`${ok}/${results.length} passed`); process.exit(ok === results.length ? 0 : 1);
})();
