// Midterm page (#/mt/<id>): home banner, only the midterm chapters, old prof chapter off by default, a session runs, no page error.
// Run: python3 -m http.server 8765 from the repo root, then: node midterm.js  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html';
const STUB = `let cb, cur = null; window.EFM2Account = { init(c, f) { cb = f; setTimeout(() => f(cur), 10); },
  signIn() { cur = { uid: 'U', name: 'U', email: 'u@example.com' }; cb(cur); return Promise.resolve(); }, signOut() { cur = null; cb(null); return Promise.resolve(); },
  load() { return Promise.resolve(null); }, save() { return Promise.resolve(); } };`;
const results = []; const check = (n, ok, i) => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + n, i || ''); };
(async () => {
  const b = await chromium.launch();
  for (const dev of ['iPhone 13', 'Desktop Chrome']) {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...({ ...devices[dev] }) }); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await p.addInitScript(() => { const T = Date.parse('2026-12-13T10:00:00+01:00'); const D = Date; Date.now = () => T; });
    await p.goto(URL); await p.waitForTimeout(400); await p.click('#gsign'); await p.waitForTimeout(500);
    await p.click('[data-hm="sem1"]'); await p.waitForTimeout(300);
    check(dev + ': home link to the midterm', await p.isVisible('.st-a a[href^="#/mt/"]'), await p.textContent('.st-a a[href^="#/mt/"]').catch(() => ''));
    await p.screenshot({ path: `/tmp/mt-home-${dev.replace(/ /g, '')}.png` });
    await p.click('.st-a a[href^="#/mt/"]'); await p.waitForTimeout(600);
    const chs = await p.$$eval('li[data-ch]', l => l.map(x => [x.dataset.ch, x.getAttribute('aria-checked')]));
    check(dev + ': only midterm chapters', JSON.stringify(chs.map(x => x[0])) === JSON.stringify(['R1a', 'R1b', 'R2a', 'R2b', 'R3a', 'R3b', 'R3c', 'RX', 'C1', 'C2', 'C3']), JSON.stringify(chs));
    check(dev + ': old prof chapter off by default', chs.find(x => x[0] === 'RX')[1] === 'false' && chs.filter(x => x[1] === 'true').length === 10);
    const start = await p.textContent('[data-go=practice]');
    check(dev + ': start count', /Start · (\d+)/.test(start), start);
    await p.screenshot({ path: `/tmp/mt-page-${dev.replace(/ /g, '')}.png`, fullPage: true });
    await p.click('[data-go=practice]'); await p.waitForTimeout(600);
    const first = await p.textContent('.qmeta').catch(() => '');
    check(dev + ': session starts on a Zaghba question', /R1a/.test(first) && /Zaghba final|Final 2025/.test(first), first);
    await p.screenshot({ path: `/tmp/mt-q-${dev.replace(/ /g, '')}.png` });
    // ticking RX adds the old questions
    await p.goto(URL + '#/mt/sem1-mt-dec14'); await p.waitForTimeout(500);
    // the number shown on the RX row (15 since the re-check of 14 Dec 2026, it was 24 before): not written here, so the test follows the data
    const rxN = +/(\d+)/.exec(await p.textContent('li[data-ch=RX] .n'))[1];
    await p.click('li[data-ch=RX]'); await p.waitForTimeout(300);
    const start2 = await p.textContent('[data-go=practice]');
    check(dev + ': RX adds its questions', rxN > 0 && (+/(\d+)/.exec(start2)[1]) - (+/(\d+)/.exec(start)[1]) === rxN, rxN + ' q: ' + start + ' -> ' + start2);
    // the Semiology 1 hub and the respiratory sub-module still work
    await p.goto(URL + '#/s3/sem1'); await p.waitForTimeout(400);
    check(dev + ': module hub banner', await p.isVisible('a.mtb'));
    await p.goto(URL + '#/s3/sem1/res'); await p.waitForTimeout(400);
    const rows = await p.$$eval('.chg li', l => l.map(x => x.textContent.replace(/\s+/g, ' ').trim()));
    check(dev + ': respiratory chapters list', rows.length === 8 && /RX/.test(rows[7]), rows.join(' | '));
    await p.goto(URL + '#/radar'); await p.waitForTimeout(400);
    check(dev + ': radar has no RX', !(await p.content()).includes('Old prof (Pr Dinh-Xuan'));
    check(dev + ': no page error', errs.length === 0, errs.join('; '));
    // after the midterm day the banner goes away
    await ctx.close();
  }
  const ctx = await b.newContext({ serviceWorkers: 'block' }); const p = await ctx.newPage();
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await p.addInitScript(() => { const T = Date.parse('2026-12-15T09:00:00+01:00'); Date.now = () => T; });
  await p.goto(URL); await p.waitForTimeout(400); await p.click('#gsign'); await p.waitForTimeout(400);
  check('after the midterm: no banner', !(await p.isVisible('.st-a a[href^="#/mt/"][href="#/mt/sem1-mt-dec14"]')));
  await b.close();
  console.log(results.every(Boolean) ? 'ALL PASS' : 'SOME FAIL'); process.exit(results.every(Boolean) ? 0 : 1);
})();
