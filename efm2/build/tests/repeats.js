// The questions that come back in other words (SAM, 28 Dec 2026: the Biochem MCQs repeat questions of the other papers): repeats.js,
// written from build/repeats/<module>.txt. Never two of one group in a paper, the groups count in likely(), and the correction lists the others.
// Run: python3 -m http.server 8765 from the repo root, then: node repeats.js [outdir]  (needs playwright)
const { chromium, devices } = require('playwright');
const { bank } = require('../finals_build.js'), F = require('../../finals.js'), REP = require('../../repeats.js');
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '../..'), URL = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2] || '/tmp';
const STUB = `let cb,cur={uid:'T',name:'Tester',email:'t@example.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const was = fs.readFileSync(path.join(ROOT, 'repeats.js'), 'utf8'); let built = true;
try { execFileSync('node', [path.join(ROOT, 'build/repeats/build.js')], { stdio: 'pipe' }); } catch (e) { built = false; console.log(String(e.stderr)); }
ok(built && fs.readFileSync(path.join(ROOT, 'repeats.js'), 'utf8') === was, 'the source is valid and repeats.js is up to date');
const M = bank(), S = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'final-sets.js'), 'utf8'), { window: { EFM2_FINALS: { SETS: S } } });
for (const mid in REP) {
  const by = Object.fromEntries(M[mid].q.map(q => [q.id, q])), two = ids => { const l = ids.map(id => F.again(by[id])).filter(Boolean); return l.filter((f, i) => l.indexOf(f) !== i).map(f => f[0]); };
  const bad = S[mid].flatMap((s, i) => two(s.ids).map(t => `exam ${i + 1}: ${t}`));
  ok(!bad.length, `${mid}: the 4 exams never ask the same question twice ${bad.join(', ')}`);
  const drawn = []; for (let i = 0; i < 40; i++) { const d = F.draw(mid, M[mid].q); drawn.push(...two(d.ids)); if (d.ids.length !== F.N) drawn.push(d.ids.length + ' questions'); }
  ok(!drawn.length, `${mid}: 40 new exams of ${F.N} questions, never the same one twice ${[...new Set(drawn)].join(', ')}`);
  const top = REP[mid].filter(f => f[1] > 2), in1 = top.filter(f => S[mid][0].ids.some(id => F.again(by[id]) === f)).length;
  console.log(`     ${mid} exam 1 has ${in1} of the ${top.length} questions that come back in 3 papers or more`);
}
const q = M.bioc.q.find(x => x.id === 'bc16');
ok(!M.bioc.q.some(x => x.id === 'bp06') && q.n === 3 && q.src.includes('Biochem MCQs set · Q6'), 'the steps of thyroid hormone synthesis: one question with its three papers');
(async () => {
  const b = await chromium.launch();
  for (const [dev, tag] of [['iPhone 13', 'phone'], [null, 'pc']]) {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? { ...devices[dev] } : { viewport: { width: 1280, height: 900 } }) });
    await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL + '#/s3/bioc/bc/practice/C1'); await p.waitForTimeout(1200);
    await p.click('[data-go="practice"]'); await p.waitForTimeout(500);
    const show = async id => { await p.evaluate(id => { const s = JSON.parse(localStorage.getItem('efm2-sess')); Object.assign(s, { ids: [id], i: 0, perm: {}, sel: {}, chk: {} }); localStorage.setItem('efm2-sess', JSON.stringify(s)); }, id); await p.reload(); await p.waitForSelector('.opt'); };
    await show('bp03');
    ok((await p.textContent('.rpt.r3 b')) === '×8' && await p.$('.qcard.hotq') && !await p.$('.agn'), `${tag} before the answer: ×8 in gold, not the other versions`);
    await p.click('.opt >> nth=0'); await p.click('[data-check]'); await p.waitForSelector('.agn');
    ok(!await p.isVisible('.agn li'), `${tag} the list is closed at first`);
    await p.click('.agn summary'); const l = await p.$$eval('.agn li', l => l.map(x => x.innerText));
    ok(l.length === 7 && l.every(x => /✓/.test(x)) && /Exam Jun 2023/.test(l[0]), `${tag} the 7 other versions with their right options`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${tag} nothing runs off the screen`);
    await p.locator('.agn').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${OUT}/repeats-${tag}.png`, fullPage: true });
    await show('bc09'); await p.click('.opt >> nth=0'); await p.click('[data-check]'); ok(await p.$$eval('.agn li', l => l.length) === 7, `${tag} the same list from another version`);
    await show('bc03'); await p.click('.opt >> nth=0'); await p.click('[data-check]'); ok(!await p.$('.agn'), `${tag} no list for a question asked once`);
    ok(!await p.$('.rpt,.hotq'), `${tag} no ×N on it`);
    await p.goto(URL + '#/s3/bioc/bc/exam'); await p.waitForSelector('[data-hot]'); await p.screenshot({ path: `${OUT}/repeats-start-${tag}.png` }); await p.click('[data-hot]'); await p.waitForSelector('.opt');
    const ns = await p.evaluate(() => JSON.parse(localStorage.getItem('efm2-sess')).ids), top = ns.slice(0, 20).map(id => F.again(M.bioc.q.find(q => q.id === id)));
    ok(ns.length > 100 && top.every((f, i) => f && f[1] > 5 && top.indexOf(f) === i) && await p.$('.rpt.r3'), `${tag} the button: the most asked first, each one once (${ns.length})`);
    ok(!errs.length, `${tag} no page error ${errs.join(' | ')}`);
    await ctx.close();
  }
  await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL OK'); process.exit(fails ? 1 : 0);
})();
