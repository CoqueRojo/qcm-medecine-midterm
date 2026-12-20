// Exam button and exam result (lot 3, Dec 2026): the button says how many questions there really are, with a time to match;
// a question left blank is marked "—", is not a mistake to redo, and the result line is a plain sentence.
// Run: python3 -m http.server 8765 from the repo root, then: node result.js [outdir]  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2] || '/tmp';
const STUB = `let cb,cur={uid:'T',name:'Tester',email:'t@example.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  for (const [dev, tag] of [['iPhone 13', 'phone'], ['iPad (gen 7)', 'ipad'], [null, 'pc']]) {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? { ...devices[dev] } : { viewport: { width: 1280, height: 900 } }) });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    // a chapter with fewer than 40 questions: the default exam is 40 in 60 min
    await p.goto(URL + '#/s3/sem1/res/exam/R1a'); await p.waitForTimeout(900);
    const lbl = (await p.textContent('[data-go="exam"]')).replace(/\s+/g, ' ').trim();
    const n = +(lbl.match(/Exam, (\d+) question/) || [])[1], min = +(lbl.match(/in (\d+) min/) || [])[1];
    ok(n > 0 && n < 40 && /all there are/.test(lbl), `${tag} button gives the real number: "${lbl}"`);
    ok(min === Math.max(5, Math.ceil(60 * n / 40 / 5) * 5), `${tag} time keeps the pace of 40 in 60 min: ${min} min for ${n}`);
    if (tag === 'phone') await p.screenshot({ path: `${OUT}/result-${tag}-button.png` });
    // free order (the old exam screen); the Evalbox-style exam has its own test, evalbox.js
    await p.click('details#fbox summary'); await p.click('label:has([data-ev="0"])'); await p.waitForTimeout(250);
    await p.click('[data-go="exam"]'); await p.waitForTimeout(400);
    const S0 = await p.evaluate(() => JSON.parse(localStorage.getItem('efm2-sess')));
    ok(S0.ids.length === n && S0.dur === min * 60000, `${tag} the exam started has ${S0.ids.length} questions and ${S0.dur / 60000} min`);
    // q1 right, q2 wrong, the rest left blank
    for (let k = 0; k < 2; k++) {
      const S = await p.evaluate(() => JSON.parse(localStorage.getItem('efm2-sess')));
      const id = S.ids[S.i], perm = S.perm[id], a = await p.evaluate(x => EFM2._t.q(x).a, id);
      const tick = k === 0 ? a : [[0, 1, 2, 3].find(o => !a.includes(o))];
      for (const o of tick) { await p.click(`.opt[data-o="${perm.indexOf(o)}"]`); await p.waitForTimeout(60); }
      const role = await p.getAttribute(`.opt[data-o="${perm.indexOf(tick[0])}"]`, 'aria-checked');
      ok(role === 'true', `${tag} a ticked option says aria-checked=true`);
      await p.click('[data-next]'); await p.waitForTimeout(120);
    }
    await p.click('[data-submit]'); await p.waitForTimeout(120); await p.click('[data-submit]'); await p.waitForTimeout(500);
    const r = await p.evaluate(() => ({
      marks: [...document.querySelectorAll('.endlist li .mk')].map(x => x.textContent),
      blank: document.querySelectorAll('.endlist li.blank').length,
      redo: (document.querySelector('#redo b') || {}).textContent || '',
      line: (document.querySelector('.em-d') || {}).textContent || ''
    }));
    ok(r.marks[0] === '✓' && r.marks[1] === '✗' && r.marks.slice(2).every(x => x === '—') && r.blank === n - 2, `${tag} marks ✓ ✗ then — for the ${n - 2} blank ones`);
    ok(r.redo === 'Redo the 1 mistake', `${tag} redo counts only the wrong one: "${r.redo}"`);
    ok(r.line === `1 fully right (1 point) · 1 wrong (0) · ${n - 2} left blank (0)` && !/ at 0/.test(r.line), `${tag} result line: "${r.line}"`);
    await p.screenshot({ path: `${OUT}/result-${tag}.png` });
    await p.click('#redo'); await p.waitForTimeout(400);
    const S2 = await p.evaluate(() => JSON.parse(localStorage.getItem('efm2-sess')));
    ok(S2.ids.length === 1 && S2.ids[0] === S0.ids[1] && S2.mode === 'practice', `${tag} redo starts the one mistake only`);
    ok(!errs.length, `${tag} no page error ${errs.join(' | ')}`);
    await ctx.close();
  }
  await b.close();
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
