// The hint before the answer and the "Why?" said out loud after it (SAM, 25 Dec 2026).
// Run: python3 -m http.server 8765 from the repo root, then: node why.js [folder for the shots]  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2] || '/tmp';
const STUB = `let cb,cur={uid:'U1',name:'Test',email:'t@x.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){cur=null;cb(null);return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
async function open(b, opt, hash, dark) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...opt }), p = await ctx.newPage();
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  if (dark) await p.addInitScript(() => { try { localStorage.setItem('efm2-theme', 'dark'); } catch (e) { } });
  await p.goto(URL + hash); await p.waitForTimeout(900);
  return p;
}
const vis = (p, s) => p.isVisible(s);
const qid = p => p.evaluate(() => { const s = JSON.parse(localStorage.getItem('efm2-sess')); return s.ids[s.i]; });
const has = (p, id) => p.evaluate(x => EFM2WHY.of(x), id);
// moves on to the first question of the session that asks a why
async function toWhy(p) { for (let k = 0; k < 40; k++) { if ((await has(p, await qid(p)))[1]) return true; await p.click('[data-check]'); await p.click('[data-next]'); } return false; }
(async () => {
  const b = await chromium.launch();
  for (const [tag, opt, dark] of [['computer', { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 }], ['phone', devices['iPhone 13'], true]]) {
    const p = await open(b, opt, '#/s3/sem1/res/practice/R3a', dark);
    await p.click('[data-go=practice]'); await p.waitForTimeout(700);
    ok(await toWhy(p), `${tag}: a question with a why`);
    const id = await qid(p), [h, q, a] = await has(p, id);
    ok(await vis(p, '[data-wyh]') && !(await vis(p, '#wyh')), `${tag}: the hint is a closed button`);
    ok(!(await p.$('.wy')), `${tag}: no why before the answer`);
    const y0 = await p.evaluate(() => scrollY);
    await p.click('[data-wyh]');
    ok((await p.textContent('#wyh')) === h && await vis(p, '#wyh'), `${tag}: the hint opens`);
    await p.click('.opt >> nth=0');
    ok(await vis(p, '#wyh'), `${tag}: the hint stays open after a tick`);
    await p.screenshot({ path: `${OUT}/why-${tag}-1-hint.png` });
    await p.click('[data-check]'); await p.waitForTimeout(600);
    ok(!(await p.$('[data-wyh]')), `${tag}: no hint after the answer`);
    ok(await vis(p, '.verdict') && (await p.textContent('.wy-q')) === q, `${tag}: the why is asked under the verdict`);
    ok(!(await vis(p, '.wy-a')) && !(await vis(p, '.expl')), `${tag}: its answer and the explanation are hidden`);
    ok(await p.evaluate(() => { const b = document.querySelector('[data-wyw]').getBoundingClientRect(), n = document.querySelector('.evnav'); return b.top > 0 && b.bottom <= (n ? n.getBoundingClientRect().top : innerHeight); }), `${tag}: the button Show the answer is in view, above the bottom bar`);
    await p.screenshot({ path: `${OUT}/why-${tag}-2-asked.png` });
    await p.click('[data-wyw]'); await p.waitForTimeout(200);
    ok((await p.textContent('.wy-a')) === a && await vis(p, '.wy-a') && await vis(p, '.expl') && !(await vis(p, '[data-wyw]')), `${tag}: Show the answer opens both`);
    await p.screenshot({ path: `${OUT}/why-${tag}-3-answer.png` });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${tag}: nothing wider than the screen`);
    await p.reload(); await p.waitForTimeout(900);
    ok(await vis(p, '.wy-a'), `${tag}: still open after a reload`);
    ok(!p.errs.length, `${tag}: no error ${p.errs.join()}`);
    await p.context().close();
  }
  // keys, a question without a why, the switch
  let p = await open(b, { viewport: { width: 1280, height: 900 } }, '#/s3/sem1/res/practice/R3a');
  await p.click('[data-go=practice]'); await p.waitForTimeout(700);
  await p.keyboard.press('h'); ok(await vis(p, '#wyh'), 'key H opens the hint');
  await p.keyboard.press('h'); ok(!(await vis(p, '#wyh')), 'key H closes it');
  await p.keyboard.press('Enter');
  if (!(await has(p, await qid(p)))[1]) ok(!(await p.$('.wy')) && await vis(p, '.expl'), 'no why on this question: the correction is open'); else ok(false, 'the first question of R3a should have no why');
  await p.keyboard.press('Enter'); await toWhy(p); await p.keyboard.press('Enter'); await p.keyboard.press('w');
  ok(await vis(p, '.wy-a'), 'key W shows the answer of the why');
  await p.evaluate(() => location.hash = '#/s3/sem1/res/practice'); await p.waitForTimeout(500);
  await p.click('#fbox > summary'); await p.click('label:has([data-why])'); await p.waitForTimeout(300);
  await p.evaluate(() => { for (const x of document.querySelectorAll('[data-go=practice]')) x.click(); }); await p.waitForTimeout(500);
  await toWhy(p); await p.click('[data-check]');
  ok(await vis(p, '.wy-a') && await vis(p, '.expl') && !(await vis(p, '[data-wyw]')), 'switched off in Options: why and correction open at once');
  await p.context().close();
  // the exams: no hint
  p = await open(b, { viewport: { width: 1280, height: 900 } }, '#/s3/sem1/res/practice');
  await p.click('.la2 [data-go=exam]'); await p.waitForTimeout(500);
  await p.evaluate(() => { const x = [...document.querySelectorAll('.evgo .evbtn')].find(y => /start/i.test(y.textContent)); x.click(); }); await p.waitForTimeout(400);
  ok(await p.$('.evx.ev .opt') && !(await p.$('[data-wyh]')) && !(await p.$('.wy')), 'Evalbox exam: no hint, no why');
  await p.keyboard.press('h'); ok(!(await p.$('#wyh')), 'Evalbox exam: key H does nothing');
  await p.context().close();
  p = await open(b, { viewport: { width: 1280, height: 900 } }, '#/s3/sem1/res/practice');
  await p.click('#fbox > summary'); await p.click('label:has([data-ev="0"])'); await p.waitForTimeout(300); await p.click('.la2 [data-go=exam]'); await p.waitForTimeout(500);
  ok(await p.$('.evx.free .opt') && !(await p.$('[data-wyh]')), 'exam one by one: no hint');
  await p.context().close();
  // weak points
  p = await open(b, { viewport: { width: 1280, height: 900 } }, '#/s3/sem1/res/practice/R3a');
  await p.click('[data-go=practice]'); await p.waitForTimeout(500);
  for (let k = 0; k < 6; k++) { await p.click('[data-check]'); await p.click('[data-next]'); }
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('efm2-v1')); for (const k in s.q) if (s.q[k].t) s.q[k].t -= 2 * 864e5; if (s.log) s.log.forEach(x => x[0] -= 2 * 864e5); localStorage.setItem('efm2-v1', JSON.stringify(s)); });
  await p.goto(URL + '#/weak/sem1'); await p.reload(); await p.waitForTimeout(1200);
  await p.evaluate(() => { const x = [...document.querySelectorAll('#app button')].find(y => /start/i.test(y.textContent)); if (x) x.click(); }); await p.waitForTimeout(1500);
  // the round is drawn at random and most of the questions have a hint alone: here each one also gets a why, so that the page is tested every time
  await p.evaluate(() => { for (const q of EFM2WEAK._t.all('sem1').l) { const w = EFM2WHY.of(q.id); if (w[0] && !w[1]) EFM2WHY.add({ [q.id]: [w[0], 'Why is it right?', 'Because of the course.'] }); } });
  let seen = 0, why = 0;
  for (let k = 0; k < 12 && await p.$('#wkr'); k++) {
    if (await p.$('#wkv')) await p.click('#wkv');
    if (await p.$('#wkhi [data-wyh]')) seen++;
    await p.click('.opt >> nth=0'); await p.click('#wkc'); await p.waitForTimeout(150);
    if (await p.$('#wkf .wy')) { why++; const h0 = !(await vis(p, '#wkf .expl')); await p.click('#wkf [data-wyw]'); ok(h0 && await vis(p, '#wkf .wy-a') && await vis(p, '#wkf .expl'), 'weak points: hidden, then shown'); }
    if (why) break; await p.click('#wkn'); await p.waitForTimeout(150);
  }
  ok(seen && why, `weak points: hint (${seen}) and why (${why})`); ok(!p.errs.length, 'weak points: no error ' + p.errs.join());
  await b.close();
  console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
})();
