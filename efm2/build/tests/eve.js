// The morning sheet (SAM, 21 Dec 2026): what to know and the traps of each chapter, one page per module (#/eve/<module>).
// Run: python3 -m http.server 8765 from the repo root, then: node eve.js  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html';
const STUB = `let cb,cur={uid:'U1',name:'Test',email:'t@x.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){cur=null;cb(null);return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
const results = [];
const check = (name, ok, info) => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name, info === undefined ? '' : info); };
async function open(b, opt, hash) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...(opt) }); const p = await ctx.newPage();
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await p.goto(URL + (hash || '')); await p.waitForTimeout(700);
  return p;
}
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
(async () => {
  const b = await chromium.launch();
  const p = await open(b, { viewport: { width: 1440, height: 900 } }, '#/');
  const mods = await p.evaluate(() => Object.keys(window.EFM2_EVE.ch));
  check('eve.js has modules', mods.length > 0, mods.join(' '));
  await p.click('#side [data-fly="tools"]');
  check('menu has the morning sheet', await p.isVisible('#side a[href="#/eve"]'));
  await p.click('#side a[href="#/eve"]'); await p.waitForTimeout(500);
  check('#/eve opens the next exam that has a sheet', /^#\/eve\/\w+/.test(await p.evaluate(() => location.hash)), await p.evaluate(() => location.hash));
  for (const mid of mods) {
    await p.evaluate(m => { location.hash = '#/eve/' + m; }, mid); await p.waitForTimeout(400);
    const want = await p.evaluate(m => window.EFM2_EVE.ch[m].filter(c => !(EFM2_FINALS.OFF[m] || []).includes(c.ch)).length, mid);
    const got = (await p.$$('.ev-ch')).length;
    check(`${mid}: one card per chapter`, got === want && /The morning sheet/.test(await p.textContent('main h1')), `${got}/${want}`);
    const dead = await p.evaluate(() => [...document.querySelectorAll('.ev-ch h3 .t')].filter(x => !x.textContent.trim() || /^[A-Z]+\d+[a-z]?$/.test(x.textContent.trim())).length);
    check(`${mid}: every chapter has a title`, dead === 0, dead);
  }
  await p.evaluate(() => { location.hash = '#/s3/anat3'; }); await p.waitForTimeout(400);
  check('module page links to its sheet', await p.isVisible('a.evlk[href="#/eve/anat3"]'));
  await p.evaluate(() => { location.hash = '#/eve/anat3'; }); await p.waitForTimeout(400);
  const first = await p.$('.ev-ch h3 a'); const href = await first.getAttribute('href');
  await first.click(); await p.waitForTimeout(800);
  check('a chapter title opens its summary', /\/summary\//.test(await p.evaluate(() => location.hash)), href);
  await p.evaluate(() => { location.hash = '#/eve/anat3'; }); await p.waitForTimeout(400);
  const nk = (await p.$$('.ev-k li')).length;
  await p.check('#evtraps'); await p.waitForTimeout(100);
  check('traps only hides the must-know lines', (await p.$$eval('.ev-k li', l => l.filter(x => x.offsetParent).length)) === 0 && nk > 0);
  await p.reload(); await p.waitForTimeout(700);
  check('traps only is remembered', await p.isChecked('#evtraps'));
  await p.uncheck('#evtraps');
  if ((await p.$$('.evtop a')).length) {
    await p.click('.evtop a'); await p.waitForTimeout(300);
    check('a "most asked" chip stays on the sheet', (await p.evaluate(() => location.hash)) === '#/eve/anat3');
  }
  check('no error on the computer', !p.errs.length, p.errs.join(' | '));
  const q = await open(b, { ...devices['iPhone 13'] }, '#/eve/anat3');
  check('phone: no sideways scroll', (await wide(q)) <= 0, await wide(q));
  check('no error on the phone', !q.errs.length, q.errs.join(' | '));
  await b.close();
  const f = results.filter(x => !x).length; console.log(`${results.length - f}/${results.length} passed`); process.exit(f ? 1 : 0);
})();
