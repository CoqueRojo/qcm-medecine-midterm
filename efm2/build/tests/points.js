// Points scoring (Dec 2026): 1 / 0.5 / 0 per question, marks out of the number of questions; questions with every option right are gone.
// Run: python3 -m http.server 8765 from the repo root, then: node points.js [outdir]  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2] || '/tmp';
const STUB = `let cb,cur={uid:'T',name:'Tester',email:'t@example.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  for (const [dev, tag, theme] of [['iPhone 13', 'phone', 'dark'], [null, 'pc', 'light']]) {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? { ...devices[dev] } : { viewport: { width: 1280, height: 900 } }) });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await p.addInitScript(t => localStorage.setItem('efm2-theme', t), theme);
    await p.goto(URL + '#/'); await p.waitForTimeout(700);
    if (tag === 'phone') {
      const u = await p.evaluate(() => {
        const T = EFM2._t, q3 = T.q('sr01') && T.q('sr01').a.length === 3 ? T.q('sr01') : null;
        const fake = a => ({ a, o: [0, 1, 2, 3] }), id = [0, 1, 2, 3];
        return {
          three: [T.points(fake([0, 1, 2]), id, [0, 1, 2]), T.points(fake([0, 1, 2]), id, [0, 1]), T.points(fake([0, 1, 2]), id, [0]), T.points(fake([0, 1, 2]), id, [0, 1, 3]), T.points(fake([0, 1, 2]), id, [])],
          two: [T.points(fake([1, 3]), id, [1, 3]), T.points(fake([1, 3]), id, [3]), T.points(fake([1, 3]), id, [3, 0])],
          one: [T.points(fake([2]), id, [2]), T.points(fake([2]), id, [2, 1])],
          perm: T.points(fake([0, 1, 2]), [3, 2, 1, 0], [1, 2]),   // shown options D C B A: ticking C and B = options 2 and 1
          gone: ['sr07', 'sr08', 'vfem10', 'a3082', 'pb14', 'sd26'].map(x => !!T.q(x)), aiFixed: null
        };
      });
      ok(JSON.stringify(u.three) === '[1,0.5,0,0,0]', '3 right: 3/3=1, 2/3=0.5, 1/3=0, a wrong one=0, blank=0 ' + JSON.stringify(u.three));
      ok(JSON.stringify(u.two) === '[1,0.5,0]', '2 right: 2/2=1, 1/2=0.5, with a wrong one=0 ' + JSON.stringify(u.two));
      ok(JSON.stringify(u.one) === '[1,0]', '1 right: 1, with a wrong one=0 ' + JSON.stringify(u.one));
      ok(u.perm === .5, 'shuffled options are scored on the real options');
      ok(u.gone.every(x => !x), 'questions with 4 right options are off the site');
      // the AI questions of a module load when it is opened (lot 3)
      const ai0 = await p.evaluate(() => !!EFM2._t.q('aisem1C3-17'));
      const aiFixed = await p.evaluate(async () => { await EFM2._t.need('sem1'); const q = EFM2._t.q('aisem1C3-17'); return q && q.a.length; });
      ok(!ai0, 'the AI questions are not loaded with the home page');
      ok(aiFixed === 3, 'the AI case question now has 3 right options');
    }
    // a practice session: a half point, a zero, a full point
    const ids = await p.evaluate(() => {
      const T = EFM2._t, all = ['sem1', 'bioc', 'phy2'].flatMap(m => []); // ids by number of right options
      const pick = n => { for (const id of ['sr01','sr02','sr03','sr04','sr05','sr06','sr09','sr11','sr14','sc01','sc02','sc04','sc05','sc06','sc07','sc08','sc09','sc10']) { const q = T.q(id); if (q && q.a.length === n) return id; } };
      return [pick(3), pick(2), pick(1)];
    });
    ok(ids.every(Boolean), 'found test questions ' + ids.join(','));
    const answer = async (mode) => {
      await p.evaluate(([ids, mode]) => EFM2._t.startSession('sem1', ids, mode, (mode === 'exam' ? 'Exam · ' : '') + 'Points test', 0), [ids, mode]); await p.waitForTimeout(400);
      for (let k = 0; k < 3; k++) {
        const S = await p.evaluate(() => JSON.parse(localStorage.getItem('efm2-sess')));
        const id = S.ids[S.i], perm = S.perm[id], q = await p.evaluate(x => EFM2._t.q(x).a, id);
        const shown = o => perm.indexOf(o), wrong = [0, 1, 2, 3].find(o => !q.includes(o));
        const tick = k === 0 ? q.slice(0, 2) : k === 1 ? [q[0], wrong] : q;   // 2 of 3 · one right + one wrong · the right one
        for (const o of tick) { await p.click(`.opt[data-o="${shown(o)}"]`); await p.waitForTimeout(80); }
        if (mode === 'practice') {
          await p.click('[data-check]'); await p.waitForTimeout(250);
          const v = (await p.textContent('.verdict b')).trim();
          ok([/^Half a point/, /^A wrong option ticked · 0/, /^Right · 1 point/][k].test(v), `${tag} q${k + 1} verdict: ${v}`);
          if (k === 1) await p.screenshot({ path: `${OUT}/${tag}-half-monitor.png` });
          if (k === 0) await p.screenshot({ path: `${OUT}/${tag}-half.png`, fullPage: false });
          ok((await p.textContent('.qv-n')).replace(/\s/g, '') === ['0.5/1', '0.5/2', '1.5/3'][k], `${tag} running points: ${await p.textContent('.qv-n')}`);
        }
        await p.click(k < 2 ? '[data-next]' : mode === 'practice' ? '[data-finish]' : '[data-submit]'); await p.waitForTimeout(150);
        if (k === 2 && mode === 'exam') { await p.click('[data-submit]'); await p.waitForTimeout(150); }
      }
      await p.waitForTimeout(400);
      const mark = (await p.textContent('.em-p')).replace(/\s/g, '');
      ok(mark === '1.5/3points', `${tag} ${mode} end mark: ${mark}`);
      await p.screenshot({ path: `${OUT}/${tag}-${mode}-end.png`, fullPage: true });
    };
    await answer('practice');
    await answer('exam');
    const st = await p.evaluate(() => JSON.parse(localStorage.getItem('efm2-v1')));
    ok(st.q[ids[0]].p === .5 && st.q[ids[1]].p === 0 && st.q[ids[2]].p === 1, `${tag} points saved per question`);
    ok(st.ex.at(-1).p === 1.5 && st.ex.at(-1).n === 3, `${tag} exam history keeps the points`);
    await p.goto(URL + '#/'); await p.waitForTimeout(500);
    ok(/1\.5\/3 points/.test(await p.textContent('.resume.last')), `${tag} home last QCM: ${(await p.textContent('.resume.last')).trim()}`);
    await p.screenshot({ path: `${OUT}/${tag}-home.png`, fullPage: true });
    await p.goto(URL + '#/stats'); await p.waitForTimeout(500);
    const bex = await p.$$eval('.bex', x => x.map(e => e.textContent));
    ok(bex.some(t => /1\.5\/3/.test(t)), `${tag} progress exam history: ${bex.join(' | ')}`);
    await p.screenshot({ path: `${OUT}/${tag}-stats.png`, fullPage: true });
    // an old session that still holds a removed question
    await p.evaluate(() => { const S = JSON.parse(localStorage.getItem('efm2-sess')); S.ids.unshift('sr07'); S.done = false; S.mode = 'practice'; S.i = 0; S.perm.sr07 = [0, 1, 2, 3]; localStorage.setItem('efm2-sess', JSON.stringify(S)); });
    await p.goto(URL + '#/q'); await p.reload(); await p.waitForTimeout(600);
    ok(!!(await p.$('.stem')), `${tag} an old session with a removed question still opens`);
    ok(!errs.length, `${tag} no page errors ${errs.join(' / ')}`);
    await ctx.close();
  }
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
})();
