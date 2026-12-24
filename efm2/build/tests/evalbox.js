// Exam in the Evalbox style (SAM, 20 Dec 2026): a preparation page (Start / Quit), then one question at a time with
// its own countdown ring; Validate or Skip moves on and the question cannot be opened again; when a question's time
// runs out, what is ticked is validated; leaving the window shows the red screen and is written on the result;
// a comment typed during the exam is shown in the correction. Phone: the three buttons and the clock fit the screen.
// Run: python3 -m http.server 8765 from the repo root, then: node evalbox.js [outdir]  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2] || '/tmp';
const STUB = `let cb,cur={uid:'T',name:'Tester',email:'t@example.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const sess = p => p.evaluate(() => JSON.parse(localStorage.getItem('efm2-sess')));
(async () => {
  const b = await chromium.launch();
  for (const [dev, tag] of [['iPhone 13', 'phone'], [null, 'pc']]) {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? { ...devices[dev] } : { viewport: { width: 1280, height: 900 } }) });
    // a clock the test can move forward: window.__off ms are added to Date.now
    await ctx.addInitScript(() => { const now = Date.now.bind(Date); window.__off = 0; Date.now = () => now() + window.__off; });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await p.goto(URL + '#/s3/sem1/res/exam'); await p.waitForTimeout(900);
    await p.click('details#fbox summary'); await p.selectOption('#exn', '10'); await p.waitForTimeout(200);

    // 1. the exam button opens the preparation page, Quit leaves without starting
    await p.click('[data-go="exam"]'); await p.waitForTimeout(400);
    const prep = await p.evaluate(() => ({ go: !!document.querySelector('#evgo'), quit: !!document.querySelector('#evquit'), txt: document.querySelector('#app').innerText }));
    ok(prep.go && prep.quit && /Time per question: \d+s/.test(prep.txt) && /Max\. duration/.test(prep.txt), `${tag} preparation page with Start, Quit and the rules`);
    await p.click('#evquit'); await p.waitForTimeout(400);
    ok(!(await sess(p)) && (await p.evaluate(() => location.hash)) !== '#/q' && !(await p.$('.evh')), `${tag} Quit: no exam started`);
    await p.click('[data-go="exam"]'); await p.waitForTimeout(400);
    await p.click('#evgo'); await p.waitForTimeout(500);
    let S = await sess(p);
    ok(S.ev === 1 && S.go === 1 && S.ids.length === 10 && S.qt === Math.max(15, Math.floor(S.dur / 1000 / 10)), `${tag} exam started: 10 questions, ${S.qt}s each`);
    const scr = await p.evaluate(() => ({ ring: !!document.querySelector('#qring'), clock: (document.querySelector('#timer') || {}).textContent, prev: !!document.querySelector('[data-prev]'), grid: !!document.querySelector('button[data-grid]'), meta: !!document.querySelector('.qmeta'), btns: [...document.querySelectorAll('.evnav .evbtn')].map(x => x.textContent.trim()) }));
    ok(scr.ring && /^\d\d:\d\d:\d\d$/.test(scr.clock || ''), `${tag} countdown ring and clock ${scr.clock}`);
    ok(!scr.prev && !scr.grid && !scr.meta, `${tag} no way back, no question map, the source stays hidden until the correction`);
    ok(scr.btns.join('|') === 'Comment|Validate|Skip', `${tag} buttons: ${scr.btns.join(' · ')}`);
    if (tag === 'phone') {
      const fit = await p.evaluate(() => [...document.querySelectorAll('.evnav .evbtn,.evh>*')].every(x => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }));
      ok(fit, `${tag} the three buttons and the clock fit the screen`);
      await p.screenshot({ path: `${OUT}/evalbox-${tag}-question.png` });
    }

    // 2. q1: tick the right options, write a comment, Validate
    const right = async () => { const s = await sess(p), id = s.ids[s.i], a = await p.evaluate(x => EFM2._t.q(x).a, id); for (const o of a) { await p.click(`.opt[data-o="${s.perm[id].indexOf(o)}"]`); await p.waitForTimeout(60); } return id; };
    const q1 = await right();
    await p.click('[data-cm]'); await p.fill('#evcmt', 'Not sure about the trachea'); await p.waitForTimeout(600);
    await p.click('[data-val]'); await p.waitForTimeout(300);
    S = await sess(p);
    ok(S.i === 1 && S.lk[q1] === 1 && S.cm[q1] === 'Not sure about the trachea', `${tag} Validate locks q1 and keeps the comment`);
    await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(200);
    ok((await sess(p)).i === 1, `${tag} the arrow key cannot go back`);

    // 3. q2: tick something then Skip: left blank
    const q2 = (await sess(p)).ids[1];
    await p.click('.opt >> nth=0'); await p.click('[data-skip]'); await p.waitForTimeout(300);
    S = await sess(p);
    ok(S.i === 2 && S.lk[q2] === 2 && !(S.sel[q2] || []).length, `${tag} Skip leaves q2 blank`);

    // 4. q3: tick the right options and let the time run out: validated with what is ticked
    const q3 = await right();
    await p.evaluate(t => { window.__off += t; }, (S.qt + 1) * 1000); await p.waitForTimeout(1600);
    S = await sess(p);
    ok(S.i === 3 && S.lk[q3] === 3 && (S.sel[q3] || []).length > 0, `${tag} time out on q3: validated with its ticks`);

    // 5. leaving the window: red screen, counted
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });
    await p.waitForTimeout(300);
    ok(await p.isVisible('#evred'), `${tag} red screen after leaving the window`);
    if (tag === 'phone') await p.screenshot({ path: `${OUT}/evalbox-${tag}-red.png` });
    await p.click('#evback'); await p.waitForTimeout(300);
    ok(!(await p.isVisible('#evred')) && (await sess(p)).away === 1, `${tag} back to the exam, 1 exit written`);

    // 6. skip to the end: the result
    for (let k = 3; k < 10; k++) { await p.click('[data-skip]'); await p.waitForTimeout(150); }
    await p.waitForTimeout(400);
    const R = await p.evaluate(() => ({ pts: (document.querySelector('.em-p') || {}).textContent, d: (document.querySelector('.em-d') || {}).textContent, info: (document.querySelector('.evinfo') || {}).innerText || '', twenty: (document.querySelector('.ev20') || {}).textContent }));
    ok((R.pts || '').replace(/\s+/g, '') === '2/10points', `${tag} result in points: "${(R.pts || '').replace(/\s+/g, ' ')}"`);
    ok(/2 fully right/.test(R.d) && /8 left blank/.test(R.d), `${tag} result line: ${R.d}`);
    ok(/4\s*\/\s*20/.test(R.twenty || ''), `${tag} the same mark out of 20: ${R.twenty}`);
    ok(/Secured exam/.test(R.info) && /Exam window left\s*1 time/.test(R.info), `${tag} exam information with the red screen count`);
    if (tag === 'phone') await p.screenshot({ path: `${OUT}/evalbox-${tag}-result.png`, fullPage: true });

    // 7. the correction shows the comment
    await p.click('#rev'); await p.waitForTimeout(400);
    ok(/Not sure about the trachea/.test(await p.textContent('#app')), `${tag} the comment is in the correction`);
    ok(!errs.length, `${tag} no page error ${errs.join(' | ')}`);
    await ctx.close();
  }
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
