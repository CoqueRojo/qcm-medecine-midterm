// How many questions, chosen before Start, with the answer after each question (SAM, 27 Dec 2026: "ça me met le maximum de questions").
// Run: python3 -m http.server 8765 from the repo root, then: node howmany.js [outdir]  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2] || '/tmp';
const STUB = `let cb,cur={uid:'T',name:'Tester',email:'t@example.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
(async () => {
  const b = await chromium.launch();
  for (const [dev, tag, theme] of [['iPhone 13', 'phone', 'dark'], [null, 'pc', 'light']]) {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? { ...devices[dev] } : { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 }) });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await p.addInitScript(t => localStorage.setItem('efm2-theme', t), theme);
    const open = async h => { await p.goto(URL + '#/'); await p.goto(URL + h); await p.waitForSelector('[data-go=practice]'); await p.waitForTimeout(400); };
    const sess = () => p.evaluate(() => { const s = JSON.parse(localStorage.getItem('efm2-sess')); return { mode: s.mode, ids: s.ids, q: s.ids.map(i => { const q = EFM2._t.q(i); return { ch: q.ch, cat: q.cat, k: q.tdc || q.case || i }; }) }; });
    const start = async () => { await p.click('[data-go=practice]'); await p.waitForTimeout(500); return sess(); };

    await open('#/s3/bioc/bc/practice');
    const full = +(await p.textContent('[data-go=practice]')).match(/(\d+) question/)[1];
    ok(full > 100 && await p.isVisible('.la-n [data-pn="10"]') && await p.getAttribute('.la-n [data-pn="0"]', 'aria-pressed') === 'true', `${tag} AI page: the choice is in sight, "All" (${full}) until something is chosen`);
    await p.click('.la-n [data-pn="10"]'); await p.waitForTimeout(200);
    ok(/Start · 10 questions/.test(await p.textContent('[data-go=practice]')), tag + ' the button says 10 questions');
    ok(await p.evaluate(() => document.activeElement && document.activeElement.dataset.pn === '10'), tag + ' the keyboard stays on the choice');
    await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: `${OUT}/howmany-${tag}.png` });
    const s = await start(), per = {}; s.q.forEach(q => per[q.ch] = (per[q.ch] || 0) + 1);
    ok(s.mode === 'practice' && s.ids.length === 10 && new Set(s.ids).size === 10 && s.q.every(q => q.cat === 'gen'), tag + ' 10 different AI questions');
    ok(Object.values(per).every(n => n === 1), tag + ' spread over the chapters ' + JSON.stringify(per));
    ok(!(await p.$('.verdict')), tag + ' no answer before answering');
    await p.click('[data-cho] >> nth=0').catch(() => {}); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    ok(!!(await p.$('.verdict')), tag + ' the answer shows right after the question');

    await open('#/s3/bioc/bc/practice');
    ok(/Start · 10 questions/.test(await p.textContent('[data-go=practice]')), tag + ' the choice is remembered');
    // (written before the page loads: the site saves its own copy when it closes)
    // the 10 seen and right do not come back while there are new ones; a missed one can
    await p.addInitScript(ids => { if (sessionStorage.seeded) return; sessionStorage.seeded = 1; const S = JSON.parse(localStorage.getItem('efm2-v1')); for (const i of ids) S.q[i] = { a: 1, c: 1, l: 1, t: Date.now(), p: 1 }; localStorage.setItem('efm2-v1', JSON.stringify(S)); }, s.ids);
    await p.reload(); await p.waitForSelector('[data-go=practice]'); await p.waitForTimeout(400);
    const s2 = await start();
    ok(s2.ids.length === 10 && !s2.ids.some(i => s.ids.includes(i)), tag + ' next time: 10 other questions');

    // one small chapter, a case page, a tutorial page, the prof page
    await open('#/s3/bioc/bc/practice/C1');
    const c1 = +(await p.textContent('[data-go=practice]')).match(/(\d+) question/)[1];
    ok(c1 === 10 && (await start()).q.every(q => q.ch === 'C1'), tag + ' one chapter: 10 questions of this chapter');
    for (const h of ['#/s3/bioc/bc/cases', '#/s3/bioc/bc/td', '#/s3/bioc/bc/exam', '#/m/sem1']) {
      await open(h); await p.click('.la-n [data-pn="10"]'); await p.waitForTimeout(200);
      const say = +(await p.textContent('[data-go=practice]')).match(/(\d+) question/)[1], t = await start();
      const seen = new Set(); let split = 0, last = null; for (const q of t.q) { if (q.k !== last && seen.has(q.k)) split++; seen.add(q.k); last = q.k; }
      ok(t.ids.length <= 10 && t.ids.length >= 7 && say === 10 && !split, `${tag} ${h}: ${t.ids.length} questions, patients not cut in two`);
    }
    // back to all
    await open('#/s3/bioc/bc/practice'); await p.click('[data-all]'); await p.click('.la-n [data-pn="0"]'); await p.waitForTimeout(200);
    ok(+(await p.textContent('[data-go=practice]')).match(/(\d+) question/)[1] >= full, tag + ' "All" gives them all again');
    ok(!errs.length, tag + ' no error ' + errs.join(' | '));
    await ctx.close();
  }
  await b.close(); console.log(bad ? bad + ' FAILED' : 'all good'); process.exit(bad ? 1 : 0);
})();
