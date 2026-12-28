// Chapters that are not on the final (SAM, 25 Dec 2026: Biochemistry C6 lipids, C9 electrophoresis, C12 iron, C14 acid-base):
// labelled, still readable, out of the exams, the plan, the calendar, the cards due, the sheets and the mixed rounds.
// Run: python3 -m http.server 8765 from the repo root, then: node notfinal.js [shots dir]  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2] || '/tmp', OFF = ['C6', 'C9', 'C12', 'C14'];
const STUB = `window.EFM2Account={init(c,f){setTimeout(()=>f({uid:'T',name:'Tester',email:'t@example.com'}),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), T = Date.parse('2026-12-25T10:00:00+01:00');
  for (const [dev, tag] of [[null, 'pc'], ['iPhone 13', 'phone']]) {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? devices[dev] : { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 }) });
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await p.route('**fonts.g**', r => r.abort()); await p.route('**youtube**', r => r.abort());
    await p.addInitScript(t => { const R = Date.now(), now = Date.now.bind(Date); Date.now = () => t + (now() - R); if (window !== top || !/^http/.test(location.href)) return;   // the video frame has no storage
      if (!localStorage.getItem('efm2-v1')) localStorage.setItem('efm2-v1', JSON.stringify({ q: {}, ex: [], pref: {}, sum: { 'bioc-bc-C9': { u: 1, fc: { 0: 1 }, fd: { 0: 1 }, t: 1 }, 'bioc-bc-C1': { u: 1, fc: { 0: 1 }, fd: { 0: 1 }, t: 1 } } })); }, T);
    const go = async (h, ms) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(ms || 600); };
    const txt = s => p.$$eval(s, l => l.map(x => x.textContent.trim())), shot = n => p.screenshot({ path: `${OUT}/notfinal-${tag}-${n}.png`, fullPage: true });
    const wide = () => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const same = (a, l) => JSON.stringify(a) === JSON.stringify(l);
    await p.goto(URL + '#/s3/bioc/bc'); await p.waitForTimeout(1200);
    ok(same(await txt('#chgno .chc'), OFF) && !(await txt('#chg .chc')).some(c => OFF.includes(c)), `${tag} part page: the 4 chapters apart, under "Not on the final"`);
    await p.click('#chgno [data-cho="C9"]'); ok(await p.$('#chgno .chd a[href*="summary/C9"]'), `${tag} part page: C9 still opens its course`);
    ok(await wide() <= 0, `${tag} part page fits the screen`); await shot('part');
    await go('#/s3/bioc/bc/summary'); ok((await txt('.sumlist .finb.no')).length === 4, `${tag} course list: 4 labels`);
    await go('#/s3/bioc/bc/summary/C9', 1200); ok(/will not be asked/.test((await txt('.shead .finl')).join()), `${tag} C9 course: says it is not on the final`); await shot('course');
    for (const [k, off] of [['exam', ['C6', 'C9', 'C12']], ['practice', OFF], ['td', ['C6', 'C9', 'C14']]]) {
      await go('#/s3/bioc/bc/' + k, 900);
      const on = await p.$$eval('.chs li[data-ch].on', l => l.map(x => x.dataset.ch)); ok(on.length > 3 && !on.some(c => OFF.includes(c)), `${tag} ${k}: not ticked at first (${on})`);
      ok((await txt('.chs .finb.no')).length === 4, `${tag} ${k}: labelled`);
      if (k === 'exam') await shot('exam');
      await p.click('[data-all]'); await p.waitForTimeout(200); ok((await p.$$eval('.chs li[data-ch].on', l => l.map(x => x.dataset.ch))).filter(c => off.includes(c)).length === off.length, `${tag} ${k}: "All" adds them`);
      await p.click('[data-fin]'); await p.waitForTimeout(200); ok(!(await p.$$eval('.chs li[data-ch].on', l => l.map(x => x.dataset.ch))).some(c => OFF.includes(c)), `${tag} ${k}: "Only the final ones" takes them out`);
    }
    ok(same(await p.$$eval('.tdl li', l => l.map((x, i) => x.querySelector('.finb.no') ? i + 1 : 0).filter(Boolean)), [4, 5]), `${tag} TD 4 and 5 labelled`); await shot('td');
    await go('#/s3/bioc/bc/exam/C6'); ok(/^Start · [1-9]/.test((await txt('[data-go=practice]'))[0]), `${tag} C6 alone can still be practised`);
    await go('#/final/bioc'); { const t = await p.evaluate(() => { document.querySelector('.fxhow').open = true; return [[...document.querySelectorAll('.fxhow td .code')].map(x => x.textContent), document.querySelector('.fxhow').textContent]; });
      ok(t[0].length === 11 && !t[0].some(c => OFF.includes(c)) && OFF.every(c => new RegExp('Never asked here.*' + c + ' ').test(t[1])), `${tag} final training: 11 chapters, the 4 told apart`); } await shot('final');
    await go('#/eve/bioc'); ok(!(await txt('.ev-ch .code')).some(c => OFF.includes(c)) && (await txt('.offl')).length === 1, `${tag} morning sheet without them`);
    await go('#/sheet/bioc'); ok(!(await txt('.sh-ch .code')).some(c => OFF.includes(c)) && (await txt('.offl')).length === 1, `${tag} formulas without them`);
    await go('#/radar/bioc'); ok(!(await txt('#r-bioc .code')).some(c => OFF.includes(c)), `${tag} most asked without them`);
    await go('#/cards', 1000); ok(/1 card from 1 chapter/.test((await txt('.phead p')).join(' ')), `${tag} cards due: C1 only`);
    await go('#/quick/bioc', 1200); { const n = await p.evaluate(() => [document.querySelector('.qf-g1 p').textContent, Object.entries(EFM2_QUICK_I.bioc.bc).filter(([c]) => !['C6', 'C9', 'C12', 'C14'].includes(c)).reduce((t, x) => t + x[1], 0), document.querySelectorAll('.qf-i .finb.no').length]);
      ok(n[0].includes('of ' + n[1] + ' ') && n[2] === 4, `${tag} quick fire: a mixed round leaves them out ${n}`); } await shot('quick');
    await go('#/quick/bioc/bc-C9', 800); ok(/of [1-9]\d* known/.test((await txt('.qf-g1 p'))[0]), `${tag} quick fire: C9 alone still works`);
    await go('#/mix/bioc', 1200); ok((await txt('.cf-i .finb.no')).length === 3, `${tag} look-alikes labelled`);
    const needs = await p.evaluate(() => EFM2._t.needs().filter(x => x.m === 'bioc').map(x => x.c)); ok(needs.length > 5 && !needs.some(c => OFF.includes(c)), `${tag} plan of the day without them`);
    await go('#/stats', 900); ok((await p.$$('.cell.nofin')).length === 4, `${tag} board: 4 grey squares`);
    ok(await wide() <= 0 && !errs.length, `${tag} no error ${errs}`);
    // a calendar made before: only their tasks go, the other tasks keep their day
    if (tag === 'pc') {
      const r = await p.evaluate(() => { const C = EFM2._t.calBuild({ st: { 'L|bioc|C1': 1, 'L|bioc|C6': 1 } }, false), s = JSON.parse(localStorage.getItem('efm2-v1')); delete C.nf; s.cal = C; localStorage.setItem('efm2-v1', JSON.stringify(s)); return C; });
      await p.goto('about:blank'); await p.goto(URL + '#/cal'); await p.waitForTimeout(1500);
      const C = await p.evaluate(() => EFM2._t.cal()), old = Object.fromEntries(r.it.map(o => [o.k, o.d])), mine = o => /\|bioc\|C(6|9|12|14)$/.test(o.k);
      ok(r.it.filter(o => mine(o) && o.d).length >= 12 && C.it.filter(mine).every(o => !o.d) && OFF.every(c => C.st['L|bioc|' + c] === 2), 'calendar: their tasks go');
      const mv = C.it.filter(o => !mine(o) && o.k[0] !== 'D' && o.d !== old[o.k]); ok(!mv.length, `calendar: every other task keeps its day ${mv.slice(0, 3).map(o => o.k)}`);
      await p.evaluate(() => { document.querySelector('#calwhere').open = true; }); await p.click('[data-cwm="2"]'); await p.click('[data-cw="L|bioc|C9"]'); await p.waitForTimeout(400);
      await p.reload(); await p.waitForTimeout(1200); ok(!(await p.evaluate(() => EFM2._t.cal().st['L|bioc|C9'])), 'calendar: put back by hand, it stays');
      // Anatomy 3, F3a back on the final (28 Dec): its lecture comes back once on a calendar that had it as not on the exam, without F3b
      const r3 = await p.evaluate(() => { const st = {}; for (const c of ['F1', 'F2', 'F3', 'O1', 'O2', 'O3']) st['L|anat3|' + c] = 2; const C = EFM2._t.calBuild({ st }, false), s = JSON.parse(localStorage.getItem('efm2-v1')); C.nf = 1; delete C.f3; s.cal = C; localStorage.setItem('efm2-v1', JSON.stringify(s)); return C; });
      await p.goto('about:blank'); await p.goto(URL + '#/cal'); await p.waitForTimeout(1500);
      const C3 = await p.evaluate(() => EFM2._t.cal()), f3 = C3.it.filter(o => /\|anat3\|F3$/.test(o.k)), day = Object.fromEntries(r3.it.map(o => [o.k, o.d]));
      ok(r3.it.filter(o => /\|anat3\|F3$/.test(o.k) && o.d).length === 0 && f3.some(o => o.d) && !C3.st['L|anat3|F3'] && C3.st['L|anat3|F1'] === 2, 'calendar: the external carotid comes back, F1 stays away');
      ok(C3.it.every(o => /\|anat3\|F3$/.test(o.k) || o.k[0] === 'D' || o.d === day[o.k]), 'calendar: nothing else moves');
      const t3 = await p.evaluate(() => EFM2._t.calTasks().find(t => t.k === 'L|anat3|F3').cs); ok(same(t3, ['F3a']), `calendar: F3 is only F3a ${t3}`);
      await p.evaluate(() => { document.querySelector('#calwhere').open = true; }); await p.click('[data-cwm="2"]'); await p.click('[data-cw="L|anat3|F3"]'); await p.waitForTimeout(400);
      await p.reload(); await p.waitForTimeout(1200); ok(await p.evaluate(() => EFM2._t.cal().st['L|anat3|F3'] === 2), 'calendar: put away by hand, it stays away');
    }
    await ctx.close();
  }
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
