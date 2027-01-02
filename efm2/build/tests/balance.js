// Exams with the same number of questions per chapter, and the option that mixes prof and AI questions (SAM, 20 Dec 2026).
// Run: python3 -m http.server 8765 from the repo root, then: node balance.js [outdir]  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2] || '/tmp';
const STUB = `let cb,cur={uid:'T',name:'Tester',email:'t@example.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const per = (T, ids) => { const c = {}; for (const id of ids) { const q = T.q(id); c[q.ch] = (c[q.ch] || 0) + 1; } return c; };
(async () => {
  const b = await chromium.launch();
  for (const [dev, tag, theme] of [['iPhone 13', 'phone', 'dark'], [null, 'pc', 'light']]) {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? { ...devices[dev] } : { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 }) });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await p.addInitScript(t => localStorage.setItem('efm2-theme', t), theme);
    await p.goto(URL + '#/'); await p.waitForTimeout(600);
    if (tag === 'phone') {
      // the draw itself: 40 out of 10 chapters with plenty = 4 each; a small chapter gives its share to the others
      const u = await p.evaluate(async () => {
        const T = EFM2._t; await T.need('sem1'); await T.need('bioc');
        const ai = []; for (let c = 1; c <= 14; c++) for (let k = 1; k <= 40; k++) { const id = 'aibiocC' + c + '-' + String(k).padStart(2, '0'); if (T.q(id)) ai.push(id); }
        const byCh = {}; for (const id of ai) (byCh[T.q(id).ch] = byCh[T.q(id).ch] || []).push(id);
        const big = Object.keys(byCh).filter(c => byCh[c].length >= 6).slice(0, 10);
        const ten = big.flatMap(c => byCh[c]);
        const small = big.slice(0, 9).flatMap(c => byCh[c]).concat(byCh[big[9]].slice(0, 2));
        const td = []; for (let k = 1; k <= 200; k++) { const q = T.q('tdbioc' + k) ; if (q) td.push(q.id); }
        return { ten: T.balanced(ten, 40), small: T.balanced(small, 40), few: T.balanced(big.slice(0, 3).flatMap(c => byCh[c].slice(0, 2)), 40), nbig: big.length };
      });
      const c1 = await p.evaluate(ids => { const c = {}; for (const id of ids) { const q = EFM2._t.q(id); c[q.ch] = (c[q.ch] || 0) + 1; } return c; }, u.ten);
      ok(u.nbig === 10 && u.ten.length === 40 && Object.values(c1).every(n => n === 4), '40 questions on 10 chapters = 4 each ' + JSON.stringify(c1));
      ok(new Set(u.ten).size === 40, 'no question twice');
      const c2 = await p.evaluate(ids => { const c = {}; for (const id of ids) { const q = EFM2._t.q(id); c[q.ch] = (c[q.ch] || 0) + 1; } return c; }, u.small);
      const v2 = Object.values(c2).sort((a, b) => a - b);
      ok(u.small.length === 40 && v2[0] === 2 && v2.slice(1).every(n => n === 4 || n === 5), 'a chapter with 2 questions gives its share: ' + JSON.stringify(c2));
      ok(u.few.length === 6, 'fewer questions than asked: all of them (' + u.few.length + ')');
    }
    // the prof page: exam of 20 with the same number per chapter
    await p.goto(URL + '#/m/sem1'); await p.waitForTimeout(900);
    await p.evaluate(() => { const d = document.getElementById('fbox'); d.open = true; });
    ok(!!(await p.$('[data-bal]')) && await p.isChecked('[data-bal]'), tag + ' "Same number per chapter" is on by default');
    ok(!!(await p.$('[data-mix]')), tag + ' "Add the AI questions" option on the prof page');
    // one by one (the old exam screen with its question map); the Evalbox-style exam is tested in evalbox.js
    await p.click('label:has([data-ev="0"])'); await p.waitForTimeout(300); await p.evaluate(() => { document.getElementById('fbox').open = true; });
    await p.selectOption('#exn', '20');
    await p.screenshot({ path: `${OUT}/${tag}-options.png`, fullPage: true });
    await p.click('[data-go=exam]'); await p.waitForTimeout(500);
    let S = await p.evaluate(() => JSON.parse(localStorage.getItem('efm2-sess')));
    let cnt = await p.evaluate(ids => { const c = {}; for (const id of ids) { const q = EFM2._t.q(id); c[q.ch] = (c[q.ch] || 0) + 1; } return c; }, S.ids);
    const vals = Object.values(cnt);
    ok(S.ids.length === 20 && Math.max(...vals) - Math.min(...vals) <= 1, tag + ' prof exam of 20: ' + Object.keys(cnt).length + ' chapters, ' + JSON.stringify(cnt));
    ok(/Prof question|Mock exam/i.test(await p.textContent('.who')), tag + ' a prof question says so at its top');
    // mix on: prof + AI, each labelled
    await p.goto(URL + '#/m/sem1'); await p.waitForTimeout(700);
    await p.evaluate(() => { document.getElementById('fbox').open = true; });
    await p.check('[data-mix]'); await p.waitForTimeout(400);
    ok(/\+ AI questions/.test(await p.textContent('.lsum')), tag + ' summary line says "+ AI questions"');
    await p.selectOption('#exn', '40');
    await p.click('[data-go=exam]'); await p.waitForTimeout(500);
    S = await p.evaluate(() => JSON.parse(localStorage.getItem('efm2-sess')));
    const cats = await p.evaluate(ids => ids.map(id => EFM2._t.q(id).cat === 'gen' ? 'ai' : 'prof'), S.ids);
    const nai = cats.filter(x => x === 'ai').length;
    ok(S.ids.length === 40 && nai >= 10 && nai <= 30, tag + ' mixed exam of 40: ' + nai + ' AI, ' + (40 - nai) + ' prof');
    ok(/Prof \+ AI/.test(S.title), tag + ' session title ' + S.title);
    const k = cats.indexOf('ai');
    await p.evaluate(k => { const s = JSON.parse(localStorage.getItem('efm2-sess')); s.i = k; localStorage.setItem('efm2-sess', JSON.stringify(s)); }, k);
    await p.goto(URL + '#/q'); await p.reload(); await p.waitForTimeout(800);
    ok(/AI question/i.test(await p.textContent('.who')), tag + ' an AI question says so at its top');
    await p.screenshot({ path: `${OUT}/${tag}-ai-question.png` });
    const kp = cats.indexOf('prof');
    await p.click('[data-grid]'); await p.click(`.grid button[data-go="${kp}"]`); await p.waitForTimeout(300);
    ok(/Prof question|Mock exam/i.test(await p.textContent('.who')), tag + ' a prof question in the mixed exam says so');
    await p.screenshot({ path: `${OUT}/${tag}-prof-question.png` });
    // submit: the result list marks each question Prof or AI
    p.click('[data-submit]'); await p.waitForTimeout(100); await p.click('[data-submit]'); await p.waitForTimeout(600);
    const marks = await p.$$eval('.endlist .who.s', x => x.map(e => e.textContent));
    ok(marks.length === 40 && marks.includes('AI') && marks.includes('Prof'), tag + ' result list marks Prof / AI (' + marks.length + ')');
    await p.screenshot({ path: `${OUT}/${tag}-result.png`, fullPage: true });
    // the AI page: "Add the prof exam questions"
    await p.goto(URL + '#/s3/sem1/car/practice'); await p.waitForTimeout(800);
    await p.evaluate(() => { document.getElementById('fbox').open = true; });
    const lab = await p.$eval('[data-mix]', e => e.parentNode.textContent).catch(() => '');
    ok(/Add the prof exam questions/.test(lab), tag + ' AI page offers the prof questions: ' + lab.trim());
    const before = +(await p.textContent('[data-go=practice]')).match(/\d+/)[0];
    await p.check('[data-mix]'); await p.waitForTimeout(400);
    const after = +(await p.textContent('[data-go=practice]')).match(/\d+/)[0];
    ok(after > before, tag + ' AI page + prof: ' + before + ' → ' + after + ' questions');
    await p.click('[data-go=practice]'); await p.waitForTimeout(500);
    S = await p.evaluate(() => JSON.parse(localStorage.getItem('efm2-sess')));
    const ord = await p.evaluate(ids => ids.map(id => EFM2._t.q(id).ch), S.ids);
    const blocks = ord.filter((c, i) => !i || c !== ord[i - 1]);
    ok(blocks.length === new Set(ord).size, tag + ' course order: prof and AI questions of a chapter come together (' + blocks.join(' ') + ')');
    ok(errs.length === 0, tag + ' no page error ' + errs.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(bad ? bad + ' FAILED' : 'ALL OK'); process.exit(bad ? 1 : 0);
})();
