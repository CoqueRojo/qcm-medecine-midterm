// Word definitions (SAM, 21 Dec 2026): a medical word under the mouse shows simple English + French; tap or hold on a phone.
// Run: python3 -m http.server 8765 from the repo root, then: node gloss.js [outdir]  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2] || '/tmp';
const stub = `let cur={uid:'T',name:'Sam Tester',email:'t@example.com'};window.EFM2Account={init(c,f){setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
// words: plurals, spellings, longest term, capitals
const G = require('../../gloss.js');
global.window = {}; require('../../gloss-data.js');
const ix = G.index(window.EFM2_GLOSS), F = t => G.find(ix, t).map(x => x.k).join(',');
for (const [t, k] of [['Edema of the bronchi', 'oedema,bronchus'], ['acute kidney injury', 'acute kidney injury'], ['Crohn’s disease', "Crohn's disease"], ['PaCO₂ and PAO₂', 'PaCO2,PAO2'],
  ['metastases', 'metastasis'], ['voltage-gated', 'voltage gated'], ['two EPSPs', 'EPSP'], ['a flat limb', ''], ['mental graves', ''], ['Cushing triad', 'Cushing triad'], ['tumors', 'tumour']]) ok(F(t) === k, `"${t}" -> ${F(t) || 'nothing'}`);
ok(window.EFM2_GLOSS.every(d => d.length === 3 && d.every(Boolean)), `${window.EFM2_GLOSS.length} definitions, each in English and French`);
// where a word is on the screen: the middle of the first match inside sel
const spot = (p, sel, word) => p.evaluate(([sel, word]) => {
  for (const el of document.querySelectorAll(sel)) {
    const w = document.createTreeWalker(el, 4); let n;
    while ((n = w.nextNode())) { const i = n.data.toLowerCase().indexOf(word.toLowerCase()); if (i < 0 || !n.parentElement.getClientRects().length) continue;
      n.parentElement.scrollIntoView({ block: 'center' }); const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + word.length); const b = r.getClientRects()[0]; if (b && b.width) return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }
  } return null;
}, [sel, word]);
(async () => {
  const b = await chromium.launch();
  const open = async (opt) => {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...opt }); const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: stub }));
    return p;
  };
  const box = p => p.evaluate(() => { const g = document.getElementById('gloss'); return g && !g.hidden ? g.innerText : ''; });

  /* ---------- computer ---------- */
  let p = await open({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 });
  await p.goto(URL + '#/s3/sem1/car/summary/C2'); await p.waitForSelector('.story'); await p.waitForFunction(() => window.EFM2GL && EFM2GL.ready());
  let s = await spot(p, '.story p', 'orthopnoea'); await p.waitForTimeout(300);
  await p.mouse.move(s.x - 200, s.y - 60); await p.mouse.move(s.x, s.y, { steps: 5 }); await p.waitForTimeout(500);
  let t = await box(p); ok(/Orthopnoea/.test(t) && /lying flat/.test(t) && /orthopnée/.test(t), 'pc: orthopnoea in English and French');
  await p.screenshot({ path: `${OUT}/gloss-pc.png` });
  await p.mouse.move(5, 500); await p.waitForTimeout(400); ok(!(await box(p)), 'pc: gone when the mouse leaves');
  s = await spot(p, '.story p', 'pulmonary oedema'); await p.waitForTimeout(300); await p.mouse.move(s.x, s.y, { steps: 4 }); await p.waitForTimeout(500);
  ok(/^Pulmonary oedema/.test(await box(p)), 'pc: the whole term, not only "pulmonary"');
  await p.keyboard.press('Escape'); ok(!(await box(p)), 'pc: Escape closes it');
  await p.check('#recall', { force: true }); s = await spot(p, '.sec .body', 'oedema');
  if (s) { await p.waitForTimeout(300); await p.mouse.move(s.x, s.y, { steps: 4 }); await p.waitForTimeout(500); ok(!(await box(p)), 'pc: nothing on an answer hidden by recall mode'); }
  await p.click('#side [data-fly="set"]'); await p.click('#sidegl'); const off = await p.getAttribute('#sidegl', 'aria-pressed') === 'false'; await p.keyboard.press('Escape'); await p.uncheck('#recall', { force: true }); s = await spot(p, '.story p', 'orthopnoea'); await p.waitForTimeout(300); await p.mouse.move(s.x, s.y, { steps: 4 }); await p.waitForTimeout(500);
  ok(!(await box(p)) && off, 'pc: switched off in the menu');
  await p.click('#side [data-fly="set"]'); await p.click('#sidegl'); ok(await p.getAttribute('#sidegl', 'aria-pressed') === 'true', 'pc: switched on again');
  // a drawing (SVG text)
  await p.goto(URL + '#/s3/phy2/ren/summary/R1'); await p.waitForSelector('.story'); await p.waitForTimeout(500);
  const sv = await p.evaluate(() => { for (const x of document.querySelectorAll('#app svg text')) { const f = EFM2GL._find(x.textContent); if (f.length) { x.scrollIntoView({ block: 'center' }); const r = x.getExtentOfChar(f[0].a + 1), m = x.getScreenCTM(), q = new DOMPoint(r.x + r.width / 2, r.y + r.height / 2).matrixTransform(m); return { x: q.x, y: q.y, k: f[0].k }; } } return null; });
  if (sv) { await p.waitForTimeout(300); await p.mouse.move(sv.x, sv.y, { steps: 4 }); await p.waitForTimeout(500); ok((await box(p)).toLowerCase().startsWith(sv.k.toLowerCase()), `pc: a word of a drawing (${sv.k})`); }
  // a question in training: works, and a click still ticks the option; the pointer goes through the box
  const start = async pg => { await pg.goto(URL + '#/s3/sem1/car/exam/C2'); await pg.waitForTimeout(600); await pg.evaluate(() => { const q = [...document.querySelectorAll('#app button, #app label')].find(e => /^(practice|training|train)/i.test(e.textContent.trim())); if (q) q.click(); }); };
  const card = pg => pg.evaluate(() => { const l = document.querySelectorAll('#app .opt .ot'); for (const o of l) { const f = EFM2GL._find(o.textContent); if (f.length) return { i: [...l].indexOf(o), w: o.textContent.slice(f[0].a, f[0].b), k: f[0].k }; } return null; });
  await start(p); await p.click('#app [data-go="practice"], #app #start, #app [data-start]').catch(() => { });
  await p.waitForSelector('.opt', { timeout: 5000 });
  let c = null; for (let i = 0; i < 12 && !(c = await card(p)); i++) { await p.click('[data-check]').catch(() => { }); await p.click('[data-next]'); await p.waitForTimeout(150); }
  ok(!!c, 'pc: a training question with a medical word in an option');
  s = await spot(p, `.opt:nth-child(${c.i + 1}) .ot`, c.w); await p.waitForTimeout(300); await p.mouse.move(s.x, s.y, { steps: 4 }); await p.waitForTimeout(500);
  ok((await box(p)).toLowerCase().startsWith(c.k.toLowerCase()), `pc: option word "${c.w}"`); await p.screenshot({ path: `${OUT}/gloss-pc-question.png` });
  await p.mouse.click(s.x, s.y); await p.waitForTimeout(150); ok(await p.$eval(`.opt:nth-child(${c.i + 1})`, e => e.classList.contains('sel')), 'pc: a click still ticks the option');
  ok(!p.errs.length, 'pc: no script error ' + p.errs.join(' | '));

  /* ---------- phone ---------- */
  p = await open({ ...devices['iPhone 13'] });
  await p.goto(URL + '#/s3/sem1/car/summary/C2'); await p.waitForSelector('.story'); await p.waitForFunction(() => window.EFM2GL && EFM2GL.ready());
  s = await spot(p, '.story p', 'orthopnoea'); await p.waitForTimeout(400); await p.touchscreen.tap(s.x, s.y); await p.waitForTimeout(200);
  ok(/orthopnée/.test(await box(p)), 'phone: a tap on the word'); await p.screenshot({ path: `${OUT}/gloss-phone.png` });
  const r = await p.$eval('#gloss', e => { const q = e.getBoundingClientRect(); return [q.left, q.right, q.top, q.bottom, innerWidth, innerHeight]; });
  ok(r[0] >= 0 && r[1] <= r[4] && r[2] >= 0 && r[3] <= r[5], 'phone: the box stays on the screen');
  await p.touchscreen.tap(195, r[3] + 40 < 700 ? r[3] + 60 : 120); await p.waitForTimeout(200); ok(!/Orthopnoea/.test(await box(p)), 'phone: a tap elsewhere closes it');
  await start(p); await p.tap('#app [data-go="practice"], #app #start, #app [data-start]').catch(() => { }); await p.waitForSelector('.opt', { timeout: 5000 });
  c = null; for (let i = 0; i < 12 && !(c = await card(p)); i++) { await p.tap('[data-check]').catch(() => { }); await p.tap('[data-next]'); await p.waitForTimeout(150); }
  s = await spot(p, `.opt:nth-child(${c.i + 1}) .ot`, c.w); await p.waitForTimeout(400);
  const cdp = await p.context().newCDPSession(p), P = [{ x: s.x, y: s.y }], sel = () => p.$eval(`.opt:nth-child(${c.i + 1})`, e => e.classList.contains('sel'));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: P }); await p.waitForTimeout(650);
  ok((await box(p)).toLowerCase().startsWith(c.k.toLowerCase()), `phone: hold on an option word "${c.w}"`); await p.screenshot({ path: `${OUT}/gloss-phone-question.png` });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(300);
  ok(!(await sel()), 'phone: the hold does not tick the option'); ok(!!(await box(p)), 'phone: the box stays after the finger is lifted');
  await p.waitForTimeout(300); await p.touchscreen.tap(s.x, s.y); await p.waitForTimeout(200); ok(await sel(), 'phone: a short tap ticks the option');
  ok(!p.errs.length, 'phone: no script error ' + p.errs.join(' | '));

  /* ---------- exam: no definition ---------- */
  p = await open({ viewport: { width: 1280, height: 860 } });
  await p.goto(URL + '#/final/sem1'); await p.waitForFunction(() => window.EFM2GL && EFM2GL.ready()); await p.waitForTimeout(400);
  await p.evaluate(() => { const x = [...document.querySelectorAll('#app button, #app a')].find(e => /^(start|exam 1)/i.test(e.textContent.trim())); if (x) x.click(); }); await p.waitForTimeout(500);
  if (await p.$('#evgo')) await p.click('#evgo'); await p.waitForSelector('.opt', { timeout: 5000 });
  ok(await p.$('.qcard[data-ex]'), 'exam: the question card is marked');
  const ew = await p.evaluate(() => { for (const x of document.querySelectorAll('.stem, .opt .ot')) { const f = EFM2GL._find(x.textContent); if (f.length) return x.textContent.slice(f[0].a, f[0].b); } return null; });
  if (ew) { s = await spot(p, '.stem, .opt .ot', ew); await p.waitForTimeout(300); await p.mouse.move(s.x, s.y, { steps: 4 }); await p.waitForTimeout(500); ok(!(await box(p)), `exam: nothing on "${ew}"`); }
  ok(!p.errs.length, 'exam: no script error ' + p.errs.join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
