// "Exam guide" (SAM, 28 Dec 2026): one sheet per exam, how each professor asks, what is asked the most (#/guide).
// Run: python3 -m http.server 8765 from the repo root, then: node guide.js  (needs playwright)
const { chromium, devices } = require('playwright'), { execFileSync } = require('child_process'), path = require('path'), fs = require('fs');
const URL = 'http://localhost:8765/efm2/index.html', ROOT = path.join(__dirname, '../..');
const STUB = `let cb,cur={uid:'U1',name:'Test',email:'t@x.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){cur=null;cb(null);return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
const results = [], check = (name, ok, info) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + name, info === undefined ? '' : info); };
async function open(b, opt, hash) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...opt }), p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await p.goto(URL + hash); await p.waitForSelector('.gd-m'); return p;
}
const go = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(300); };
// a page can need more than 300 ms when the computer is busy: wait for what it must show, 5 s at most
const until = (p, f, x) => p.waitForFunction(f, x, { timeout: 5000 }).then(() => true, () => false);
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
(async () => {
  const f = path.join(ROOT, 'guide/data.js'), was = fs.readFileSync(f, 'utf8'); let msg = '';
  try { execFileSync('node', [path.join(ROOT, 'build/guide/build.js')], { stdio: 'pipe' }); } catch (e) { msg = String(e.stderr).slice(0, 400); }
  check('every real question has its type and the site has the last count', !msg && fs.readFileSync(f, 'utf8') === was, msg);
  const b = await chromium.launch(), p = await open(b, { viewport: { width: 1440, height: 900 } }, '#/guide');
  check('the six exams', (await p.$$('.gd-m')).length === 6);
  const all = await p.evaluate(() => Object.entries(window.EFM2_GUIDE_D).flatMap(([m, l]) => l.map(x => [m, x])));
  for (const [m, x] of all) {
    await go(p, `#/guide/${m}/${x.k}`);
    const r = await p.evaluate(([m, k]) => {
      const c = window.EFM2_FINALS.CFG[m].find(x => x.id === k), t = document.querySelector('#app').innerText, n = s => document.querySelectorAll(s).length;
      return { who: document.querySelector('.gd-who').textContent.includes(`${c.n} questions out of 50`), ty: n('.gd-t li'), ch: n('ol.gd-c li') + n('article .gd-no a'), want: Object.keys(c.ch).length, bad: /undefined|NaN|Evalbox Dec/.test(t), few: /take these numbers as a hint/.test(t) };
    }, [m, x.k]);
    const sum = x.none ? 0 : x.r.reduce((a, n) => a + n, 0);
    check(`${m} ${x.k}: its number of questions, its kinds and every chapter of the final`, r.who && !r.bad && (x.none ? !r.ty : r.ty === x.ty.length && r.ch === r.want && r.few === (x.n < 15) && sum === x.n), JSON.stringify(r));
  }
  await go(p, '#/guide/anat3'); check('the mock is counted', /in the mock/.test(await p.textContent('.gd-t')) && /Mock exam, December 2026/.test(await p.textContent('.gd-r')));
  const links = await p.evaluate(() => [...new Set([...document.querySelectorAll('article a')].map(a => a.getAttribute('href')))]), dead = [];
  for (const h of links) { await go(p, h); if (!await until(p, h => h.startsWith(location.hash) && location.hash.split('/').length > 2 && !!document.querySelector('#app h1'), h)) dead.push(h); }
  check('every link of a sheet opens its page', links.length > 15 && !dead.length, dead.join(' '));
  await go(p, '#/guide/zzz'); check('an unknown exam goes back to the list', await p.evaluate(() => location.hash) === '#/guide');
  for (const [h, to] of [['#/s3/anat3', '#/guide/anat3'], ['#/s3/phy2/bio', '#/guide/phy2/bio'], ['#/dates', '#/guide'], ['#/tools', '#/guide']]) { await go(p, h); check(`${h} leads to it`, await p.waitForSelector(`#app a[href="${to}"]`, { timeout: 5000 }).then(() => true, () => false)); }
  check('no page error', !p.errs.length, p.errs.join(' | '));
  await Promise.all([['iPhone 13', devices['iPhone 13']], ['iPad', devices['iPad (gen 7)']], ['small phone', { viewport: { width: 320, height: 640 } }]].map(async ([tag, o]) => {
    const q = await open(b, o, '#/guide'); let w = await wide(q);
    for (const h of ['anat3/eye', 'sem1/dig', 'bioc', 'hist/art']) { await go(q, '#/guide/' + h); await q.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; })); w = Math.max(w, await wide(q)); }
    check(`${tag}: nothing wider than the screen`, w <= 0 && !q.errs.length, `${w} ${q.errs.join(' ')}`);
  }));
  await b.close(); const bad = results.filter(x => !x).length;
  console.log(bad ? `${bad} FAILED of ${results.length}` : `ALL PASS (${results.length})`); process.exit(bad ? 1 : 0);
})();
