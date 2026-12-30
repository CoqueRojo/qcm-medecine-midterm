// The options change places every time a question comes (SAM, 30 Dec 2026), with no setting.
// Run: python3 -m http.server 8765 from the repo root, then: node shuffle.js  (needs playwright)
const { chromium } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html';
const STUB = `let cb,cur={uid:'T',name:'Tester',email:'t@example.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await p.goto(URL + '#/'); await p.waitForTimeout(700); await p.evaluate(() => EFM2._t.needAll()); await p.waitForTimeout(300);
  const sess = () => p.evaluate(() => JSON.parse(localStorage.getItem('efm2-sess')));
  const text = () => p.$$eval('.opt .ot', l => l.map(x => x.textContent));
  const start = (mod, ids, mode, more) => p.evaluate(([m, i, d, o]) => EFM2._t.startSession(m, i, d, (d === 'exam' ? 'Exam · ' : 'Practice · ') + 'Test', d === 'exam' ? 60 : 0, '#/', d === 'exam', null, o), [mod, ids, mode, more || null]).then(() => p.waitForTimeout(350));

  // every question of the site, drawn 6 times in a row
  const r = await p.evaluate(() => {
    const T = EFM2._t, out = { n: 0, same: [], place: [], broken: [], end: [], first: [0, 0, 0, 0], num: 0 };
    for (const q of T.all()) {
      out.n++; let old = null; const spots = s => q.a.map(o => s.indexOf(o)).sort().join('');
      const end = q.o.findIndex(o => /^\W*(all|none|both) of the (above|following)\W*$/i.test(o)), num = q.o.every(o => /\d/.test(o)); if (num) out.num++;
      for (let k = 0; k < 6; k++) {
        const s = T.permOf(q);
        if (s.slice().sort().join() !== q.o.map((_, i) => i).join()) out.broken.push(q.id);
        if (old && s.join() === old.join()) out.same.push(q.id);
        if (old && spots(s) === spots(old) && !(end >= 0 && q.a.includes(end)) && q.a.length < q.o.length) out.place.push(q.id);
        if (end >= 0 && s[s.length - 1] !== end) out.end.push(q.id);
        if (q.o.length === 4 && q.a.length === 1 && end < 0) out.first[s.indexOf(q.a[0])]++;
        old = s;
      }
    }
    return out;
  });
  ok(r.n > 6000 && !r.broken.length, `${r.n} questions, 6 draws each: every option there once`);
  ok(!r.same.length, 'never the same order twice in a row ' + r.same.slice(0, 5));
  ok(!r.place.length, 'the right answers never in the same places twice in a row ' + r.place.slice(0, 5));
  ok(!r.end.length && r.num > 100, `"all of the above" stays last; ${r.num} questions with numbers move too`);
  const t = r.first.reduce((a, x) => a + x, 0); ok(r.first.every(x => Math.abs(x / t - .25) < .02), 'the right answer is as often A, B, C or D ' + r.first);

  // practice: started twice, opened again, answered
  await start('anat3', ['a3188', 'a3063'], 'practice'); const a = await text();
  await start('anat3', ['a3188', 'a3063'], 'practice'); const c = await text();
  ok(a.length === 4 && a.join() !== c.join(), 'the same question started again: another order');
  await p.click('.opt >> nth=1'); await p.click('.opt >> nth=1'); ok((await text()).join() === c.join(), 'ticking does not move the options');
  await p.evaluate(() => { location.hash = '#/'; }); await p.waitForTimeout(350); await p.evaluate(() => { location.hash = '#/q'; }); await p.waitForTimeout(350);
  const d = await text(); ok(d.join() !== c.join(), 'left and opened again without an answer: another order');
  await p.reload(); await p.waitForSelector('.opt'); await p.waitForTimeout(500); const e = await text(); ok(e.join() !== d.join(), 'page reloaded: another order');
  let s = await sess(), q = await p.evaluate(() => { const x = EFM2._t.q('a3188'); return { a: x.a, o: x.o }; });
  for (const o of q.a) await p.click(`.opt[data-o="${s.perm.a3188.indexOf(o)}"]`);
  await p.keyboard.press('Enter'); await p.waitForSelector('.verdict');
  ok((await text()).join() === e.join() && /1 point/.test(await p.textContent('.verdict')), 'answered: same order, full mark');
  const L = 'ABCD', letters = q.a.map(o => L[s.perm.a3188.indexOf(o)]).sort().join(' ');
  ok((await p.textContent('.verdict')).includes('Answer ' + letters), 'the correction gives the letters on the screen: ' + letters);
  await p.reload(); await p.waitForSelector('.verdict'); ok((await text()).join() === e.join(), 'the correction read again after a reload does not move');

  // exam: nothing moves while it runs, nor in its correction
  await start('anat3', ['a3188', 'a3063'], 'exam'); await p.click('#evgo'); await p.waitForTimeout(400); const x1 = await text();
  await p.reload(); await p.waitForSelector('.opt'); await p.waitForTimeout(500); ok(x1.length === 8 && (await text()).join() === x1.join(), 'a running exam keeps its order after a reload');

  // duel: the same order for all in one duel, another one in the next
  const du = await p.evaluate(() => { const T = EFM2._t, l = T.all().slice(0, 300); return [l.every(q => T.permOf(q, 'aaaa').join() === T.permOf(q, 'aaaa').join()), l.filter(q => T.permOf(q, 'aaaa').join() !== T.permOf(q, 'bbbb').join()).length]; });
  ok(du[0] && du[1] > 260, 'duel: same order for both, new order in the next duel ' + du[1] + '/300');
  ok(!errs.length, 'no error ' + errs.slice(0, 3)); await b.close(); console.log(bad ? bad + ' FAILED' : 'all good'); process.exit(bad ? 1 : 0);
})();
