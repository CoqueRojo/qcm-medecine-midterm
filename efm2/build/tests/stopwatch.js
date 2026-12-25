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
    await p.addInitScript(() => { const A = window.AudioContext; if (!A) return; const c = A.prototype.createOscillator; A.prototype.createOscillator = function () { window.__osc = (window.__osc || 0) + 1; return c.call(this); }; });
    await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: stub }));
    await p.goto(URL + '#/'); await p.waitForTimeout(900);
    const tap = s => dev ? p.tap(s) : p.click(s);
    const T = () => p.textContent('#swatch .sw-t');
    ok(await p.isHidden('#swatch'), `${tag} hidden until asked`);
    const bb = await p.$eval('#swbtn', e => e.getBoundingClientRect().toJSON());
    ok(await p.isVisible('#swbtn .swb-l') && (await p.textContent('#swbtn .swb-l')) === 'Stopwatch' && bb.width >= 100, `${tag} top bar button says "Stopwatch" (${Math.round(bb.width)} px wide)`);
    ok(!!(await p.$('#swbtn.new')), `${tag} button pulses before the first use`);
    await p.screenshot({ path: `${OUT}/stopwatch-${tag}-button.png`, clip: { x: 0, y: 0, width: dev ? 390 : 1280, height: 70 } });
    await tap('#swbtn'); await p.waitForTimeout(150);
    ok(await p.isVisible('#swatch') && (await T()) === '00:00', `${tag} top bar button shows it at 00:00`);
    ok(await p.getAttribute('#swbtn', 'aria-pressed') === 'true' && !(await p.$('#swbtn.new')), `${tag} top bar button lit, no more pulse`);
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
    // the question header has its own button (the top bar is hidden on a phone during a QCM)
    ok(await p.isVisible('.evh [data-swq]') && !!(await p.$('.evh [data-swq].on')), `${tag} question header: stopwatch button, lit`);
    await tap('.evh [data-swq]'); await p.waitForTimeout(150);
    ok(await p.isHidden('#swatch'), `${tag} question header button hides it`);
    await tap('.evh [data-swq]'); await p.waitForTimeout(150);
    ok(await p.isVisible('#swatch') && !!(await p.$('.evh [data-swq].on')), `${tag} and shows it again`);
    const hb = await p.$$eval('.evh > *', es => es.filter(e => e.offsetParent).map(e => e.getBoundingClientRect().right)), hw = await p.$eval('.evh', e => e.getBoundingClientRect().right);
    ok(Math.max(...hb) <= hw + 1, `${tag} question header still fits`);
    await p.evaluate(() => window.EFM2SW.show(false)); await p.evaluate(() => EFM2._t.startSession('sem1', ['sr01', 'sr02'], 'practice', 'Stopwatch test', 0)); await p.waitForTimeout(400);
    await p.screenshot({ path: `${OUT}/stopwatch-${tag}-qheader.png`, clip: { x: 0, y: 0, width: dev ? 390 : 1280, height: 120 } });
    await p.evaluate(() => window.EFM2SW.show(true)); await p.waitForTimeout(150);
    // hide while counting: the top bar shows the running time
    await p.goto(URL + '#/'); await p.waitForTimeout(500);
    await tap('#swatch .sw-x'); await p.waitForTimeout(1200);
    ok(await p.isHidden('#swatch') && /^\d\d:\d\d$/.test((await p.textContent('#swbtn .swb-t')).trim()) && await p.$('#swbtn.run'), `${tag} hidden while counting: top bar shows ${await p.textContent('#swbtn .swb-t')}`);
    await p.screenshot({ path: `${OUT}/stopwatch-${tag}-hidden.png`, clip: { x: 0, y: 0, width: vw[0], height: 80 } });
    // the menu switch
    if (dev) await tap('#sidebtn'); else await p.evaluate(() => document.body.classList.contains('side-off') && document.getElementById('sidebtn').click());
    await p.waitForTimeout(300);
    await p.click('#side [data-fly="set"]'); await p.waitForTimeout(200);
    ok(await p.getAttribute('#sidesw', 'aria-pressed') === 'false', `${tag} menu switch off`);
    await p.click('#sidesw'); await p.waitForTimeout(300);
    ok(await p.isVisible('#swatch') && !(await p.$('#swbtn.run')), `${tag} menu switch shows it again`);
    // Pomodoro: 45 / 10 by default, start, the work block ends → break with a chime, then back to work
    const P = () => p.evaluate(() => window.EFM2SW._po());
    await tap('#swatch [data-sw=m-po]'); await p.waitForTimeout(100);
    ok(await p.$('#swatch.po') && (await T()) === '45:00' && /Work 1/.test(await p.textContent('#swatch .sw-ph')), `${tag} Pomodoro tab: 45:00, Work 1`);
    ok(await p.isVisible('#swatch .sw-sk') && await p.isVisible('#swatch .sw-gr'), `${tag} Pomodoro: skip and settings buttons`);
    await tap('#swatch .sw-go'); await p.waitForTimeout(400);
    ok((await P()).run && (await p.evaluate(() => window.__osc || 0)) >= 6, `${tag} work block started, end chime planned (${await p.evaluate(() => window.__osc || 0)} notes)`);
    s = secs(await T()); ok(s >= 44 * 60 + 58 && s < 45 * 60, `${tag} counts down: ${await T()}`);
    await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('efm2-sw')); o.p0 -= 45 * 60000 - 1500; localStorage.setItem('efm2-sw', JSON.stringify(o)); });
    await p.reload(); await p.waitForTimeout(2500);
    let po = await P();
    ok(po.ph === 'b' && po.run && po.n === 1 && await p.$('#swatch.brk') && /Break/.test(await p.textContent('#swatch .sw-ph')), `${tag} work over: break runs by itself, 1 done today (${await T()})`);
    s = secs(await T()); ok(s > 9 * 60 + 50 && s <= 10 * 60, `${tag} break counts down from 10:00: ${await T()}`);
    await p.screenshot({ path: `${OUT}/stopwatch-${tag}-pomodoro-break.png` });
    await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('efm2-sw')); o.p0 -= 10 * 60000; localStorage.setItem('efm2-sw', JSON.stringify(o)); });
    await p.reload(); await p.waitForTimeout(900);
    po = await P();
    ok(po.ph === 'w' && !po.run && (await T()) === '45:00', `${tag} break over: waits for Start at 45:00`);
    // settings: 25 / 5
    await tap('#swatch .sw-gr'); await p.waitForTimeout(100);
    ok(await p.isVisible('#swatch .sw-set') && await p.$('#swatch [data-sw=pre][data-w="45"].on'), `${tag} settings open, 45/10 chosen`);
    await p.screenshot({ path: `${OUT}/stopwatch-${tag}-pomodoro-set.png` });
    await tap('#swatch [data-sw=pre][data-w="25"]'); await p.waitForTimeout(100);
    ok((await T()) === '25:00', `${tag} 25 / 5: 25:00`);
    // skip: straight to the break, running
    await tap('#swatch .sw-sk'); await p.waitForTimeout(300);
    po = await P(); ok(po.ph === 'b' && po.run && po.n === 1 && secs(await T()) <= 5 * 60, `${tag} skip: break now (not counted), ${await T()}`);
    // hidden: the top bar shows the break time
    await tap('#swatch .sw-x'); await p.waitForTimeout(400);
    ok(/^Break \d\d:\d\d$/.test((await p.textContent('#swbtn .swb-t')).trim()) && await p.$('#swbtn.run.brk'), `${tag} hidden: top bar shows "${(await p.textContent('#swbtn .swb-t')).trim()}"`);
    await p.evaluate(() => window.EFM2SW.show(true));
    // back to the stopwatch tab: it kept going on its own
    await tap('#swatch [data-sw=m-sw]'); await p.waitForTimeout(100);
    ok(!(await p.$('#swatch.po')) && secs(await T()) >= 1, `${tag} stopwatch tab: still counting on its own (${await T()})`);
    ok(!errs.length, `${tag} no page error ${errs.join(' | ')}`);
    await ctx.close();
  }
  await b.close();
  console.log(fails ? `${fails} FAILED` : 'all ok'); process.exit(fails ? 1 : 0);
})();
