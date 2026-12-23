// The loading bar (SAM, 23 Dec 2026): on a slow network the opening of the site, a chapter, a slide and a diagram show a bar that
// fills from 0 to 100 % and never goes back; on a fast network no bar shows; a cut network says so and "Try again" works.
// Run: python3 -m http.server 8765 from the repo root, then: node loading.js [shots dir] [base address]  (needs playwright)
const { chromium, devices } = require('playwright'), fs = require('fs'), path = require('path');
const OUT = process.argv[2] || '/tmp', URL = (process.argv[3] || 'http://localhost:8765') + '/efm2/index.html', ROOT = path.join(__dirname, '../..');
const STUB = `let cb;window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f({uid:'T',name:'Tester',email:'t@example.com'}),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
// writes down every number a bar shows, with what it says
const SPY = () => { window.__n = []; const f = () => { for (const [k, s] of [['boot', '#boot'], ['page', '#app .splash'], ['slide', '.sv-stage'], ['fig', '#lbxim']]) { const b = document.querySelector(s + ' .ld'); if (b && +getComputedStyle(b).opacity > .5) window.__n.push([k, +b.querySelector('.ld-n').textContent]); } requestAnimationFrame(f); }; f(); };
const seen = (p, k) => p.evaluate(k => window.__n.filter(x => x[0] === k).map(x => x[1]), k);
const up = l => l.every((x, i) => !i || x >= l[i - 1]);
const steps = l => new Set(l).size;

(async () => {
  // the size used for the opening
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const files = [...html.matchAll(/(?:src|href)="([a-z][^"?:]*\.(?:js|css))\?v=/g)].map(m => m[1]);
  const sum = files.reduce((t, f) => t + fs.statSync(path.join(ROOT, f)).size, 0);
  const said = +/BOOT_BYTES = (\d+)/.exec(fs.readFileSync(path.join(ROOT, 'load.js'), 'utf8'))[1];
  ok(Math.abs(said / sum - 1) < .12, `load.js knows the size of the page (${said}, really ${sum}): change BOOT_BYTES if not`);

  const b = await chromium.launch();
  await Promise.all([['iPhone 13', 'phone', 'light'], ['iPhone 13', 'phone-dark', 'dark'], [null, 'pc', 'light']].map(async ([dev, tag, th]) => {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? devices[dev] : { viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 }) });
    await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await ctx.route('**fonts.g**', r => r.abort());
    await ctx.addInitScript(t => { try { localStorage.setItem('efm2-theme', t); } catch (e) { } }, th); await ctx.addInitScript(SPY);
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    const cdp = await ctx.newCDPSession(p); await cdp.send('Network.enable');
    const net = kb => cdp.send('Network.emulateNetworkConditions', { offline: false, latency: kb ? 250 : 0, downloadThroughput: kb ? kb * 1024 : -1, uploadThroughput: kb ? kb * 1024 : -1 });
    const shot = n => p.screenshot({ path: `${OUT}/${tag}-${n}.png` });
    // Playwright answers account.js itself, without the slow network: give it its own delay
    await ctx.route('**/vendor/account.js*', async r => { await new Promise(ok => setTimeout(ok, 500)); await r.fulfill({ contentType: 'text/javascript', body: STUB }); });

    // ---- 1. the opening, slow ----
    await net(250);
    const t0 = Date.now(); p.goto(URL + '#/').catch(() => { });
    await p.waitForFunction(() => +((document.querySelector('#boot .ld-n') || {}).textContent) >= 35, null, { timeout: 40000 }); await shot('1-opening');
    await p.waitForSelector('#app .hm', { timeout: 40000 }); await p.waitForTimeout(700);
    let l = await seen(p, 'boot');
    ok(l[0] <= 12 && l[l.length - 1] === 100 && up(l) && steps(l) > 25, `${tag} opening: from ${l[0]} to ${l[l.length - 1]} %, ${steps(l)} steps, never back (${Date.now() - t0} ms)`);
    ok(!(await p.$('#boot')), `${tag} the opening screen is gone`);

    // ---- 2. a chapter never opened ----
    await net(60);
    await p.evaluate(() => { window.__n = []; location.hash = '#/s3/sem1/car/summary/C2'; });
    await p.waitForFunction(() => +((document.querySelector('#app .splash .ld-n') || {}).textContent) >= 45, null, { timeout: 40000 }); await shot('2-chapter');
    await p.waitForSelector('.shead', { timeout: 40000 });
    l = await seen(p, 'page');
    ok(l[0] <= 12 && l[l.length - 1] === 100 && up(l) && steps(l) > 25, `${tag} chapter: from ${l[0]} to ${l[l.length - 1]} %, ${steps(l)} steps, one bar for the module and the chapter`);

    // ---- 3. its slides ----
    await net(12);
    await p.evaluate(() => { window.__n = []; document.querySelector('.sv-stage').scrollIntoView({ block: 'center', behavior: 'instant' }); });
    await p.waitForFunction(() => window.__n.some(x => x[0] === 'slide' && x[1] >= 40), null, { timeout: 40000 }); await shot('3-slide');
    await p.waitForFunction(() => { const i = document.querySelector('.sv-stage img'); return i && i.complete && i.naturalWidth && !document.querySelector('.sv-stage .ld'); }, null, { timeout: 60000 });
    l = await seen(p, 'slide'); ok(up(l) && steps(l) > 8, `${tag} slide: up to ${l[l.length - 1]} %, ${steps(l)} steps, then the slide`);
    await net(0); await p.waitForTimeout(1500);
    await p.evaluate(() => { window.__n = []; document.querySelector('.sv [data-sv="1"]').click(); });
    ok(await p.evaluate(() => /\/2\.webp/.test(document.querySelector('.sv-stage img').src)), `${tag} the next slide, already there, comes at once`);
    await p.waitForTimeout(500); ok(!(await seen(p, 'slide')).length, `${tag} and without a bar`);

    // ---- 4. a diagram ----
    await net(40);
    await p.evaluate(() => { window.__n = []; location.hash = '#/lab/anat3'; });
    await p.waitForSelector('.lbx-grid a', { timeout: 40000 }); l = await seen(p, 'page');
    ok(l.length && l[l.length - 1] === 100 && up(l), `${tag} diagrams: up to ${l[l.length - 1]} %`);
    await net(0); await p.waitForTimeout(600); await net(12);
    await p.evaluate(() => { window.__n = []; location.hash = document.querySelector('.lbx-grid a').getAttribute('href'); });
    await p.waitForFunction(() => { const i = document.querySelector('#lbxim img'); return i && i.complete && i.naturalWidth; }, null, { timeout: 60000 });
    l = await seen(p, 'fig'); ok(steps(l) > 3 && up(l) && !(await p.$('#lbxim .ld')), `${tag} figure: ${steps(l)} steps, then the figure`);

    // ---- 5. fast: nothing shows ----
    await net(0); await p.evaluate(() => { window.__n = []; location.hash = '#/s3/bioc/bc/summary/C1'; }); await p.waitForSelector('.shead');
    ok(!(await seen(p, 'page')).length, `${tag} fast network: no bar`);

    // ---- 6. the network stops, then a file of the page is lost ----
    if (tag === 'phone') {
      let free; await ctx.route('**/sum/vf-*.js*', r => new Promise(ok => { free = () => r.continue().then(ok); }));
      await p.evaluate(() => { location.hash = '#/s3/vf/vf/summary/E1'; });
      await p.waitForFunction(() => /Nothing is coming/.test((document.querySelector('#app .ld-s') || {}).textContent || ''), null, { timeout: 20000 });
      ok(true, 'phone no network: the bar says that nothing is coming'); await shot('4-stopped');
      free(); await p.waitForSelector('.shead'); ok(true, 'phone network back: the chapter opens');
      let cut = true; await ctx.route('**/patient.js*', r => cut ? r.abort() : r.continue());
      await p.goto('about:blank'); await p.goto(URL + '#/'); await p.waitForSelector('.ld-e button'); await shot('5-lost');
      cut = false; await p.click('.ld-e button'); await p.waitForSelector('#app .hm', { timeout: 20000 }); await p.waitForTimeout(700);
      ok(!(await p.$('#boot')), 'phone a file lost at the opening: message, and Try again opens the site');
    }
    ok(!errs.length, `${tag} no page error ${errs.join(' | ')}`);
    await ctx.close();
  }));
  await b.close();
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
