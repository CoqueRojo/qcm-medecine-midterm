// Course slides next to the questions, on phone, iPad (upright and sideways) and PC:
// the slide loads, ticking an option keeps the page where it is, the next question opens its own slide,
// full screen opens and closes, the sheet never covers the bottom buttons, arrow keys in the viewer do not change the question.
// Run: python3 -m http.server 8765 from the repo root, then: node slides.js  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html';
const STUB = `let cb, cur = null; window.EFM2Account = { init(c, f) { cb = f; setTimeout(() => f(cur), 10); },
  signIn() { cur = { uid: 'U', name: 'U', email: 'u@example.com' }; cb(cur); return Promise.resolve(); }, signOut() { cur = null; cb(null); return Promise.resolve(); },
  load() { return Promise.resolve(null); }, save() { return Promise.resolve(); } };`;
const results = []; const check = (n, ok, i) => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + n, i == null ? '' : i); };
(async () => {
  const b = await chromium.launch();
  const devs = [['iPhone', devices['iPhone 13'], true], ['iPad', devices['iPad (gen 7)'], true], ['iPad sideways', devices['iPad (gen 7) landscape'], false], ['PC', { viewport: { width: 1440, height: 900 } }, false]];
  for (const [n, dev, sheet] of devs) {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...({ ...dev, deviceScaleFactor: 1 }) }); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await p.route('**fonts.g**', r => r.abort());
    await p.goto(URL); await p.waitForTimeout(400); await p.click('#gsign'); await p.waitForTimeout(500);
    await p.goto(URL + '#/mt/sem1-mt-dec14'); await p.waitForTimeout(500);
    await p.click('[data-go=practice]'); await p.waitForTimeout(500);
    await p.click('[data-course]'); await p.waitForTimeout(800);
    check(n + ': slide picture loaded', await p.evaluate(() => { const i = document.querySelector('#course .sv-stage img'); return !!(i && i.complete && i.naturalWidth); }));
    const geo = await p.evaluate(() => { const c = document.getElementById('course').getBoundingClientRect(), nv = document.querySelector('.nav .in').getBoundingClientRect(); return { cb: c.bottom, nt: nv.top, w: c.width }; });
    if (sheet) check(n + ': sheet above the bottom buttons', geo.cb <= geo.nt + 1, JSON.stringify(geo));
    else check(n + ': course on the side', geo.w < 800, JSON.stringify(geo));
    const maxY = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const y0 = Math.min(150, maxY);
    await p.evaluate(y => window.scrollTo(0, y), y0); await p.waitForTimeout(100);
    await p.evaluate(() => document.querySelectorAll('.opt')[1].click()); await p.waitForTimeout(200);
    check(n + ': ticking keeps the scroll', Math.abs(await p.evaluate(() => scrollY) - y0) < 2, y0);
    const s1 = await p.textContent('#course .sv-n');
    await p.click('#course [data-sv="1"]'); await p.waitForTimeout(300);
    const s2 = await p.textContent('#course .sv-n');
    check(n + ': next slide button', s1 !== s2, s1 + ' -> ' + s2);
    await p.focus('#course .course-b'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(200);
    check(n + ': arrow key turns the slide, not the question', (await p.textContent('.qp-n')).trim().startsWith('1'), await p.textContent('#course .sv-n'));
    await p.click('#course .sv-stage'); await p.waitForTimeout(400);
    check(n + ': full screen opens', await p.isVisible('.svfs img'));
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    check(n + ': full screen closes', !(await p.$('.svfs')));
    await p.evaluate(() => document.querySelector('[data-check]').click()); await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelector('[data-next]').click()); await p.waitForTimeout(600);
    check(n + ': next question opens its slide', /Slide 14 \//.test(await p.textContent('#course .sv-n')), await p.textContent('#course .sv-n'));
    check(n + ': no page error', errs.length === 0, errs.join('; '));
    await ctx.close();
  }
  await b.close();
  console.log(results.every(Boolean) ? 'ALL PASS' : 'SOME FAIL');
  process.exit(results.every(Boolean) ? 0 : 1);
})();
