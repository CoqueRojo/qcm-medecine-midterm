// Stopwatch (SAM, 21 Dec 2026): floats over every page, start / pause / reset, small, drag, hide;
// keeps counting through page changes and reloads; never covers the phone tab bar or the question buttons.
// Run: python3 -m http.server 8765 from the repo root, then: node stopwatch.js [outdir]  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2] || '/tmp';
const stub = `let cur={uid:'T',name:'Sam Tester',email:'t@example.com'};window.EFM2Account={init(c,f){setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const secs = t => t.split(':').map(Number).reduce((a, b) => a * 60 + b, 0);
const overlap = (a, b) => a && b && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
(async () => {
  const b = await chromium.launch();
  for (const [dev, tag] of [['iPhone 13', 'phone'], [null, 'pc']]) {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? { ...devices[dev] } : { viewport: { width: 1280, height: 860 } }) });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: stub }));
    await p.goto(URL + '#/'); await p.waitForTimeout(900);
    const tap = s => dev ? p.tap(s) : p.click(s);
    const T = () => p.textContent('#swatch .sw-t');
    ok(await p.isHidden('#swatch'), `${tag} hidden until asked`);
    await tap('#swbtn'); await p.waitForTimeout(150);
    ok(await p.isVisible('#swatch') && (await T()) === '00:00', `${tag} top bar button shows it at 00:00`);
    ok(await p.getAttribute('#swbtn', 'aria-pressed') === 'true', `${tag} top bar button lit`);
    await tap('#swatch .sw-go'); await p.waitForTimeout(2300);
    let s = secs(await T());
    ok(s >= 2 && s <= 3, `${tag} counts: ${await T()}`);
    ok(await p.isDisabled('#swatch .sw-re'), `${tag} reset locked while it counts`);
    if (dev) {
      const a = await p.$eval('#swatch', e => e.getBoundingClientRect().toJSON()), t = await p.$eval('#tabbar', e => e.getBoundingClientRect().toJSON());
      ok(a.y + a.height <= t.y, `${tag} sits above the tab bar (${Math.round(a.y + a.height)} <= ${Math.round(t.y)})`);
    }
    await p.screenshot({ path: `${OUT}/stopwatch-${tag}-home.png` });
    // other pages, reload: still counting
    await p.goto(URL + '#/stats'); await p.waitForTimeout(500);
    await p.reload(); await p.waitForTimeout(1200);
    s = secs(await T());
    ok(await p.isVisible('#swatch') && s >= 3 && await p.$('#swatch.run'), `${tag} still counting after a page change and a reload: ${await T()}`);
    // pause, reload: same time, paused; reset
    await tap('#swatch .sw-go'); const paused = await T(); await p.waitForTimeout(1300);
    ok((await T()) === paused && !(await p.$('#swatch.run')), `${tag} pause holds ${paused}`);
    await p.reload(); await p.waitForTimeout(900);
    ok((await T()) === paused, `${tag} paused time kept after reload`);
    ok(!(await p.isDisabled('#swatch .sw-re')), `${tag} reset free when paused`);
    await tap('#swatch .sw-re'); ok((await T()) === '00:00', `${tag} reset to 00:00`);
    // small, then a tap on the time makes it big again
    await tap('#swatch .sw-go');
    const big = await p.$eval('#swatch', e => e.offsetWidth);
    await tap('#swatch .sw-mn'); await p.waitForTimeout(100);
    const small = await p.$eval('#swatch', e => e.offsetWidth);
    ok(await p.$('#swatch.min') && small < big * 0.75, `${tag} small: ${big} -> ${small} px`);
    await p.screenshot({ path: `${OUT}/stopwatch-${tag}-small.png` });
    await tap('#swatch .sw-t'); await p.waitForTimeout(100);
    ok(!(await p.$('#swatch.min')), `${tag} tap on the time: big again`);
    // drag to the top left, kept after reload, kept inside a smaller window
    const r = await p.$eval('#swatch', e => e.getBoundingClientRect().toJSON());
    const sx = r.x + 30, sy = r.y + r.height / 2;
    await p.mouse.move(sx, sy); await p.mouse.down(); await p.mouse.move(sx - 60, sy - 80, { steps: 4 }); await p.mouse.move(40, 140, { steps: 6 }); await p.mouse.up();
    await p.waitForTimeout(100);
    const d = await p.$eval('#swatch', e => e.getBoundingClientRect().toJSON());
    ok(d.x < 40 && d.y < 160, `${tag} dragged to ${Math.round(d.x)},${Math.round(d.y)}`);
    await p.reload(); await p.waitForTimeout(900);
    const d2 = await p.$eval('#swatch', e => e.getBoundingClientRect().toJSON());
    ok(Math.abs(d2.x - d.x) < 2 && Math.abs(d2.y - d.y) < 2, `${tag} place kept after reload`);
    await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('efm2-sw')); o.x = 5000; o.y = 5000; localStorage.setItem('efm2-sw', JSON.stringify(o)); });
    await p.reload(); await p.waitForTimeout(900);
    const d3 = await p.$eval('#swatch', e => e.getBoundingClientRect().toJSON()), vw = await p.evaluate(() => [innerWidth, innerHeight]);
    ok(d3.x + d3.width <= vw[0] && d3.y + d3.height <= vw[1], `${tag} never off screen`);
    await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('efm2-sw')); o.x = o.y = null; localStorage.setItem('efm2-sw', JSON.stringify(o)); });
    await p.reload(); await p.waitForTimeout(900);
    // question page: the default place does not cover the question buttons
    await p.evaluate(() => EFM2._t.startSession('sem1', ['sr01', 'sr02'], 'practice', 'Stopwatch test', 0)); await p.waitForTimeout(600);
    const w = await p.$eval('#swatch', e => e.getBoundingClientRect().toJSON());
    const btns = await p.$$eval('.nav button, .nav a', es => es.filter(e => e.offsetParent).map(e => e.getBoundingClientRect().toJSON()));
    ok(await p.isVisible('#swatch') && btns.length && !btns.some(x => overlap(w, x)), `${tag} on a question: visible, covers none of the ${btns.length} bottom buttons`);
    ok(!!(await p.$('#swatch.min')) === !!dev, `${tag} on a question: ${dev ? 'small on a phone' : 'full size on a computer'}`);
    if (dev) {
      await tap('#swatch .sw-t'); await p.waitForTimeout(100); ok(!(await p.$('#swatch.min')), `${tag} tap opens it on the question`);
      await tap('#swatch .sw-mn'); await p.waitForTimeout(100); ok(!!(await p.$('#swatch.min')), `${tag} small again`);
    }
    await p.screenshot({ path: `${OUT}/stopwatch-${tag}-question.png` });
    // hide while counting: the top bar shows the running time
    await p.goto(URL + '#/'); await p.waitForTimeout(500);
    await tap('#swatch .sw-x'); await p.waitForTimeout(1200);
    ok(await p.isHidden('#swatch') && /^\d\d:\d\d$/.test((await p.textContent('#swbtn .swb-t')).trim()) && await p.$('#swbtn.run'), `${tag} hidden while counting: top bar shows ${await p.textContent('#swbtn .swb-t')}`);
    await p.screenshot({ path: `${OUT}/stopwatch-${tag}-hidden.png`, clip: { x: 0, y: 0, width: vw[0], height: 80 } });
    // the menu switch
    if (dev) await tap('#tabmenu'); else await p.evaluate(() => document.body.classList.contains('side-off') && document.getElementById('sidebtn').click());
    await p.waitForTimeout(300);
    ok(await p.getAttribute('#sidesw', 'aria-pressed') === 'false', `${tag} menu switch off`);
    await p.click('#sidesw'); await p.waitForTimeout(300);
    ok(await p.isVisible('#swatch') && !(await p.$('#swbtn.run')), `${tag} menu switch shows it again`);
    ok(!errs.length, `${tag} no page error ${errs.join(' | ')}`);
    await ctx.close();
  }
  await b.close();
  console.log(fails ? `${fails} FAILED` : 'all ok'); process.exit(fails ? 1 : 0);
})();
