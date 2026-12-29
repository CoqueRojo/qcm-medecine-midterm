// The pictures of the summaries (SAM, 27 Dec 2026: "ugly, badly shown"): one plate for all, readable labels, full rows, full screen on a tap.
// Run: python3 -m http.server 8765 from the repo root, then: node figs.js [regex of chapters]  (all the chapters: about 40 s)
const { chromium } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', only = new RegExp(process.argv[2] || '.');
const STUB = `let cb;window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f({uid:'U1',name:'Test Person',email:'t@x.com'}),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
const LIST = require('fs').readdirSync(__dirname + '/../../sum').map(f => /^(\w+)-(\w+)-(\w+)\.js$/.exec(f)).filter(Boolean).map(m => `${m[1]}/${m[2]}/${m[3]}`).filter(k => only.test(k));
let bad = 0; const ok = (c, m, i) => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + m, c || i === undefined ? '' : i); };
// what is wrong with the pictures of the open chapter; min: smallest median label accepted
const scan = min => {
  const out = [], S = document.querySelector('.sum'), R = S.getBoundingClientRect(), name = f => (f.querySelector('.fg-t') || f).textContent.trim().slice(0, 40);
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push('the page is wider than the screen');
  S.querySelectorAll('.fig,.im,.slides figure').forEach(f => { if (!f.matches('.fg') && f.querySelector('svg,img') && !f.querySelector('.dpv')) out.push('no plate: ' + f.textContent.slice(0, 40)); });
  S.querySelectorAll('.fg').forEach(f => {
    const r = f.getBoundingClientRect(); if (!r.width) return;
    if (r.width < 110 || r.right > R.right + 2 || r.left < R.left - 2) out.push(`plate of ${Math.round(r.width)} px: ${name(f)}`);
    f.querySelectorAll('svg.fg-svg,.fg-s img').forEach(x => { const q = x.getBoundingClientRect(); if (q.right > r.right + 1 || q.left < r.left - 1) out.push('past its plate: ' + name(f)); if (x.tagName === 'IMG' && x.complete && !x.naturalWidth) out.push('missing file: ' + x.src); });
    f.querySelectorAll('.fg-s img').forEach(i => { const n = i.naturalWidth, w = n && Math.min(i.offsetWidth, i.offsetHeight * n / i.naturalHeight); if (n && !/\.svg$/.test(i.getAttribute('src')) && w > n * 1.2) out.push(`blurred, ${Math.round(w)} px for a picture of ${n}: ${i.getAttribute('src')}`); });
    f.querySelectorAll('svg.fg-svg').forEach(v => {
      const k = v.getScreenCTM().a, h = [...v.querySelectorAll('text')].flatMap(t => Array(t.textContent.trim().length).fill(parseFloat(getComputedStyle(t.querySelector('tspan') || t).fontSize) * k)).sort((a, b) => a - b), m = h[h.length >> 1];
      if (m && (m < min || m > 27)) out.push(`labels of ${m.toFixed(1)} px: ${name(f)}`);
    });
  });
  return [...new Set(out)];
};
(async () => {
  const b = await chromium.launch();
  const mk = async (o, dark) => {
    const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1366, height: 850 }, ...o });
    await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await ctx.route(/youtube|\.mp4|\/clips\/|\/slides\/.*webp/, r => r.abort());
    if (dark) await ctx.addInitScript(() => { try { localStorage.setItem('efm2-theme', 'dark'); } catch (e) { } });
    return ctx;
  };
  const page = async ctx => { const p = await ctx.newPage(); p.err = []; p.on('pageerror', e => p.err.push(e.message)); await p.goto(URL + '#/'); await p.waitForTimeout(1200); await p.evaluate(() => document.fonts.ready); return p; };
  const go = async (p, k) => {
    const [m, s, c] = k.split('/'), h = `#/s3/${m}/${s}/summary/${c}`;
    await p.evaluate(x => location.hash = x, h); await p.waitForFunction(x => location.hash === x && document.querySelector('.sum') && !document.querySelector('#app .ld'), h, { timeout: 9000 });
    await p.evaluate(() => Promise.all([...document.querySelectorAll('.sum .fg img')].map(i => { i.loading = 'eager'; return i.complete || new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 4000); }); })));
    await p.waitForTimeout(90);
  };
  const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
  const pc = await mk({}), ph = await mk(phone, true);
  for (const [n, ctx, min] of [['computer', pc, 8], ['phone', ph, 3.9]]) {
    const todo = LIST.slice(), found = [], err = [];
    await Promise.all([0, 1, 2].map(async () => { const p = await page(ctx); for (let k; k = todo.shift();) { try { await go(p, k); (await p.evaluate(scan, min)).forEach(x => found.push(k + ' ' + x)); } catch (e) { found.push(k + ' ' + e.message.split('\n')[0]); } } err.push(...p.err); await p.close(); }));
    ok(!found.length, `${LIST.length} chapters on a ${n}: every picture in its plate, nothing cut, labels readable`, found.slice(0, 20)); ok(!err.length, `no script error on a ${n}`, err.slice(0, 5));
  }
  for (const [n, ctx] of [['computer', pc], ['phone', ph]]) {
    const p = await page(ctx); await go(p, 'anat3/ent/E3');
    const f = p.locator('.sum .fg-s').first(); await f.scrollIntoViewIfNeeded(); await f.click();
    const k = () => p.textContent('.fgz-k'), a = await k(); ok(/^1 \/ \d+$/.test(a), `${n}: a tap opens the picture full screen`, a);
    await p.click('.fgz-a.nx'); ok(/^2 \//.test(await k()), `${n}: next`); await p.keyboard.press('ArrowLeft'); ok(/^1 \//.test(await k()), `${n}: arrow key back`);
    const w = () => p.evaluate(() => document.querySelector('.fgz-p').offsetWidth), w1 = await w(); await p.click('.fgz-p'); ok(await w() > w1 * 1.4, `${n}: a second tap makes it bigger`, [w1, await w()]);
    await p.keyboard.press('Escape'); ok(!await p.locator('.fgz').count() && await p.evaluate(() => document.activeElement.classList.contains('fg-z')), `${n}: Escape closes it and gives the place back`);
    await f.click(); await p.click('.fgz-x'); ok(!await p.locator('.fgz').count(), `${n}: × closes it`);
    await f.click(); await p.evaluate(() => location.hash = '#/s3'); await p.waitForTimeout(300); ok(!await p.locator('.fgz').count() && !await p.evaluate(() => document.documentElement.classList.contains('fgz-on')), `${n}: another page closes it`);
    ok(!p.err.length, `${n}: no script error`, p.err); await p.close();
  }
  // a narrower window: the rows are made again
  const p = await page(pc); await go(p, 'anat3/mx/F1');
  const full = () => p.evaluate(() => { const g = document.querySelector('.fg-g'), R = g.getBoundingClientRect().right, m = {}; [...g.children].forEach(x => { const r = x.getBoundingClientRect(); if (r.width) m[Math.round(r.top)] = Math.max(m[Math.round(r.top)] || 0, r.right); }); return Object.values(m).every(x => Math.abs(x - R) < 4); });
  ok(await full(), 'the course pictures fill their rows'); await p.setViewportSize({ width: 768, height: 1024 }); await p.waitForTimeout(300); ok(await full(), 'also after the window gets narrower');
  await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
