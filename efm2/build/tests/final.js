// Chapters on the final (SAM, 16 Dec 2026): Anatomy 3 maxillofacial + eye chapters lit up everywhere, the others kept.
// Run: python3 -m http.server 8765 from the repo root, then: node final.js  (needs playwright). Shots go to /tmp/fin-*.png
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html';
const STUB = `let cb,cur={uid:'U1',name:'Test',email:'t@x.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){cur=null;cb(null);return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
const FIN = ['F4', 'F5a', 'F5b', 'O4', 'O5', 'O6'];
const results = [];
const check = (name, ok, info) => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name, info === undefined ? '' : info); };
async function open(b, opt, hash, dark) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...(opt) }); const p = await ctx.newPage();
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  if (dark) await p.addInitScript(() => { try { localStorage.setItem('efm2-theme', 'dark'); } catch (e) { } });
  await p.goto(URL + (hash || '')); await p.waitForTimeout(800);
  return p;
}
const go = async (p, h) => { await p.evaluate(x => location.hash = x, h); await p.waitForTimeout(700); };
const codes = (p, sel) => p.$$eval(sel, l => l.map(x => x.textContent.trim()));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
(async () => {
  const b = await chromium.launch();
  const p = await open(b, { viewport: { width: 1440, height: 900 } }, '#/');
  check('home: final banner', await p.isVisible('a.mtb[href="#/mt/anat3-final-mx"]'));
  check('home: the 6 final squares marked', same(await codes(p, '.cell.fin span'), FIN), await codes(p, '.cell.fin span'));
  await p.screenshot({ path: '/tmp/fin-home.png' });
  await go(p, '#/s3/anat3/mx/summary');
  check('summaries: box lists the 6 chapters', same(await codes(p, '.finbox .code'), FIN));
  check('summaries: every chapter still listed', (await p.$$('.sumlist > li:not(.pt)')).length === 14);
  check('summaries: only the final rows lit', same(await codes(p, '.sumlist li.fin:not(.pt) .code'), FIN), await codes(p, '.sumlist li.fin .code'));
  await p.screenshot({ path: '/tmp/fin-sumlist.png', fullPage: true });
  await go(p, '#/s3/anat3/ent/summary');
  check('summaries: ENT has no box and no badge', !(await p.$('.finbox')) && !(await p.$('.finb')));
  await go(p, '#/s3/anat3/mx/summary/O5');
  check('summary page O5: badge in header', await p.isVisible('.shead .finl .finb'));
  await p.screenshot({ path: '/tmp/fin-sum.png' });
  await go(p, '#/s3/anat3/mx/summary/O3');
  check('summary page O3: no badge', !(await p.$('.shead .finl')));
  await go(p, '#/s3/anat3/mx');
  check('sub page: box + lit rows', !!(await p.$('.finbox')) && (await p.$$('ul.chl li.fin')).length === 6);
  await go(p, '#/s3/anat3/mx/exam');
  check('QCM: final chapters lit', same(await codes(p, '.chs li.fin .code'), FIN), await codes(p, '.chs li.fin .code'));
  await p.click('[data-fin]'); await p.waitForTimeout(500);
  const on = await codes(p, '.chs li.on .code');
  check('QCM: "Only the final ones" keeps only final chapters', on.length > 0 && on.every(c => FIN.includes(c)), on);
  await p.screenshot({ path: '/tmp/fin-qcm.png', fullPage: true });
  await p.click('[data-all]'); await p.waitForTimeout(400);
  await go(p, '#/s3/anat3/mx/practice');
  check('AI questions: final chapters lit', (await p.$$('.chs li.fin')).length === 6);
  await go(p, '#/mt/anat3-final-mx');
  const mt = await codes(p, '.chs li .code');
  check('final page: only the 6 chapters', same(mt, FIN), mt);
  check('final page: questions to start', await p.isEnabled('[data-go=practice]'));
  await p.click('#side [data-fly="anat3"]');
  check('menu: final link in Anatomy 3', await p.isVisible('#side a.side-fin[href="#/mt/anat3-final-mx"]'));
  await p.screenshot({ path: '/tmp/fin-mt.png' });
  await go(p, '#/radar');
  check('radar: final badges', (await p.$$('.radl .finb')).length > 0);
  check('no page error', !p.errs.length, p.errs);
  // phone + dark
  const q = await open(b, devices['iPhone 13'], '#/s3/anat3/mx/summary', true);
  check('phone: no sideways scroll', await q.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  await q.screenshot({ path: '/tmp/fin-phone-dark.png' });
  await go(q, '#/s3/anat3/mx/summary/F4'); await q.screenshot({ path: '/tmp/fin-phone-sum.png' });
  check('phone: no page error', !q.errs.length, q.errs);
  await b.close();
  console.log(results.filter(Boolean).length + '/' + results.length + ' passed');
  process.exit(results.every(Boolean) ? 0 : 1);
})();
