// Chapters to work on first (SAM, 25 Dec 2026, from the class delegate, not confirmed by the professor): in Endocrine, thyroid,
// parathyroid, adrenal and diabetes are lit up and weigh more in the final exams; the other lectures can still come.
// Run: python3 -m http.server 8765 from the repo root, then: node focus.js [shots dir]  (needs playwright)
const { chromium, devices } = require('playwright');
const { bank } = require('../finals_build.js'), F = require('../../finals.js');
const fs = require('fs'), path = require('path'), vm = require('vm');
const URL = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2] || '/tmp', FOC = ['E2', 'E3', 'E4a', 'E4b', 'E6a', 'E6b'];
const STUB = `window.EFM2Account={init(c,f){setTimeout(()=>f({uid:'T',name:'Tester',email:'t@example.com'}),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const same = (a, l) => JSON.stringify(a) === JSON.stringify(l);

/* ---------- the papers ---------- */
const qs = bank().sem1.q, by = Object.fromEntries(qs.map(q => [q.id, q])), w = { window: { EFM2_FINALS: { SETS: {} } } };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../final-sets.js'), 'utf8'), w);
const papers = w.window.EFM2_FINALS.SETS.sem1.map(s => s.ids); for (let k = 0; k < 40; k++) papers.push(F.draw('sem1', qs).ids);
const end = papers.map(p => p.map(id => by[id]).filter(q => q.sub === 'end')), has = (l, ...c) => l.some(q => c.includes(q.ch));
ok(end.every(l => l.length === 12 && l.filter(q => FOC.includes(q.ch)).length === 9), 'every paper: 12 endocrine questions, 9 on the four lectures');
ok(end.every(l => has(l, 'E1a', 'E1b') && has(l, 'E5') && has(l, 'E7') && FOC.every(c => has(l, c))), 'every paper: no lecture left out');
ok(end.slice(4).some(l => has(l, 'E1a')) && end.slice(4).some(l => has(l, 'E1b')), 'both halves of the pituitary come');
const part = F.draw('sem1', qs, { part: 'end' }).ids.map(id => by[id]); ok(part.length === 50 && F.CFG.sem1.find(p => p.id === 'end') && ['E1a', 'E1b', 'E5', 'E7'].every(c => has(part, c)), 'endocrine only: 50 questions, every chapter');

/* ---------- the site ---------- */
(async () => {
  const b = await chromium.launch(), T = Date.parse('2026-12-26T10:00:00+01:00');
  const run = async (dev, tag) => {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? devices[dev] : { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 }) });
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await p.route('**fonts.g**', r => r.abort()); await p.route('**youtube**', r => r.abort());
    await p.addInitScript(t => { const R = Date.now(), now = Date.now.bind(Date); Date.now = () => t + (now() - R); }, T);
    const go = async (h, ms) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(ms || 600); };
    const txt = s => p.$$eval(s, l => l.map(x => x.textContent.trim())), shot = n => p.screenshot({ path: `${OUT}/focus-${tag}-${n}.png`, fullPage: true });
    const wide = () => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const on = () => p.$$eval('.chs li[data-ch].on', l => l.map(x => x.dataset.ch));
    const sorted = l => l.slice().sort();
    await p.goto(URL + '#/s3/sem1/end'); await p.waitForTimeout(1500);
    ok(same(sorted(await txt('#chg li.fin .chc')), FOC) && (await txt('#chg .chc')).length === 10, `${tag} part page: a star on the 6 chapters, the 10 are there`);
    ok(/delegate.*not confirmed/i.test((await txt('.mp-f small')).join()) && await wide() <= 0, `${tag} part page: says where it comes from, fits the screen`); await shot('part');
    await p.click('.mp-f'); await p.waitForTimeout(900);
    ok(same(sorted(await on()), FOC) && /#\/s3\/sem1\/end\/exam$/.test(p.url()), `${tag} "Train on them": the prof questions of the 6 chapters (${await on()})`);
    await p.click('[data-all]'); await p.waitForTimeout(300); ok((await on()).length === 10, `${tag} "All" puts the others back`);
    await p.click('[data-foc]'); await p.waitForTimeout(300); ok(same(sorted(await on()), FOC), `${tag} "Only the priority ones"`); await shot('exam');
    await go('#/s3/sem1/end/practice', 1500); ok((await on()).length === 10 && (await txt('.chs .finb')).length === 6 && await p.$('[data-foc]'), `${tag} AI questions: every chapter ticked at first, 6 labels`);
    await go('#/s3/sem1/dig'); ok(!(await p.$('.mp-f')) && !(await p.$('#chg li.fin')), `${tag} nothing on the Digestive page`);
    await go('#/s3/sem1/end/summary'); ok((await txt('.sumlist .finb')).filter(x => x === 'Priority').length === 6, `${tag} course list: 6 labels`);
    await go('#/s3/sem1/end/summary/E3', 1500); ok(/Priority.*class delegate.*Not confirmed/.test((await txt('.shead .finl')).join()), `${tag} course of E3 says it`);
    await go('#/s3/sem1/end/summary/E5', 1500); ok(!(await p.$('.shead .finl')), `${tag} course of E5 does not`);
    await go('#/final/sem1', 900); await p.evaluate(() => { document.querySelector('.fxhow').open = true; });
    const t = (await txt('#app')).join(' '); ok(/9 of 12 on the priority ones/.test(t) && /9 questions out of 12 are on thyroid, parathyroid, adrenal and diabetes/.test(t) && /has not confirmed it, and the others can still come/.test(t) && /on one of the two/.test(t) && (await txt('.fxhow .finb')).length === 6, `${tag} final exams: the share is written`);
    ok(await wide() <= 0, `${tag} final page fits the screen`); await shot('final');
    await go('#/final/bioc', 700); ok(!/delegate/.test((await txt('#app')).join(' ')), `${tag} nothing in the other modules`);
    await go('#/eve/sem1', 900); ok(/Read first: thyroid/.test((await txt('.evnote')).join(' ')) && (await txt('.ev-ch .finb')).length === 6 && await wide() <= 0, `${tag} morning sheet: 6 labels`);
    ok(!errs.length, `${tag} no script error ${errs.slice(0, 3)}`);
    await ctx.close();
  };
  await Promise.all([run(null, 'pc'), run('iPhone 13', 'phone')]);
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
