// Virtual patient (SAM, 22 Dec 2026): the waiting room, the visit, the case read again (#/patient).
// Every patient is played through the page: all the key clues can be found in the 20 minutes, and the right diagnosis gives 10/10.
// Run: python3 -m http.server 8765 from the repo root, then: node patient.js  (needs playwright; AXE=path/to/axe.min.js adds the access checks)
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), URL = 'http://localhost:8765/efm2/index.html';
const STUB = `let cb,cur={uid:'U1',name:'Test',email:'t@x.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){cur=null;cb(null);return Promise.resolve()},load(){return Promise.resolve(window.__cloud||null)},save(){return Promise.resolve()}}`;
const results = [];
const check = (name, ok, info) => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name, info === undefined ? '' : info); };
async function open(b, opt, hash, before) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...(opt) }); const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  if (before) await p.addInitScript(before);
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await p.goto(URL + (hash || '')); await p.waitForTimeout(700);
  return p;
}
const go = async (p, h, w) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(w || 300); };
const saved = p => p.evaluate(() => JSON.parse(localStorage.getItem('efm2-v1') || '{}').vp || {});
// do one question, gesture or test through the page, as a student would
const LIB = () => {
  const $ = s => document.querySelector(s), Q = () => EFM2VP._t.q();
  window.T = {
    do(id) { const [, , k, g] = Q()[id]; $(`[data-k="${k}"]`).click(); [...document.querySelectorAll('[data-g]')].find(b => b.dataset.g === g).click(); const b = $(`[data-do="${id}"]`); if (!b || b.disabled) return false; b.click(); return !!$(`.done[data-r="${id}"] .a p`).textContent.trim(); },
    dx(i) { $('[data-dx]').click(); $(`.vp-dx [data-p="${i}"]`).click(); },
    // the cheapest way to find every clue
    best(c) { const n = new Set(), cost = q => Q()[q][2] === 'test' ? 2 : 1; for (const [ks] of c.k) if (!ks.some(k => n.has(k))) n.add(ks.slice().sort((a, b) => cost(a) - cost(b))[0]); return [...n]; },
  };
};
(async () => {
  const b = await chromium.launch();
  const p = await open(b, { viewport: { width: 1440, height: 900 } }, '#/');
  await p.click('#side [data-fly="tools"]'); check('menu has the page, with an icon', await p.isVisible('#side a[href="#/patient"] svg path'));
  await p.click('#side a[href="#/patient"]'); await p.waitForTimeout(600); await p.evaluate(LIB);
  const N = await p.evaluate(() => EFM2VP._t.cases().length);
  check('every patient is in the waiting room', (await p.$$('.vp-l li')).length === N && N === await p.evaluate(() => EFM2VP.count()), N);
  // nothing gives the diagnosis away before the end
  const leak = await p.evaluate(() => { const t = document.querySelector('#app').textContent.toLowerCase(); return EFM2VP._t.cases().filter(c => t.includes(c.d.toLowerCase())).map(c => c.id); });
  check('the waiting room does not name a diagnosis', leak.length === 0, leak.join(' '));
  const tells = await p.evaluate(() => EFM2VP._t.cases().filter(c => { const w = c.d.toLowerCase().split(/[ :,(]/)[0]; return w.length > 5 && c.open.toLowerCase().includes(w); }).map(c => c.id));
  check('no first sentence names its disease', tells.length === 0, tells.join(' '));
  const files = await p.evaluate(() => { const o = new Set(); EFM2VP._t.cases().forEach(c => Object.values(c.p).flat().forEach(x => o.add(EFM2_PICS.find(y => y.id === x).i))); return [...o]; });
  const lost = files.filter(f => !fs.existsSync(path.join(ROOT, f))); check('every picture exists', lost.length === 0, `${files.length} pictures ${lost.join(' ')}`);
  // every patient, played to the end: 10/10
  const bad = await p.evaluate(async () => {
    const out = [], wait = () => new Promise(r => setTimeout(r, 25));
    for (const c of EFM2VP._t.cases()) {
      location.hash = '#/patient/' + c.id; await wait();
      const l = T.best(c), miss = l.filter(k => !T.do(k)); if (miss.length) out.push(`${c.id}: ${miss} cannot be done`);
      document.querySelector('[data-dx]').click(); if (document.querySelectorAll('.vp-dx [data-p]').length !== 5) out.push(c.id + ': not 5 diagnoses'); T.dx(0);
      const r = document.querySelector('.vp-r'); if (!r) { out.push(c.id + ': no report'); continue; }
      if (r.querySelector('.vp-m b').textContent !== '10') out.push(`${c.id}: ${r.querySelector('.vp-m b').textContent}/10`);
      if (r.querySelectorAll('.vp-c li').length !== c.k.length || r.querySelectorAll('.vp-w dt').length !== 4 || /undefined|null|NaN|\bM: |\bF: /.test(r.textContent)) out.push(c.id + ': report not complete');
    }
    return out;
  });
  check('every patient can be solved, 10/10', bad.length === 0, bad.join(' | '));
  let s = await saved(p); check('every mark is saved', Object.keys(s).length === N && Object.values(s).every(r => r.p === 10 && r.c === 1 && r.t));
  await go(p, '#/patient'); check('the waiting room shows the marks and the diagnoses', (await p.$$('.vp-l em')).length === N && new RegExp(`${N} of ${N} seen`).test(await p.textContent('.vp-s')));
  // the slides of a clue
  await go(p, '#/patient/ie'); check('a patient already seen opens on the case, without a new mark', /You have seen/.test(await p.textContent('.vp-top')) && (await saved(p)).ie.c === 1);
  await p.click('[data-ref]'); await p.waitForTimeout(400);
  const sl = await p.evaluate(() => { const g = document.querySelector('.vp-dl img'); return [document.querySelector('.vp-dl').open, g.naturalWidth, g.alt]; }); check('a clue opens its slide', sl[0] && sl[1] > 0, sl.join(' '));
  await p.keyboard.press('ArrowRight'); check('next slide with the keyboard', (await p.getAttribute('.vp-dl img', 'alt')) !== sl[2]);
  await p.keyboard.press('Escape'); await p.waitForTimeout(100); check('Escape closes the slides', !(await p.$('.vp-dl')));
  // a wrong pick, then back to the patient, then right: 2 points
  await p.click('[data-again]'); await p.evaluate(() => T.do('start')); await p.click('[data-dx]'); await p.click('.vp-dx [data-p="2"]');
  check('a wrong pick says why not', (await p.textContent('.vp-dx .ko span')).length > 10 && await p.isVisible('.vp-dx [data-back]'));
  await p.click('[data-back]'); check('the visit goes on after a wrong pick', await p.isVisible('.vp-q [data-do]'));
  await p.reload(); await p.waitForTimeout(900); await p.evaluate(LIB);
  check('a reload keeps the visit', /19 min/.test(await p.textContent('.vp-t')) && await p.evaluate(() => EFM2VP._t.run().w.length === 1));
  await p.click('[data-k="note"]'); check('the notes list what was done', (await p.$$('#vpp .done')).length === 1);
  await p.evaluate(() => T.dx(0)); s = (await saved(p)).ie; check('second try: 2 points + clues; the best mark stays', s.l === 3 && s.p === 10 && s.c === 2, JSON.stringify(s));
  // two wrong picks: the end, with the right answer
  await p.click('[data-again]'); await p.evaluate(() => { T.dx(1); T.dx(2); }); check('two wrong picks end the visit', /did not find/.test(await p.textContent('.vp-top')) && (await p.$$('.vp-w .ko')).length === 2 && (await saved(p)).ie.l === 0);
  // the 20 minutes
  await p.click('[data-again]');
  const t = await p.evaluate(() => { let n = 0; for (const id of Object.keys(EFM2VP._t.q())) if (T.do(id)) n++; return [n, document.querySelector('.vp-t').textContent, [...document.querySelectorAll('#vpp [data-do]')].every(x => x.disabled)]; });
  check('after 20 minutes nothing more can be asked', t[0] === 20 && /Time is up/.test(t[1]) && t[2], t.join(' '));
  await p.click('[data-dx]'); check('time up: only the diagnosis is left', !(await p.$('.vp-dx [data-back]')) && (await p.$$('.vp-dx [data-p]')).length === 5);
  // the drawn body
  await go(p, '#/patient/lhf'); await p.click('[data-again]'); await p.click('.vp-z [data-z="Chest"] rect'); check('a tap on the chest opens its gestures', await p.isVisible('[data-do="lungs"]') && (await p.getAttribute('[data-g="Chest"]', 'aria-pressed')) === 'true');
  // the keyboard
  await p.focus('#vpt-exam'); await p.keyboard.press('ArrowRight'); check('arrows move between the tabs', (await p.getAttribute('#vpt-test', 'aria-selected')) === 'true');
  await p.focus('[data-do]'); await p.keyboard.press('Enter'); check('Enter asks, and the answer has the focus', await p.evaluate(() => document.activeElement.classList.contains('done')));
  // links, unknown address, next patient
  for (const [h, l] of [['#/s3/sem1', '#/patient'], ['#/s3/sem1/dig', '#/patient/dig']]) { await go(p, h, 500); check(`${h} links to the patients`, await p.isVisible(`a.vp-lk[href="${l}"]`)); }
  await go(p, '#/s3/anat3', 500); check('no link in another module', !(await p.$('a.vp-lk')));
  await go(p, '#/patient/dig'); check('one part', (await p.$$('.vp-l li')).length === await p.evaluate(() => EFM2VP.count('dig')));
  await go(p, '#/patient/zzz'); check('unknown address', await p.evaluate(() => location.hash) === '#/patient');
  await p.click('.vp-bar [data-next]'); await p.waitForTimeout(300); check('send me a patient', /^#\/patient\/\w+/.test(await p.evaluate(() => location.hash)) && await p.isVisible('.vp-open'));
  check('no script error', p.errs.length === 0, p.errs.join(' | ')); await p.context().close();
  // two devices, then a reset
  const cl = await open(b, {}, '#/patient', () => { const n = Date.now(); localStorage.setItem('efm2-v1', JSON.stringify({ q: {}, vp: { ie: { t: n - 5e3, p: 4, l: 4, c: 1 }, af: { t: n - 9e3, p: 9, l: 9, c: 1 } } })); window.__cloud = { J: JSON.stringify({ q: {}, vp: { ie: { t: n - 1e3, p: 8, l: 8, c: 2 }, pe: { t: n - 2e3, p: 6, l: 6, c: 1 } } }) }; });
  s = await saved(cl); check('two devices: the newest result of each patient wins', s.ie && s.ie.p === 8 && s.af && s.pe, JSON.stringify(s)); await cl.context().close();
  const rs = await open(b, {}, '#/patient', () => { const n = Date.now(); localStorage.setItem('efm2-v1', JSON.stringify({ q: {}, vp: { ie: { t: n - 9e6, p: 4, l: 4, c: 1 }, af: { t: n - 1e3, p: 9, l: 9, c: 1 } } })); window.__cloud = { J: JSON.stringify({ q: {}, r0: n - 5e6 }) }; });
  s = await saved(rs); check('a reset on another device drops the older marks', !s.ie && !!s.af, JSON.stringify(s)); await rs.context().close();
  // every size, light and dark, and the access checks
  const axe = process.env.AXE && fs.readFileSync(process.env.AXE, 'utf8');
  const sizes = [['small phone', { ...devices['iPhone SE'], viewport: { width: 320, height: 568 } }], ['phone', devices['iPhone 13']], ['phone, dark', { ...devices['iPhone 13'], colorScheme: 'dark' }], ['tablet', { viewport: { width: 820, height: 1180 } }], ['computer', { viewport: { width: 1280, height: 800 } }], ['computer, dark', { viewport: { width: 1280, height: 800 }, colorScheme: 'dark' }]];
  await Promise.all(sizes.map(async ([name, opt]) => {
    const q = await open(b, opt, '#/patient'), w = [], v = []; await q.evaluate(LIB);
    const look = async k => {
      const x = await q.evaluate(() => [document.documentElement.scrollWidth - document.documentElement.clientWidth, [...document.querySelectorAll('.vp button')].filter(x => x.offsetWidth && x.scrollWidth > x.clientWidth + 1).map(x => x.textContent)]);
      if (x[0] > 0 || x[1].length) w.push(k + ' ' + x);
      if (axe) { await q.evaluate(axe); (await q.evaluate(() => axe.run('.vp', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] }))).violations.forEach(y => v.push(`${k} ${y.id}: ${y.nodes.slice(0, 2).map(n => n.target).join(' ; ')}`)); }
    };
    await look('room');
    for (const id of ['ie', 'hypog', 'cor']) {
      await go(q, '#/patient/' + id); await look(id + ' ask');
      await q.evaluate(() => { for (const k of ['hands', 'look', 'echo', 'ecg']) T.do(k); }); await q.waitForTimeout(350); await look(id + ' tests');
      await q.evaluate(() => { document.querySelector('[data-k="note"]').click(); }); await look(id + ' notes');
      await q.evaluate(() => { T.dx(1); }); await look(id + ' diagnosis');
      await q.evaluate(() => { T.dx(0); document.querySelector('.vp-all').open = true; }); await look(id + ' report');
    }
    check(`${name}: nothing cut, no sideways scroll`, w.length === 0, w.slice(0, 5).join(' | ')); if (axe) check(`${name}: access (axe)`, v.length === 0, [...new Set(v)].slice(0, 6).join(' | '));
    check(`${name}: no script error`, q.errs.length === 0, q.errs[0]); await q.context().close();
  }));
  await b.close();
  console.log(`${results.filter(Boolean).length}/${results.length}`); process.exit(results.every(Boolean) ? 0 : 1);
})();
