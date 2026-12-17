// Home (lot 3, Dec 2026): Today on top, daily goal and streak, the rest folded; My favourites (questions, chapters, cards);
// my own cards per chapter; previous / next chapter in the summaries; the new fields merge between devices and survive a reset.
// Run: python3 -m http.server 8765 from the repo root, then: node favs.js [outdir]  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2] || '/tmp';
const stub = cloud => `let cb,cur={uid:'T',name:'Sam Tester',email:'t@example.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(${cloud ? JSON.stringify(cloud) : 'null'})},save(){return Promise.resolve()}};`;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const day = k => new Date(Date.now() - k * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Casablanca' });
(async () => {
  const b = await chromium.launch();
  const open = async (dev, cloud, init, arg) => {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? { ...devices[dev] } : { viewport: { width: 1280, height: 900 } }) });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: stub(cloud) }));
    if (init) await p.addInitScript(init, arg);
    return { ctx, p };
  };
  const S = p => p.evaluate(() => JSON.parse(localStorage.getItem('efm2-v1')));
  for (const [dev, tag] of [['iPhone 13', 'phone'], ['iPad (gen 7)', 'ipad'], [null, 'pc']]) {
    // a past: 3 days in a row at 20 or more, today 7
    let { ctx, p } = await open(dev, null, ([d0, d1, d2, d3]) => { try { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch (e) { return; } localStorage.setItem('efm2-dev', 'dev1');
      localStorage.setItem('efm2-v1', JSON.stringify({ q: {}, ex: [], pref: {}, dq: { dev1: { [d0]: 7, [d1]: 25, [d2]: 20, [d3]: 31 } } })); }, [day(0), day(1), day(2), day(3)]);
    await p.goto(URL + '#/'); await p.waitForTimeout(900);
    // home: Today first, then the goal, the rest folded
    const order = await p.evaluate(() => [...document.querySelectorAll('#app > section, #app > details, #app > a')].map(x => x.className.split(' ')[0]));
    ok(order.indexOf('dplan') >= 0 && order.indexOf('dplan') < order.indexOf('dgoal') && order.indexOf('dgoal') < order.indexOf('hmore') && order.indexOf('board') < 0, `${tag} home order: ${order.join(' > ')}`);
    ok(!(await p.evaluate(() => document.querySelector('#hmore').open)) && await p.$('#hmore .board') && await p.$('#hmore .strip'), `${tag} calendar, most asked and board are folded under More`);
    ok((await p.textContent('.dg-n b')) === '3' && /Today: 7 of 20/.test(await p.textContent('.dg-b')), `${tag} streak 3 days, today 7 of 20`);
    ok((await p.$$('.dg-d i')).length === 14 && (await p.$$('.dg-d i.ok')).length === 3, `${tag} 14 days drawn, 3 with the goal reached`);
    await p.screenshot({ path: `${OUT}/favs-${tag}-home.png` });
    await p.selectOption('#goalsel', '30'); await p.waitForTimeout(200);
    ok((await S(p)).gl.n === 30 && (await p.textContent('.dg-n b')) === '0' && /Today: 7 of 30/.test(await p.textContent('.dg-b')), `${tag} goal 30: yesterday (25) is under it, streak 0, today 7 of 30`);
    await p.selectOption('#goalsel', '20'); await p.waitForTimeout(200);
    await p.click('#hmore summary'); await p.waitForTimeout(200);
    await p.goto(URL + '#/stats'); await p.goto(URL + '#/'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => document.querySelector('#hmore').open), `${tag} More stays open after coming back`);
    // answering a question adds one to today
    await p.evaluate(() => EFM2._t.startSession('sem1', ['sr01'], 'practice', 'Goal test', 0)); await p.waitForTimeout(400);
    await p.click('.opt[data-o="0"]'); await p.click('[data-check]'); await p.waitForTimeout(200);
    await p.click('[data-star]'); await p.waitForTimeout(150);   // and star it
    const s1 = await S(p);
    ok(s1.dq.dev1[day(0)] === 8 && s1.q.sr01.s, `${tag} an answer counts for today (8) and the question is starred`);
    // summary: previous / next, star the chapter
    await p.goto(URL + '#/s3/bioc/bc/summary/C2'); await p.waitForTimeout(1200);
    const pn = await p.evaluate(() => [...document.querySelectorAll('.tpn a')].map(a => a.getAttribute('href') + ' ' + a.textContent.trim()));
    ok(pn.length === 2 && /summary\/C1 ← Previous: C1/.test(pn[0]) && /summary\/C3 Next: C3/.test(pn[1]), `${tag} previous and next chapter: ${pn.join(' | ')}`);
    await p.click('.shead [data-fav]'); await p.waitForTimeout(150);
    ok((await S(p)).fav['s:bioc-bc-C2'].on === 1 && (await p.textContent('.shead [data-fav]')) === '★', `${tag} chapter starred`);
    // my card
    const dots0 = (await p.$$('#deck .dots i')).length;
    await p.click('#myc [data-add]'); await p.fill('#myc textarea[name=f]', 'What is <b>my</b> question?'); await p.fill('#myc textarea[name=a]', 'My answer');
    await p.click('#myc [type=submit]'); await p.waitForTimeout(300);
    const s2 = await S(p), mid = Object.keys(s2.mc || {})[0];
    ok(mid && s2.mc[mid].key === 'bioc-bc-C2' && s2.mc[mid].f === 'What is <b>my</b> question?', `${tag} my card saved with its chapter`);
    ok((await p.$$('#deck .dots i')).length === dots0 + 1 && (await p.textContent('#myc .myc-l')).includes('What is <b>my</b> question?'), `${tag} my card joins the deck (${dots0} → ${dots0 + 1}) and is shown as text`);
    await p.click('#deck [data-fav]'); await p.waitForTimeout(150);
    ok(Object.keys((await S(p)).fav).some(k => k.startsWith('c:bioc-bc-C2#')), `${tag} a flashcard starred`);
    await p.click('#myc [data-ed]'); await p.fill('#myc textarea[name=a]', 'My answer, changed'); await p.click('#myc [type=submit]'); await p.waitForTimeout(200);
    ok((await S(p)).mc[mid].a === 'My answer, changed', `${tag} my card changed`);
    if (tag === 'phone') { await (await p.$('#c')).scrollIntoViewIfNeeded(); await p.screenshot({ path: `${OUT}/favs-${tag}-mycard.png` }); }
    // my card due today shows in Cards due today (the change is made with the site closed, so it cannot be saved over)
    await p.close(); p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(URL.replace('index.html', 'manifest.webmanifest'));
    await p.evaluate(id => { const s = JSON.parse(localStorage.getItem('efm2-v1')); const r = s.sum['bioc-bc-C2'] = s.sum['bioc-bc-C2'] || {}; r.fc = Object.assign({}, r.fc, { ['m' + id]: 1 }); r.fd = Object.assign({}, r.fd, { ['m' + id]: Date.now() - 1000 }); r.t = Date.now(); localStorage.setItem('efm2-v1', JSON.stringify(s)); }, mid);
    await p.goto(URL + '#/cards'); await p.waitForSelector('.fcardx', { timeout: 8000 }).catch(() => { });
    const due0 = await p.evaluate(() => (document.querySelector('.fmeta') || {}).textContent);
    let seen = false; for (let k = 0; k < 120 && !seen; k++) { const t = await p.textContent('.fctx').catch(() => ''); if (/My card/.test(t)) seen = true; else { const c = await p.$('.fcardx'); if (!c) break; await c.click(); await p.click('.fbtn .got'); await p.waitForTimeout(80); } }
    ok(seen, `${tag} my card comes back in Cards due today (${due0})`);
    // favourites page
    await p.goto(URL + '#/fav'); await p.waitForTimeout(1200);
    const f = await p.evaluate(() => ({ sec: [...document.querySelectorAll('h2.sec')].map(x => x.textContent), q: document.querySelectorAll('.favq li').length, c: document.querySelectorAll('.favc li').length, deck: !!document.querySelector('#deck .fcardx'), m: document.querySelectorAll('.favm li').length, side: (document.querySelector('.lnav a[href="#/fav"] small') || {}).textContent }));
    ok(f.sec.map(x => x.replace(/\s+/g, ' ')).join('|') === 'Questions 1|Chapters 1|Cards 1|My cards 1', `${tag} favourites: ${f.sec.join(' | ')}`);
    ok(f.q === 1 && f.c === 1 && f.deck && f.m === 1, `${tag} one module of questions, one chapter, the starred card in a deck, my cards by chapter`);
    await p.screenshot({ path: `${OUT}/favs-${tag}-fav.png`, fullPage: true });
    await p.click('[data-fq="sem1"]'); await p.waitForTimeout(400);
    const ss = await p.evaluate(() => JSON.parse(localStorage.getItem('efm2-sess')));
    ok(ss.ids.join() === 'sr01' && ss.back === '#/fav', `${tag} Practise them starts the starred questions`);
    await p.goto(URL + '#/fav'); await p.waitForTimeout(500);
    await p.click('.favc [data-fav]'); await p.waitForTimeout(500);
    ok((await p.$$('.favc li')).length === 0, `${tag} unstarring a chapter takes it off the page`);
    // delete my card (two taps)
    await p.goto(URL + '#/s3/bioc/bc/summary/C2'); await p.waitForTimeout(1200);
    await p.click('#myc [data-del]'); await p.click('#myc [data-del]'); await p.waitForTimeout(200);
    ok((await S(p)).mc[mid].del === 1 && !(await p.$('#myc .myc-l')), `${tag} my card deleted (kept as a delete mark for the other devices)`);
    ok(!p.errs.length, `${tag} no page error ${p.errs.join(' | ')}`);
    await ctx.close();
  }
  // another device: the account brings its stars, its cards, its questions of the day and its goal
  const t = Date.now();
  const cloud = { app: 'efm2', v: 3, t, J: JSON.stringify({ q: {}, ex: [], pref: {}, fav: { 's:bioc-bc-C3': { on: 1, t } }, mc: { cl1: { key: 'bioc-bc-C3', f: 'Cloud front', a: 'Cloud back', t, c0: t } }, dq: { devX: { [day(0)]: 12 } }, gl: { n: 10, t } }) };
  const { ctx, p } = await open(null, cloud, d0 => { localStorage.setItem('efm2-dev', 'dev1'); localStorage.setItem('efm2-v1', JSON.stringify({ q: {}, ex: [], pref: {}, fav: { 's:bioc-bc-C2': { on: 1, t: 1 } }, mc: {}, dq: { dev1: { [d0]: 3 } } })); }, day(0));
  await p.goto(URL + '#/'); await p.waitForTimeout(1500);
  const m = await S(p);
  ok(m.fav['s:bioc-bc-C3'] && m.fav['s:bioc-bc-C2'] && m.mc.cl1 && m.dq.devX[day(0)] === 12 && m.dq.dev1[day(0)] === 3 && m.gl.n === 10, 'merge: stars, my cards, questions of the day of both devices, the goal changed last');
  ok(/Today: 15 of 10/.test(await p.textContent('.dg-b')), 'merge: today = 12 + 3 questions, goal 10 reached');
  // a reset keeps my cards and the stars on chapters and cards
  await p.goto(URL + '#/stats'); await p.waitForTimeout(600);
  await p.click('#reset'); await p.waitForTimeout(150); await p.click('#reset').catch(() => { }); await p.waitForTimeout(500);
  const r = await S(p);
  ok(r.r0 && r.mc && r.mc.cl1 && r.fav['s:bioc-bc-C3'] && !Object.keys(r.q).length, 'reset: answers gone, my cards and stars kept');
  ok(!p.errs.length, 'merge: no page error ' + p.errs.join(' | '));
  await ctx.close(); await b.close();
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
