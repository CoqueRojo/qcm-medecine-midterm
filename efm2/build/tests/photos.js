// Describe the picture (SAM, 21 Dec 2026): real photos in Semiology, as a part of each summary and mixed on #/photos.
// Run: python3 -m http.server 8765 from the repo root, then: node photos.js  (needs playwright)
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), URL = 'http://localhost:8765/efm2/index.html';
const STUB = `let cb,cur={uid:'U1',name:'Test',email:'t@x.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){cur=null;cb(null);return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
const results = [];
const check = (name, ok, info) => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name, info === undefined ? '' : info); };
async function open(b, opt, hash) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...(opt) }); const p = await ctx.newPage();
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  p.on('response', r => { if (r.status() >= 400 && r.url().includes(':8765')) p.errs.push(r.status() + ' ' + r.url()); });
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await p.route('**youtube**', r => r.abort());
  await p.goto(URL + (hash || '')); await p.waitForTimeout(800);
  return p;
}
const go = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(700); };
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const saved = p => p.evaluate(() => (JSON.parse(localStorage.getItem('efm2-v1')) || {}).pic || {});
(async () => {
  // 1. the data
  global.window = {}; require(path.join(ROOT, 'pics/pics.js')); const PICS = global.window.EFM2_PICS;
  const gone = PICS.filter(p => !fs.existsSync(path.join(ROOT, p.i))).map(p => p.id);
  check('every picture has its file', !gone.length, gone.join(' ') || PICS.length);
  check('ids are unique', new Set(PICS.map(p => p.id)).size === PICS.length);
  const bad = PICS.flatMap(p => p.ch.filter(c => !fs.existsSync(path.join(ROOT, 'sum', c + '.js'))));
  check('every chapter exists', !bad.length, bad.join(' '));
  const poor = PICS.filter(p => !p.q || !p.say || !p.m || !p.x || !p.p.length || p.p.some(([x, y, r, t]) => x < 0 || x > 100 || y < 0 || y > 100 || r <= 0 || !t)).map(p => p.id);
  check('every picture has a description, findings inside it, a meaning and a trap', !poor.length, poor.join(' '));
  const nolic = PICS.filter(p => p.s && (!p.s.by || !/^CC/.test(p.s.lic) || !/^https:..(doi.org|pmc.ncbi.nlm.nih.gov)./.test(p.s.u))).map(p => p.id);
  check('every article picture has author, licence and link', !nolic.length, nolic.join(' '));
  const lost = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'sum')).filter(f => f.startsWith('sem1-') && f.endsWith('.js'))) {
    const t = fs.readFileSync(path.join(ROOT, 'sum', f), 'utf8');
    for (const m of t.matchAll(/(?:sum\/img|pics)\/[\w/.-]+\.(?:png|jpg|svg|webp)/g)) if (!fs.existsSync(path.join(ROOT, m[0]))) lost.push(f + ' ' + m[0]);
  }
  check('every image of the Semiology summaries exists', !lost.length, lost.join(' '));

  // 2. inside a summary
  const b = await chromium.launch();
  const p = await open(b, { viewport: { width: 1280, height: 900 } }, '#/s3/sem1/res/summary/R3a');
  const n = PICS.filter(x => x.ch.includes('sem1-res-R3a')).length;
  check('the summary has the part', /Describe the picture/.test(await p.textContent('#p h2')) && (await p.textContent('.dpc-top')).includes(`Picture 1 of ${n}`), n);
  check('the answer is hidden first', !(await p.$('#pbox .dpc-say')) && !(await p.$('#pbox .dpc-r')));
  await p.fill('.dpc-t', 'white base <b>'); await p.click('[data-show]');
  check('the answer shows with my text and one circle per finding', (await p.textContent('.dpc-me')).includes('white base <b>') && (await p.$$('#pbox .dpc-r')).length === (await p.$$('#pbox .dpc-l li')).length);
  await p.click('.dpc-l button'); check('a finding lights its circle', (await p.$$('#pbox .dpc-r.hi')).length === 1);
  await p.click('.dpc-ft [data-zoom]'); check('the picture opens large', await p.isVisible('.dpc-z'));
  await p.keyboard.press('Escape'); check('Escape closes it', !(await p.$('.dpc-z')));
  await p.click('[data-ok="0"]'); await p.waitForTimeout(200);
  const v = Object.values(await saved(p)); check('the mark is saved', v.length === 1 && v[0].r === 0 && v[0].t > 0, JSON.stringify(v));
  for (let i = 1; i < n; i++) { await p.click('[data-show]'); await p.click('[data-ok="1"]'); await p.waitForTimeout(80); }
  check('the end counts', (await p.textContent('.dpc-big')).includes(`${n - 1} of ${n} described well`));
  await p.click('[data-miss]'); check('the missed ones come back', (await p.textContent('.dpc-top')).includes('Picture 1 of 1'));

  // 3. all mixed, and by part
  await go(p, '#/photos'); check('mixed page: all the pictures', (await p.textContent('.dpc-top')).includes(`Picture 1 of ${PICS.length}`), PICS.length);
  await p.click('#side [data-fly="tools"]'); check('the menu has the page', !!(await p.$('.lnav a[href="#/photos"]'))); await p.keyboard.press('Escape');
  await p.click('.dpc-c[href="#/photos/end"]'); await p.waitForTimeout(500);
  const e = PICS.filter(x => x.ch.some(c => c.startsWith('sem1-end-'))).length;
  check('one part only', (await p.textContent('.dpc-top')).includes(`Picture 1 of ${e}`), e);
  await go(p, '#/s3/sem1'); check('the subject page links to it', !!(await p.$('main a.pclk')));
  await go(p, '#/s3/anat3'); check('no link in another subject', !(await p.$('main a.pclk')));
  await go(p, '#/s3/sem1/res/summary/R1a');
  check('a chapter without picture has no empty part', !!(await p.$('#pbox')) === PICS.some(x => x.ch.includes('sem1-res-R1a')));
  await p.reload(); await p.waitForTimeout(600); check('marks stay after a reload', Object.keys(await saved(p)).length === n);
  check('no error on the computer', !p.errs.length, p.errs.join(' | '));

  // 4. phone
  const q = await open(b, { ...devices['iPhone 13'] }, '#/photos'); check('phone: no sideways scroll', (await wide(q)) <= 0, await wide(q));
  await q.tap('[data-show]'); await q.waitForTimeout(100); check('phone: nor with the answer', (await wide(q)) <= 0, await wide(q));
  for (const k of ['car/summary/C1', 'end/summary/E7', 'dig/summary/G11']) { await go(q, '#/s3/sem1/' + k); check(`phone: ${k} no sideways scroll`, (await wide(q)) <= 0, await wide(q)); }
  check('no error on the phone', !q.errs.length, q.errs.join(' | '));
  await b.close();
  const f = results.filter(x => !x).length; console.log(`${results.length - f}/${results.length} passed`); process.exit(f ? 1 : 0);
})();
