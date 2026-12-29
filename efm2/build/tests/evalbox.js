// Exam in the Evalbox style (SAM, 20 and 28 Dec 2026): a preparation page (Start / Quit), then every question in one long
// list, as on the real Evalbox. An answer can be changed until Submit; a tick does not move the page; the map of the
// questions goes to a question; the place and the ticks are kept when the page is opened again; at the end of the time
// the exam is submitted with what is ticked; leaving the window shows the red screen and is written on the result;
// a comment typed during the exam is shown in the correction. An exam begun with the old screen opens in the list.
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
    ok(prep.go && prep.quit && /one list/.test(prep.txt) && !/per question/.test(prep.txt) && /Max\. duration/.test(prep.txt), `${tag} preparation page with Start, Quit and the rules`);
    await p.click('#evquit'); await p.waitForTimeout(400);
    ok(!(await sess(p)) && (await p.evaluate(() => location.hash)) !== '#/q' && !(await p.$('.evh')), `${tag} Quit: no exam started`);
    await p.click('[data-go="exam"]'); await p.waitForTimeout(400);
    await p.click('#evgo'); await p.waitForTimeout(500);
    let S = await sess(p);
    const scr = await p.evaluate(() => ({ n: document.querySelectorAll('.evl-q').length, t: [...document.querySelectorAll('.evl-h > b')].map(x => x.textContent), o: [...document.querySelectorAll('.evl-q')].every(x => x.querySelectorAll('.opt').length === 4), clock: document.querySelector('#timer').textContent, meta: !!document.querySelector('.qmeta'), sub: document.querySelectorAll('[data-submit]').length, y: scrollY }));
    ok(S.ev === 1 && S.go === 1 && scr.n === 10 && scr.o && scr.t[0] === 'Question 1 / 10' && scr.t[9] === 'Question 10 / 10' && !scr.y, `${tag} the 10 questions are in one list, from the top`);
    ok(/^\d\d:\d\d:\d\d$/.test(scr.clock) && scr.sub === 1 && !scr.meta, `${tag} one clock ${scr.clock}, one Submit button, the source stays hidden`);
    const fit = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.evnav .evbtn,.evh>*:not(.qgrid),.evl-h>*')].every(x => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }));
    ok(fit, `${tag} everything fits the width of the screen`);
    await p.screenshot({ path: `${OUT}/evalbox-${tag}-list.png` });

    // 2. tick the right options of questions 1 and 2, change an answer, write a comment
    const opt = (k, d) => `#evq${k} .opt[data-o="${d}"]`;
    const right = async k => { const s = await sess(p), id = s.ids[k], a = await p.evaluate(x => EFM2._t.q(x).a, id); for (const o of a) await p.click(opt(k, s.perm[id].indexOf(o))); return id; };
    const q1 = await right(0), q2 = await right(1);
    await p.click(opt(2, 0)); await p.click(opt(2, 0)); await p.click(opt(3, 1)); await p.click(opt(3, 1)); await p.click(opt(3, 2));
    S = await sess(p);
    ok(S.sel[q1].length && S.sel[q2].length && !S.sel[S.ids[2]].length && S.sel[S.ids[3]].join() === '2', `${tag} ticks are kept and can be changed`);
    ok(/^3\s*\/ 10 answered/.test((await p.textContent('.evl-n')).trim()), `${tag} count: ${(await p.textContent('.evl-n')).trim()}`);
    await p.focus(opt(4, 0)); await p.keyboard.press('Space'); await p.keyboard.press('b');
    ok((await sess(p)).sel[S.ids[4]].join() === '0,1' && await p.getAttribute(opt(4, 1), 'aria-checked') === 'true', `${tag} keyboard: space and letters tick the question in focus`);
    await p.keyboard.press('Space'); await p.keyboard.press('b');
    await p.click('#evq0 [data-cm]'); await p.fill('#evcmt0', 'Not sure about the trachea'); await p.waitForTimeout(600);
    ok((await sess(p)).cm[q1] === 'Not sure about the trachea', `${tag} a comment is kept`);

    // 3. a tick does not move the page; the map goes to a question; the place is kept
    await p.click('[data-grid]'); await p.waitForTimeout(250);
    ok(await p.$$eval('#gridbox .ans', l => l.map(x => x.textContent).join()) === '1,2,4', `${tag} the map shows what is answered`);
    await p.click('#gridbox [data-go="7"]'); await p.waitForTimeout(500);
    const top = k => p.$eval('#evq' + k, x => x.getBoundingClientRect().top), hb = await p.$eval('.evh', x => x.getBoundingClientRect().bottom), t7 = await top(7);
    ok(!(await p.isVisible('#gridbox')) && t7 >= hb - 1 && t7 < hb + 60, `${tag} the map goes to question 8, under the bar`);
    const y0 = await p.evaluate(() => scrollY); await p.$eval(opt(7, 1), x => x.click()); await p.$eval(opt(7, 1), x => x.click());
    ok(await p.evaluate(() => scrollY) === y0, `${tag} a tick does not move the page`);
    await p.reload(); await p.waitForTimeout(1200);
    const t8 = await top(7); S = await sess(p);
    ok(t8 > 0 && t8 < 200 && await p.$$eval('.evl-q:has(.opt.sel)', l => l.map(x => x.dataset.k).join()) === '0,1,3' && await p.inputValue('#evcmt0') === 'Not sure about the trachea', `${tag} opened again: same place, ticks and comment kept`);

    // 4. leaving the window: red screen, counted, the page does not move (loading the page again counts as leaving it)
    if (await p.$('#evback')) await p.click('#evback'); const aw = (await sess(p)).away || 0;
    const y1 = await p.evaluate(() => scrollY);
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });
    await p.waitForTimeout(300);
    ok(await p.isVisible('#evred'), `${tag} red screen after leaving the window`);
    await p.click('#evback'); await p.waitForTimeout(300);
    ok(!(await p.$('#evred')) && (await sess(p)).away === aw + 1 && await p.evaluate(() => scrollY) === y1, `${tag} back to the exam at the same place, 1 exit written`);

    // 5. Submit asks once more when questions are left; on the phone, the end of the time submits what is ticked
    await p.click(opt(3, 2));
    if (dev) { await p.evaluate(t => { window.__off += t; }, S.dur + 1000); await p.waitForTimeout(1600); }
    else {
      await p.click('[data-submit]'); await p.waitForTimeout(200);
      ok(/8 unanswered/.test(await p.textContent('[data-submit]')) && !(await sess(p)).done, `${tag} Submit says that 8 questions are left`);
      await p.click('[data-submit]'); await p.waitForTimeout(500);
    }
    // 6. the result
    const R = await p.evaluate(() => ({ pts: (document.querySelector('.em-p') || {}).textContent, d: (document.querySelector('.em-d') || {}).textContent, info: (document.querySelector('.evinfo') || {}).innerText || '', twenty: (document.querySelector('.ev20') || {}).textContent }));
    ok((R.pts || '').replace(/\s+/g, '') === '2/10points', `${tag} ${dev ? 'time over, submitted by itself' : 'submitted'}, result in points: "${(R.pts || '').replace(/\s+/g, ' ')}"`);
    ok(/2 fully right/.test(R.d) && /8 left blank/.test(R.d), `${tag} result line: ${R.d}`);
    ok(/4\s*\/\s*20/.test(R.twenty || ''), `${tag} the same mark out of 20: ${R.twenty}`);
    ok(/Secured exam/.test(R.info) && R.info.replace(/\s+/g, ' ').includes(`Exam window left ${aw + 1} time`), `${tag} exam information with the red screen count`);
    await p.screenshot({ path: `${OUT}/evalbox-${tag}-result.png`, fullPage: true });

    // 7. the correction shows the comment
    await p.click('#rev'); await p.waitForTimeout(400);
    ok(/Not sure about the trachea/.test(await p.textContent('#app')), `${tag} the comment is in the correction`);
    // 8. an exam begun with the old screen (one question at a time) opens in the list with its answers
    await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('efm2-sess')); Object.assign(s, { mode: 'exam', rv: 0, done: false, red: 0, i: 2, chk: {}, start: Date.now(), t: Date.now(), qt: 72, qs: Date.now() - 9e5, lk: { [s.ids[0]]: 1, [s.ids[1]]: 2 } }); localStorage.setItem('efm2-sess', JSON.stringify(s)); });
    await p.reload(); await p.waitForTimeout(1200);
    ok(await p.$$eval('.evl-q', l => l.length) === 10 && await p.$('#evq0 .opt.sel'), `${tag} an exam begun before this change goes on in the list`);
    ok(!errs.length, `${tag} no page error ${errs.join(' | ')}`);
    await ctx.close();
  }
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
