// Label the diagrams (SAM, 21 Dec 2026): the course figures with their labels covered (#/lab, label.js, labels/).
// Run: python3 -m http.server 8765 from the repo root, then: node labels.js  (needs playwright)
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const URL = 'http://localhost:8765/efm2/index.html', SITE = path.join(__dirname, '..', '..');
const stub = cloud => `let cb,cur={uid:'U1',name:'Test',email:'t@x.com'};window.SENT=[];window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){cur=null;cb(null);return Promise.resolve()},load(){return Promise.resolve(${cloud ? JSON.stringify({ app: 'efm2', v: 2, J: JSON.stringify(cloud), t: 1 }) : 'null'})},save(...a){window.SENT.push(a);return Promise.resolve()}};`;
const results = [];
const check = (name, ok, info) => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name, info === undefined ? '' : info); };
async function open(b, opt, hash, o = {}) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...opt }); const p = await ctx.newPage(); p.setDefaultTimeout(4000);
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  if (o.local) await p.addInitScript(s => { if (!localStorage.getItem('efm2-v1')) localStorage.setItem('efm2-v1', s); }, JSON.stringify(o.local));
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: stub(o.cloud) }));
  await p.goto(URL + (hash || '')); await p.waitForTimeout(700);
  return p;
}
const to = async (p, h, sel) => { await p.evaluate(h => { location.hash = h; }, h); await p.waitForSelector(sel); await p.waitForTimeout(80); };
const S = p => p.evaluate(() => JSON.parse(localStorage.getItem('efm2-v1')));
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const DATA = (() => { const window = {}; eval(fs.readFileSync(path.join(SITE, 'labels/anat3.js'), 'utf8')); eval(fs.readFileSync(path.join(SITE, 'labels/index.js'), 'utf8')); return window; })();
const L = DATA.EFM2_LABELS.anat3, IX = DATA.EFM2_LABIX.anat3;
// answers every label of the figure shown; wrong(i, n) says which ones to get wrong
const fill = (p, x, wrong) => p.evaluate(async ([a, asked, bad]) => {
  const names = () => [...document.querySelectorAll('.lbx-ws button')], txt = b => b.childNodes[0].textContent;
  for (const [n, i] of asked.entries()) {
    document.querySelector(`.lbx-b[data-i="${i}"]`).click();
    if (bad.includes(n)) continue;
    names().find(b => txt(b).toLowerCase() === a[i].toLowerCase()).click();
  }
}, [x.a, x.a.map((_, i) => i).filter(i => !(x.x || []).includes(i)), wrong || []]);
(async () => {
  /* 1. the data */
  const bad = [];
  for (const x of L) {
    const n = x.a.length - (x.x || []).length, ix = (IX[x.c] || []).find(y => y[0] === x.k);
    if (!ix || ix[1] !== n) bad.push(x.k + ' index');
    if (x.b.length !== x.a.length || x.a.some(a => !a.trim())) bad.push(x.k + ' names');
    if (x.b.some(b => b[0] < 0 || b[1] < 0 || b[2] < 60 || b[3] < 60 || b[0] + b[2] > 10002 || b[1] + b[3] > 10002)) bad.push(x.k + ' box');
    for (const f of [`labels/${x.k}.webp`, `labels/t/${x.k}.webp`].concat(x.d ? [`slides/${x.d}/${x.n}.webp`] : [])) if (!fs.existsSync(path.join(SITE, f))) bad.push(f);
    // two covers must not hide each other: the overlap stays small
    x.b.forEach((a, i) => x.b.slice(i + 1).forEach(b => { const w = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]), h = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]); if (w > 0 && h > 0 && w * h > .3 * Math.min(a[2] * a[3], b[2] * b[3])) bad.push(x.k + ' overlap'); }));
  }
  check('every figure has its image, thumbnail, slide, boxes and names', !bad.length, `${L.length} figures ${bad.join(', ')}`);
  check('no figure twice', new Set(L.map(x => x.k)).size === L.length);
  const files = fs.readdirSync(path.join(SITE, 'labels')).filter(f => f.endsWith('.webp')).length;
  check('no image left over', files === L.length, files);

  const b = await chromium.launch();
  const jobs = [];
  /* 2. where it is found, and the list */
  jobs.push((async () => {
    const p = await open(b, { viewport: { width: 1440, height: 900 } }, '#/');
    await p.click('#side [data-fly="tools"]');
    check('menu has the page', await p.isVisible('#side a[href="#/lab"]'));
    check('the big data file waits for the page', !(await p.evaluate(() => window.EFM2_LABELS)));
    await p.click('#side a[href="#/lab"]'); await p.waitForSelector('.lbx-grid');
    check('list: every figure', (await p.$$('.lbx-grid li')).length === L.length);
    const dead = await p.evaluate(() => [...document.querySelectorAll('.lbx-ch h3 a')].filter(a => /^[A-Z]+\d+[a-z]?$/.test(a.lastChild.textContent.trim())).length);
    check('list: every chapter has its title', dead === 0);
    check('list: its module is lit in the menu', await p.isVisible('#side [data-fly="anat3"].on, #side [data-fly="tools"].on'));
    await to(p, '#/s3/anat3', 'a.lbx-lk'); check('module page links to it', await p.isVisible('a.lbx-lk[href="#/lab/anat3"]'));
    await to(p, '#/s3/anat3/ent', 'a.lbx-lk'); check('part page links to its figures', await p.isVisible('a.lbx-lk[href="#/lab/anat3/ent"]'));
    await p.click('a.lbx-lk'); await p.waitForSelector('.lbx-grid');
    check('part list: only its figures', (await p.$$('.lbx-grid li')).length === L.filter(x => x.c.startsWith('ent-')).length);
    await to(p, '#/s3/anat3/neuro/summary/N3', 'a.lbx-tb'); await p.click('a.lbx-tb'); await p.waitForSelector('.lbx-grid');
    check('a chapter summary leads to its figures', (await p.$$('.lbx-grid li')).length === IX['neuro-N3'].length);
    await to(p, '#/s3/vf', 'h1'); check('a module without figures has no link', !(await p.$('a.lbx-lk')));
    await to(p, '#/lab/anat3/nothing', '.lbx-grid'); check('a wrong address goes back to the list', (await p.evaluate(() => location.hash)) === '#/lab/anat3');
    check('list: no error', !p.errs.length, p.errs.join(' | '));
  })());
  /* 3. the word bank */
  jobs.push((async () => {
    const x = L.find(y => y.k === 'O4a'), n = x.a.length;     // two panels: the same muscles twice
    const p = await open(b, { viewport: { width: 1440, height: 900 } }, '#/lab/anat3/O4a'); await p.waitForSelector('.lbx-ws button');
    check('names covered: none in the page around the figure', (await p.$$('.lbx-b.open')).length === 0 && (await p.$$('.lbx-b.num,.lbx-b.cur')).length === n);
    check('Check waits for a first name', await p.isDisabled('#lbxck'));
    const words = await p.$$eval('.lbx-ws button', l => l.map(y => y.childNodes[0].textContent));
    check('word bank: each name once, in alphabetical order', new Set(words).size === words.length && words.join() === words.slice().sort((a, c) => a.localeCompare(c)).join());
    // a used name moves to the label where it is put next
    const single = words.findIndex(w => x.a.filter(a => a === w).length === 1);
    await p.click(`[data-w="${single}"]`); await p.click(`[data-w="${single}"]`);
    check('a used name moves to the new label', (await p.$$('.lbx-b.set')).length === 1 && (await p.textContent('.lbx-n b')).includes('Label'), await p.textContent('.lbx-n b'));
    await p.reload(); await p.waitForSelector('.lbx-ws button');
    await fill(p, x, [0, 1]); check('named so far', (await p.textContent('.lbx-ft .small')) === `${n - 2} of ${n} named`);
    await p.click('#lbxck'); await p.waitForSelector('.lbx-sc');
    check('score: twin labels accept either place', (await p.textContent('.lbx-sc b')) === `${n - 2} / ${n}`, await p.textContent('.lbx-sc b'));
    check('the real labels show', (await p.$$('.lbx-b.open')).length === n && (await p.$$('.lbx-b.bad')).length === 2);
    let r = (await S(p)).lab.O4a; check('score kept', r.ok === n - 2 && r.n === n && r.c === 1, JSON.stringify(r));
    await p.click('#lbxre'); await p.waitForSelector('.lbx-ws button');
    check('redo: only the missed ones are covered', (await p.$$('.lbx-b.num,.lbx-b.cur')).length === 2 && (await p.$$('.lbx-b.open')).length === n - 2);
    await p.evaluate(a => { for (let k = 0; k < 2; k++) { const i = +document.querySelector('.lbx-b.cur').dataset.i; [...document.querySelectorAll('.lbx-ws button')].find(y => y.childNodes[0].textContent === a[i]).click(); } }, x.a);
    await p.click('#lbxck'); await p.waitForSelector('.lbx-sc.full');
    r = (await S(p)).lab.O4a; check('redo does not change the score of the figure', r.ok === n - 2 && r.c === 1);
    await p.click('#lbxag'); await p.waitForSelector('.lbx-ws button'); await fill(p, x); await p.click('#lbxck'); await p.waitForSelector('.lbx-sc.full');
    r = (await S(p)).lab.O4a; check('all right: best score kept', r.ok === n && r.b === n && r.c === 2, JSON.stringify(r));
    await p.click('.lbx-ac a'); await p.waitForSelector('.lbx-ws button'); check('next diagram', !/O4a/.test(await p.evaluate(() => location.hash)));
    await p.keyboard.press('ArrowRight'); check('arrow keys change the label', /Label 2/.test(await p.textContent('.lbx-n b')));
    await to(p, '#/lab/anat3/mx-O4', '.lbx-grid'); check('list: figure marked all right', (await p.$$('.lbx-s.ok')).length === 1);
    await p.click('[data-show=new]'); check('filter "Not done"', (await p.$$('.lbx-grid li')).length === IX['mx-O4'].length - 1);
    await p.click('[data-show=redo]'); check('filter "With mistakes" empty', await p.isVisible('.lbx-none'));
    // a covered label that is not asked, and a figure with it, can be finished
    const h = L.find(y => (y.x || []).length);
    await to(p, '#/lab/anat3/' + h.k, '.lbx-ws button'); await fill(p, h); await p.click('#lbxck'); await p.waitForSelector('.lbx-sc');
    check('a label not asked stays covered and out of the score', (await p.textContent('.lbx-sc b')) === `${h.a.length - h.x.length} / ${h.a.length - h.x.length}` && (await p.$$('.lbx-b.hid')).length === h.x.length);
    check('bank: no error', !p.errs.length, p.errs.join(' | '));
  })());
  /* 4. from memory */
  jobs.push((async () => {
    const x = L.find(y => y.k === 'N3a'), n = x.a.length;
    const p = await open(b, { viewport: { width: 1280, height: 800 } }, '#/lab/anat3/N3a'); await p.waitForSelector('.lbx-ws button');
    await p.click('[data-md=mem]'); await p.waitForSelector('#lbxup');
    check('memory: no name shown before', !(await p.$('.lbx-a')) && !(await p.$('.lbx-ws')));
    for (let k = 0; k < n; k++) { await p.click('#lbxup'); if (!k) check('memory: uncovers this label only', (await p.$$('.lbx-b.open')).length === 1 && (await p.textContent('.lbx-a')) === x.a[0]); await p.click(`[data-kn="${k ? 1 : 0}"]`); }
    check('memory: score', (await p.textContent('.lbx-sc b')) === `${n - 1} / ${n}`);
    await p.reload(); await p.waitForSelector('#lbxup'); check('memory: the choice is remembered', true);
    check('memory: no error', !p.errs.length, p.errs.join(' | '));
  })());
  /* 5. phone, both ways, and tablet: one screen, everything reachable */
  for (const [name, d] of [['iPhone', devices['iPhone 13']], ['iPhone turned', devices['iPhone 13 landscape']], ['iPad', devices['iPad Mini']]]) jobs.push((async () => {
    const p = await open(b, { ...d }, '#/lab/anat3/E6e'); await p.waitForSelector('.lbx-ws button');
    const m = await p.evaluate(() => { const q = s => document.querySelector(s).getBoundingClientRect(), s = q('#lbxst'), w = q('.lbx-ws'), c = q('#lbxck'), o = q('.lbx-b.cur');
      return { tall: document.documentElement.scrollHeight - innerHeight, words: w.height, ck: c.bottom <= innerHeight && c.height >= 44, inView: o.left >= s.left - 1 && o.right <= s.right + 1 && o.top >= s.top - 1 && o.bottom <= s.bottom + 1, h: o.height, pane: s.height }; });
    check(`${name}: no scroll of the page`, m.tall <= 1 && (await wide(p)) <= 0, JSON.stringify(m));
    check(`${name}: figure, words and Check on the same screen`, m.words > 110 && m.ck && m.inView && m.pane > 150);
    let miss = 0; for (let k = 0; k < 10; k++) { await p.tap('.lbx-ws button:not(.used)'); await p.waitForTimeout(350); if (!await p.evaluate(() => { const s = document.querySelector('#lbxst').getBoundingClientRect(), o = document.querySelector('.lbx-b.cur').getBoundingClientRect(); return o.left >= s.left - 2 && o.right <= s.right + 2 && o.top >= s.top - 2 && o.bottom <= s.bottom + 2; })) miss++; }
    check(`${name}: the figure follows the label asked`, miss === 0, miss);
    await p.tap('#lbxck'); await p.waitForSelector('.lbx-sc'); check(`${name}: result, no sideways scroll`, (await wide(p)) <= 0);
    await to(p, '#/lab/anat3', '.lbx-grid'); check(`${name}: list, no sideways scroll`, (await wide(p)) <= 0);
    check(`${name}: no error`, !p.errs.length, p.errs.join(' | '));
  })());
  /* 6. every figure opens, its covers have a readable number, its longest answers fit */
  for (const part of [0, 1, 2]) jobs.push((async () => {
    const p = await open(b, { viewport: { width: 1366, height: 768 } }, '#/lab/anat3'); const out = [];
    for (const x of L.filter((_, i) => i % 3 === part)) {
      await p.evaluate(h => { location.hash = h; }, '#/lab/anat3/' + x.k); await p.waitForFunction(k => { const i = document.querySelector('#lbxim img'); return i && i.src.includes('/' + k + '.webp') && i.complete; }, x.k);
      const r = await p.evaluate(([n, w, h]) => { const i = document.querySelector('#lbxim img'), l = [...document.querySelectorAll('.lbx-b.num,.lbx-b.cur')]; return { load: i.naturalWidth === w && i.naturalHeight === h, n: l.length === n, f: Math.min(...l.map(b => parseFloat(getComputedStyle(b).fontSize))) }; }, [x.a.length - (x.x || []).length, x.w, x.h]);
      if (!r.load || !r.n || r.f < 7) out.push(x.k + ' ' + JSON.stringify(r));
    }
    check(`every figure opens (${part + 1}/3)`, !out.length && !p.errs.length, out.concat(p.errs).join(' | '));
  })());
  /* 7. the account: the newest score wins; a reset forgets the older ones */
  jobs.push((async () => {
    const r = (t, ok) => ({ t, n: 6, ok, b: ok, c: 1 });
    const p = await open(b, {}, '#/lab/anat3', { local: { q: {}, ex: [], pref: {}, lab: { N3a: r(200, 6), N3b: r(100, 1) } }, cloud: { q: {}, ex: [], pref: {}, lab: { N3a: r(100, 2), N3b: r(300, 5), N3d: r(50, 3) } } });
    const l = (await S(p)).lab; check('two devices: newest score of each figure', l.N3a.ok === 6 && l.N3b.ok === 5 && l.N3d.ok === 3, JSON.stringify(l));
    const z = await open(b, {}, '#/lab/anat3', { local: { q: {}, ex: [], pref: {}, lab: { N3a: r(200, 6) } }, cloud: { q: {}, ex: [], pref: {}, r0: 250, lab: { N3b: r(300, 5) } } });
    const k = (await S(z)).lab; check('a reset on another device forgets the older scores', !k.N3a && k.N3b.ok === 5, JSON.stringify(k));
  })());
  /* 8. no network: says so, and Try again works */
  jobs.push((async () => {
    const p = await open(b, {}, '#/'); let cut = true; await p.route('**/labels/anat3.js*', q => cut ? q.abort() : q.continue());
    await to(p, '#/lab', '.lbx-err'); cut = false; await p.click('.lbx-err button'); await p.waitForSelector('.lbx-grid'); check('no network: message, then Try again', true);
  })());
  const done = await Promise.allSettled(jobs); done.filter(d => d.status === 'rejected').forEach(d => check('a part of the test stopped', false, String(d.reason.message).split('\n').slice(0, 3).join(' ')));
  await b.close();
  const f = results.filter(x => !x).length; console.log(`${results.length - f}/${results.length} passed`); process.exit(f ? 1 : 0);
})();
