// Every screen (SAM, 24 Dec 2026): the site takes the whole screen on small and big windows, a phone turned, a zoomed page,
// a phone that asks for the "desktop site" (fit.js, fit.css). Nothing cut, nothing outside, the bars leave room to read.
// Run: python3 -m http.server 8765 from the repo root, then: node screens.js [folder for the pictures]  (needs playwright)
const { chromium } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2];
const STUB = `let cb;window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(window.__out?null:{uid:'U1',name:'Test Person',email:'t@x.com'}),10)},signIn(){return Promise.resolve()},signOut(){cb(null);return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let bad = 0; const ok = (c, m, i) => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + m, c || i === undefined ? '' : i); };
const PHONE = { width: 393, height: 852 }, TURNED = { width: 852, height: 393 };
// name: [width, height, touch, real screen]
const V = {
  'text at 150 %': [260, 440, 1], 'small phone': [320, 568, 1], 'android': [360, 640, 1], 'iPhone': [390, 664, 1], 'phone turned': [667, 331, 1], 'big phone turned': [844, 340, 1],
  'desktop site on a phone': [980, 1640, 1, PHONE], 'tablet': [768, 1024, 1], 'tablet turned': [1180, 740, 1], 'laptop at 200 %': [683, 330, 0],
  'laptop': [1366, 650, 0], 'full HD': [1920, 950, 0], 'laptop zoomed out to 50 %': [2732, 1300, 0], '4K': [3840, 1900, 0]
};
const PAGES = ['#/', '#/s3/sem1', '#/s3/bioc', '#/s3/anat3/neuro', '#/s3/anat3/ent/exam/E3', '#/s3/anat3/ent/summary/E3', '#/s3/sem1/res/summary/R1a', '#/stats', '#/cal', '#/sheet/bioc', '#/lab/ent', '#/quick/anat3', '#/weak', '#/mix/sem1', '#/patient', '#/photos', '#/final/sem1', '#/mark', '#/duel', '#/eve/anat3'];
const probe = () => {
  const vw = innerWidth, out = [], name = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.classList].map(c => '.' + c).join('');
  const inBox = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) return true; return false; };
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('svg') && e.tagName !== 'svg' || e.closest('.lnav') || e.matches('.vh,.crumbs')) continue;
    const r = e.getBoundingClientRect(), c = getComputedStyle(e); if (!r.width || !r.height || c.visibility === 'hidden') continue;
    if ((r.right > vw + 2 || r.left < -2) && !inBox(e)) out.push(name(e) + ' ' + Math.round(r.left) + '..' + Math.round(r.right));
    if (/hidden|clip/.test(c.overflowX) && e.scrollWidth > e.clientWidth + 2 && c.textOverflow !== 'ellipsis' || e.matches('.evh>*,.evnav button,.tabbar a') && e.scrollWidth > e.clientWidth + 1 && c.textOverflow !== 'ellipsis') out.push('cut ' + name(e) + ' ' + e.scrollWidth + '>' + e.clientWidth);
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) && !/checkbox|radio|range|file/.test(e.type) && matchMedia('(pointer:coarse)').matches && parseFloat(c.fontSize) < 16) out.push('field under 16px ' + name(e));
  }
  let bars = 0; for (const e of document.querySelectorAll('.top,.tabbar,.nav')) { const c = getComputedStyle(e); if (/fixed|sticky/.test(c.position) && c.display !== 'none') bars += e.getBoundingClientRect().height; }
  return { out, bars: bars / innerHeight, main: document.querySelector('main').getBoundingClientRect().width / vw, z: EFM2FIT.z() };
};
(async () => {
  const b = await chromium.launch();
  const open = async ([w, h, t, screen], hash, init) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!t, isMobile: !!t, serviceWorkers: 'block', ...(screen ? { screen } : {}) }), p = await ctx.newPage();
    p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); if (init) await p.addInitScript(init);
    await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await p.route(/youtube/, r => r.abort());
    await p.goto(URL + (hash || '#/')); await p.waitForTimeout(900); return p;
  };
  const click = (p, s) => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('missing: ' + s); e.click(); }, s);
  const go = async (p, h, ms) => { await p.evaluate(x => location.hash = x, h); await p.waitForTimeout(ms || 450); };
  const one = async k => {
    const p = await open(V[k]), wrong = [], [w, h] = V[k]; let bars = 0, main = 1, z = 1;
    const look = async n => {
      const r = await p.evaluate(probe); r.out.slice(0, 3).forEach(x => wrong.push(n + ' : ' + x)); bars = Math.max(bars, r.bars); if (n !== 'course') main = Math.min(main, r.main); z = r.z;
      if (OUT) await p.screenshot({ path: `${OUT}/${k}-${n}`.replace(/[^\w/.-]+/g, '_') + '.png' });
    };
    for (const h of PAGES) { await go(p, h, /summary|lab/.test(h) ? 900 : 350); await look(h.slice(2).replace(/\//g, '-') || 'home'); }
    await go(p, '#/s3/anat3/ent/exam/E3', 600); await click(p, '[data-go="practice"]'); await p.waitForTimeout(400); await look('question');
    await click(p, '.opt'); await click(p, '[data-check]'); await p.waitForTimeout(400); await look('correction');
    await click(p, '[data-course]'); await p.waitForTimeout(900); await look('course');
    await go(p, '#/s3/sem1/res/exam', 600); await click(p, '[data-go="exam"]'); await p.waitForTimeout(400); await look('exam start');
    await click(p, '#evgo'); await p.waitForTimeout(400); await look('exam question');
    ok(!wrong.length, `${k} (${w}×${h}): nothing cut, nothing outside`, wrong);
    ok(bars < .36, `${k}: the fixed bars leave ${Math.round(100 - 100 * bars)} % of the height`);
    if (w >= 1366) ok(main > .75, `${k}: the page takes ${Math.round(100 * main)} % of the width, scale ${z}`);
    ok(!p.errs.length, `${k}: no script error`, p.errs); await p.context().close();
  };
  const ks = Object.keys(V); await Promise.all([0, 1, 2, 3, 4].map(async i => { for (let j = i; j < ks.length; j += 5) await one(ks[j]); }));

  // which scale
  const z = async v => { const p = await open(v), r = await p.evaluate(() => [EFM2FIT.z(), document.documentElement.classList.contains('deskphone')]); await p.context().close(); return r; };
  ok((await z([1366, 650, 0]))[0] === 1 && (await z([390, 664, 1]))[0] === 1 && (await z([768, 1024, 1]))[0] === 1, 'phone, tablet, laptop: scale 1, nothing changes');
  const d = await z([980, 1640, 1, PHONE]); ok(d[1] && Math.abs(d[0] - 980 / 393) < .01, 'desktop site on a phone: back to the phone layout', d);
  // the sign-in page
  for (const k of ['small phone', 'phone turned', 'full HD', 'desktop site on a phone']) { const p = await open(V[k], '#/', () => { window.__out = 1; }), r = await p.evaluate(probe); if (await p.isVisible('#side')) r.out.push('the menu shows'); ok(!r.out.length, `${k}: sign-in page`, r.out); if (OUT) await p.screenshot({ path: `${OUT}/${k}-signin`.replace(/[^\w/.-]+/g, '_') + '.png' }); await p.context().close(); }
  // a window made bigger, then smaller, and a phone turned: the page follows without a reload
  let p = await open([1366, 650, 0]); await p.setViewportSize({ width: 2560, height: 1300 }); await p.waitForTimeout(300);
  const big = await p.evaluate(() => EFM2FIT.z()); await p.setViewportSize({ width: 500, height: 800 }); await p.waitForTimeout(300);
  ok(big > 1.7 && await p.evaluate(() => EFM2FIT.z()) === 1 && await p.isVisible('#tabbar'), 'the window changes size: the page follows', big); await p.context().close();
  // big screen: what is placed by the scripts lands at the right place
  p = await open([2560, 1300, 0], '#/s3/sem1/res/summary/R1a');
  await click(p, '#swbtn'); await p.waitForTimeout(300);
  if (await p.isVisible('#stopwatch, .swatch')) {
    const at = () => p.evaluate(() => { const r = document.querySelector('.swatch').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
    const a = await at(), x = a[0] + a[2] / 2, y = a[1] + 6; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x - 400, y - 300, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(200);
    const c = await at(); ok(Math.abs(c[0] - a[0] + 400) < 4 && Math.abs(c[1] - a[1] + 300) < 4, 'big screen: the stopwatch follows the mouse', [a, c]);
    await p.mouse.move(c[0] + c[2] / 2, c[1] + 6); await p.mouse.down(); await p.mouse.move(2555, 1295, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(200);
    const e = await at(); ok(e[0] + e[2] <= 2560 && e[1] + e[3] <= 1300, 'big screen: the stopwatch stays in the window', e);
  } else ok(false, 'big screen: the stopwatch opens');
  const word = await p.evaluate(() => { const w = document.createTreeWalker(document.querySelector('main'), 4); while (w.nextNode()) { const i = w.currentNode.data.search(/sputum/); if (i < 0) continue; const r = document.createRange(); r.setStart(w.currentNode, i); r.setEnd(w.currentNode, i + 6); const q = r.getBoundingClientRect(); if (q.top > 200 && q.bottom < 1000 && q.width) return [q.left, q.top, q.width, q.height]; } });
  await p.mouse.move(word[0] + 5, word[1] + 5); await p.mouse.move(word[0] + word[2] / 2, word[1] + word[3] / 2); await p.waitForTimeout(1200);
  const g = await p.evaluate(() => { const e = document.querySelector('#gloss'); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return [r.left, r.right, r.top, r.bottom]; });
  ok(g && Math.abs((g[0] + g[1]) / 2 - word[0] - word[2] / 2) < 60 && (Math.abs(g[2] - word[1] - word[3]) < 40 || Math.abs(word[1] - g[3]) < 40), 'big screen: the definition opens beside its word', [word, g]);
  if (OUT) await p.screenshot({ path: OUT + '/big-definition.png' });
  await p.context().close();
  await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL OK'); process.exit(bad ? 1 : 0);
})();
