// "Don't mix up" (SAM, 22 Dec 2026): the look-alikes side by side and their mini-quiz (#/mix, and a part of each summary).
// Run: python3 -m http.server 8765 from the repo root, then: node confuse.js  (needs playwright)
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
const go = async (p, h, w) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(w || 450); };
// the right column of the question on the screen, read in the tables
const right = p => p.evaluate(() => {
  const x = s => document.querySelector(s), dec = t => { const d = document.createElement('div'); d.innerHTML = t; return d.textContent; };
  const cols = [...document.querySelectorAll('[data-o]')].sort((a, b) => a.dataset.o - b.dataset.o).map(b => b.textContent), k = x('.cf-qk').textContent, v = x('.cf-qv').textContent;
  for (const m of Object.values(window.EFM2_CONF_D)) for (const s of Object.values(m)) for (const c of Object.values(s)) for (const t of c)
    if (x('.cf-qt').textContent.endsWith(dec(t.t)) && t.c.map(dec).join('|') === cols.join('|')) for (const r of t.r) if (dec(r[0]) === k) { const i = r[1].map(dec).indexOf(v); if (i >= 0) return i; }
  return -1;
});
(async () => {
  const b = await chromium.launch();
  const p = await open(b, { viewport: { width: 1440, height: 900 } }, '#/');
  const ix = await p.evaluate(() => window.EFM2_CONF_I);
  await p.click('#side [data-fly="tools"]');
  check('menu has the page', await p.isVisible('#side a[href="#/mix"]'));
  await p.click('#side a[href="#/mix"]'); await p.waitForTimeout(500);
  check('#/mix opens a module', /^#\/mix\/\w+/.test(await p.evaluate(() => location.hash)), await p.evaluate(() => location.hash));
  for (const mid of Object.keys(ix)) {
    await go(p, '#/mix/' + mid);
    const want = Object.values(ix[mid]).reduce((t, s) => t + Object.keys(s).length, 0), got = (await p.$$('.cf-i li')).length;
    check(`${mid}: every chapter is listed`, got === want, `${got}/${want}`);
    const dead = await p.evaluate(() => [...document.querySelectorAll('.cf-i li')].filter(x => !x.querySelector('small').textContent.trim() || /^[A-Z]+\d+[a-z]?$/.test(x.querySelector('.t b').textContent.trim())).length);
    check(`${mid}: titles`, dead === 0, dead);
    const bad = await p.evaluate(m => { let n = 0; for (const s of Object.values(window.EFM2_CONF_D[m])) for (const c of Object.values(s)) for (const t of c) for (const r of t.r) if (r[1].length !== t.c.length) n++; return n; }, mid);
    check(`${mid}: full rows`, bad === 0, bad);
  }
  await go(p, '#/s3/sem1'); check('module page links to it', await p.isVisible('a.cf-lk[href="#/mix/sem1"]'));
  await go(p, '#/s3/sem1/car'); check('part page links to it', await p.isVisible('a.cf-lk[href="#/mix/sem1/car"]'));
  await go(p, '#/mix/sem1/car'); check('a part shows its own chapters', (await p.$$('.cf-i li')).length === Object.keys(ix.sem1.car).length);
  // a chapter
  await go(p, '#/mix/sem1/car-C2');
  check('a chapter shows its tables', (await p.$$('#cfbox .cf-t')).length === ix.sem1.car.C2[0]);
  await p.click('[data-ch]');
  const hidden = () => p.evaluate(() => getComputedStyle(document.querySelector('.cf-t tbody td span')).color);
  check('hide the answers', /, 0\)|transparent/.test(await hidden()), await hidden());
  await p.click('.cf-t tbody td'); check('a tap shows one answer', !/, 0\)|transparent/.test(await hidden()));
  // the quiz: all right
  await p.click('[data-cq]'); let n = 0, unknown = 0;
  const seen = new Set();
  while (await p.$('.cf-qv')) {
    const k = await p.textContent('.cf-qt') + '|' + await p.textContent('.cf-qk'); if (seen.has(k)) unknown++; seen.add(k);
    const j = await right(p); if (j < 0) { unknown++; break; }
    await p.click(`[data-o="${j}"]`); if (!(await p.$('.cf-r.ok'))) unknown++;
    await p.keyboard.press('Enter'); await p.waitForTimeout(60); n++; if (n > 12) break;
  }
  check('quiz: right answers counted, no line asked twice', unknown === 0 && new RegExp(`^${n} / ${n}`).test((await p.textContent('.cf-sc')).trim()), `${n} questions`);
  let r = await p.evaluate(() => JSON.parse(localStorage.getItem('efm2-v1')).mix);
  check('the score is saved', r && r['sem1-car-C2'] && r['sem1-car-C2'].b === 100 && r['sem1-car-C2'].c === 1, JSON.stringify(r));
  // the quiz: one mistake, then only that one again
  await p.click('[data-a]'); let first = true;
  while (await p.$('.cf-qv')) { const j = await right(p); const at = await p.$$eval('[data-o]', (l, j) => l.findIndex(b => +b.dataset.o === j), j); await p.keyboard.press(String(first ? (at ? 1 : 2) : at + 1)); first = false; await p.click('[data-n]'); await p.waitForTimeout(60); }
  check('one mistake is listed', (await p.$$('.cf-e li')).length === 1, await p.textContent('.cf-sc'));
  await p.click('[data-m]'); check('the missed one comes again alone', /^1 \/ 1/.test(await p.textContent('.cf-c')));
  await p.click('[data-x]'); check('stop goes back to the tables', (await p.$$('#cfbox .cf-t')).length === ix.sem1.car.C2[0] && /Last time/.test(await p.textContent('.cf-s')));
  // 10 mixed questions of a module
  await go(p, '#/mix/hist'); await p.click('[data-cq]'); check('mixed quiz has 10 questions and names the chapter', /1 \/ 10/.test(await p.textContent('.cf-c')) && await p.isVisible('.cf-qt .code'));
  await p.click('[data-x]'); check('back to the list', (await p.$$('.cf-i li')).length > 5);
  // in a summary
  await go(p, '#/s3/sem1/car/summary/C2', 1200);
  check('a part of the summary', (await p.$$('#m .cf-t')).length === ix.sem1.car.C2[0] && /Mix-ups/.test(await p.textContent('.snav')));
  await p.click('#m [data-cq]'); check('quiz inside the summary', await p.isVisible('#m .cf-qv')); await p.click('#m [data-x]');
  await go(p, '#/s3/bioc/bc/summary/C12', 1200); check('a chapter without tables has no such part', !(await p.$('#m')));
  check('address of an unknown chapter', await (async () => { await go(p, '#/mix/sem1/car-Z9'); return p.evaluate(() => location.hash); })() === '#/mix/sem1');
  check('no script error', p.errs.length === 0, p.errs.join(' | '));
  // phone and tablet: nothing wider than the screen, no cell cut
  const cut = q => q.evaluate(() => [...document.querySelectorAll('.cf-t :is(th,td)')].filter(x => x.offsetWidth && x.scrollWidth > x.clientWidth + 1).map(x => x.textContent.trim()));
  for (const [name, opt] of [['small phone', { ...devices['iPhone SE'], viewport: { width: 320, height: 568 } }], ['phone', devices['iPhone 13']], ['tablet', { viewport: { width: 820, height: 1180 } }], ['computer', { viewport: { width: 1280, height: 800 } }]]) {
    const q = await open(b, opt, '#/'); let w = 0; const c = [];
    for (const mid of Object.keys(ix)) { await go(q, '#/mix/' + mid, 300); w = Math.max(w, await wide(q)); for (const s of Object.keys(ix[mid])) for (const h of Object.keys(ix[mid][s])) { await go(q, `#/mix/${mid}/${s}-${h}`, 25); w = Math.max(w, await wide(q)); (await cut(q)).forEach(x => c.push(h + ': ' + x)); } }
    check(`${name}: no sideways scroll`, w <= 0, w); check(`${name}: no cut word`, c.length === 0, c.slice(0, 12).join(' | ') + (c.length > 12 ? ` … ${c.length}` : ''));
    check(`${name}: no script error`, q.errs.length === 0, q.errs[0]); await q.context().close();
  }
  await b.close();
  console.log(`${results.filter(Boolean).length}/${results.length}`); process.exit(results.every(Boolean) ? 0 : 1);
})();
