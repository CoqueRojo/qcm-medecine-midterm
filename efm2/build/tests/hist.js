// History and Art of Medicine (Pr M. Fourtassi, lot 4, Dec 2026): two booklets instead of lecture slides. 15 real questions of the midterm 2025-26 on the History part (25 Dec 2026), none on Art.
// Checks the module page, the two parts, the summary lists with their booklet pages, the booklet viewer (pages, no Drive
// link, opened at the chapter's first page), the AI questions (4 options, 1 to 3 right, loaded with the module only) and
// the "Open page N of the booklet" button after answering. PC, iPhone 13 and iPad.
// Run: python3 -m http.server 8765 from the repo root, then: node hist.js [outdir]  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2] || '/tmp';
const STUB = `let cb,cur={uid:'T',name:'Tester',email:'t@example.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGES = { his: { H0: '3–6', H1: '7–14', H7: '61–67' }, art: { A0: '3–5', A1: '6–11', A4: '21–34' } };
// every AI question of the module, read from the data file: 4 options, 1 to 3 right, a booklet page from the right booklet
let GQ = []; global.EFM2 = { more: (m, a) => { if (m === 'hist') GQ = a; } }; require(require('path').join(__dirname, '../../data/ai-hist.js'));
const badQ = GQ.filter(q => q.o.length !== 4 || q.a.length < 1 || q.a.length > 3 || q.a.some(i => i < 0 || i > 3) || q.w.length !== 4 || !q.e
  || !((q.img || {}).sls || []).length || q.img.sls.some(x => !x.p.includes(q.sub === 'his' ? 'slides/hist-book/' : 'slides/hist-art/'))).map(q => q.id);
ok(GQ.length > 200 && !badQ.length && new Set(GQ.map(q => q.id)).size === GQ.length, `${GQ.length} AI questions: 4 options, 1 to 3 right, a reason per option, a page of its own booklet, unique ids ${badQ.join(' ')}`);
const byCh = {}; GQ.forEach(q => byCh[q.ch] = (byCh[q.ch] || 0) + 1);
ok(['H0', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'A0', 'A1', 'A2', 'A3', 'A4'].every(c => byCh[c] >= 10), `every chapter has at least 10 questions ${JSON.stringify(byCh)}`);
(async () => {
  const b = await chromium.launch();
  for (const [dev, tag] of [['iPhone 13', 'phone'], ['iPad (gen 7)', 'ipad'], [null, 'pc']]) {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? { ...devices[dev] } : { viewport: { width: 1280, height: 900 } }) });
    await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    const p = await ctx.newPage(); const errs = [], got = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('request', r => { const m = /data\/(ai-hist)\.js/.exec(r.url()); if (m) got.push(m[1]); });
    await p.goto(URL + '#/'); await p.waitForTimeout(1000);
    ok(!got.length && await p.isVisible('[data-hm="hist"]'), `${tag} home lists the module, ai-hist not loaded yet`);
    // module page: two parts, the 15 real questions on History, AI questions only on Art
    await p.goto(URL + '#/s3/hist'); await p.waitForTimeout(1200);
    const subs = await p.$$eval('.pt-a', l => l.map(e => e.innerText.replace(/\s+/g, ' ')));
    ok(got.includes('ai-hist') && subs.length === 2 && /History of Medicine.*8 chapters.*\b15 exam questions/.test(subs[0]) && /Art & Medicine.*5 chapters.*\d+ AI questions/.test(subs[1]), `${tag} module page: 2 parts with chapters and AI questions (${subs.join(' / ')})`);
    // every question of the module: 4 options, 1 to 3 right, a booklet page
    const nAI = subs.reduce((t, x) => t + +(/(\d+) AI questions/.exec(x) || [0, 0])[1], 0);
    const nArt = GQ.filter(q => q.sub === 'art').length;
    ok(nAI === nArt, `${tag} the module page counts the ${nArt} AI questions of Art in the data file (${nAI})`);
    for (const sid of ['his', 'art']) {
      // part page: Art has no "Prof exam questions" door and says why, History has it; no "Clinical cases: Coming"; every chapter has its AI questions
      await p.goto(URL + `#/s3/hist/${sid}`); await p.waitForTimeout(700);
      const sp = await p.evaluate(sid => ({ note: !!document.querySelector('.noexam'), exam: !!document.querySelector(`a[href$="/${sid}/exam"]`), cases: !!document.querySelector('a[href$="/cases"]'), from: /written from the booklet/.test((document.querySelector('.noexam') || {}).innerText || ''), rows: [...document.querySelectorAll('[data-cho]')].map((_, i) => { document.querySelectorAll('[data-cho]')[i].click(); return document.querySelector('#chd a[href*="/practice/"]').getAttribute('href'); }) }), sid);
      ok((sid === 'art' ? sp.note && !sp.exam && sp.from : !sp.note && sp.exam) && !sp.cases && sp.rows.length === (sid === 'his' ? 8 : 5) && sp.rows.every(h => /\/practice\/[AH]\d$/.test(h)), `${tag} ${sid}: ${sid === 'art' ? 'no exam door, "from the booklet"' : 'the exam door'}, no cases door, ${sp.rows.length} chapters open their AI questions`);
      if (sid === 'art') await p.screenshot({ path: `${OUT}/hist-${tag}-art.png` });
      // summary list: the booklet file and the pages of each chapter
      await p.goto(URL + `#/s3/hist/${sid}/summary`); await p.waitForTimeout(600);
      const lt = await p.textContent('.sumlist');
      const want = Object.values(PAGES[sid]).map(x => 'pages ' + x);
      ok(/booklet 2026-27\.pdf/.test(lt) && want.every(w => lt.includes(w)) && await p.$$eval('.sumlist small.pdf', l => l.length) === (sid === 'his' ? 8 : 5), `${tag} ${sid} summary list: booklet file and pages (${want.join(', ')})`);
    }
    // a summary: Booklet part (no Exam radar), viewer in pages, no Drive link, opened at the first page of the chapter
    for (const [sid, ch, first, n] of [['art', 'A1', 6, 34], ['his', 'H7', 61, 67]]) {
      await p.goto(URL + `#/s3/hist/${sid}/summary/${ch}`); await p.waitForTimeout(1200);
      const sm = await p.evaluate(() => ({ parts: [...document.querySelectorAll('.parts a, .pnav a, nav a[href^="#"]')].map(a => a.textContent.trim()).filter(Boolean), radar: !!document.getElementById('x'), src: (document.querySelector('.shead .src') || {}).textContent || '', sv: (document.querySelector('#sview .sv-n') || {}).textContent || '', drive: document.querySelectorAll('#sview a[href*="drive.google"], #sview a[href*="usercontent"]').length, img: (document.querySelector('#sview img') || {}).alt || '' }));
      ok(!sm.radar && sm.sv.replace(/\s+/g, ' ').trim() === `Page ${first} / ${n}` && !sm.drive && /^Page \d+ of /.test(sm.img), `${tag} ${ch}: booklet viewer "${sm.sv.replace(/\s+/g, ' ').trim()}", no Drive link, no Exam radar`);
      ok(/booklet 2026-27\.pdf/.test(sm.src) && /pages \d+–\d+/.test(sm.src), `${tag} ${ch}: source line "${sm.src.trim()}"`);
      if (ch === 'A1') { const v = await p.$('#v'); if (v) { await v.scrollIntoViewIfNeeded(); await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/hist-${tag}-booklet.png` }); } }
    }
    // AI questions of one chapter: answer, then "Open page N of the booklet" opens the booklet at that page
    await p.goto(URL + '#/s3/hist/art/practice/A2'); await p.waitForTimeout(900);
    await p.click('[data-go="practice"]'); await p.waitForTimeout(600);
    await p.evaluate(() => document.querySelectorAll('.opt')[0].click()); await p.waitForTimeout(150);
    await p.evaluate(() => document.querySelector('[data-check]').click()); await p.waitForTimeout(400);
    const fb = await p.evaluate(() => { const s = document.querySelector('.slbtn'); return { btn: s ? s.textContent.trim() : '', pg: s ? +s.dataset.slide : 0, im: !!document.querySelector('details.im img[src*="slides/hist-art/"]'), ks: /checked in the booklet/.test((document.querySelector('.verdict .ks') || {}).textContent || '') }; });
    ok(/^Open page \d+ of the booklet$/.test(fb.btn) && fb.ks && fb.pg >= 12 && fb.pg <= 16 && fb.im, `${tag} after Check: "${fb.btn}" and the booklet page image`);
    await p.click('.slbtn'); await p.waitForTimeout(900);
    const cv = await p.evaluate(() => (document.querySelector('#course .sv-n') || {}).textContent || '');
    ok(cv.replace(/\s+/g, ' ').trim() === `Page ${fb.pg} / 34`, `${tag} the booklet opens beside the question at page ${fb.pg} ("${cv.replace(/\s+/g, ' ').trim()}")`);
    await p.screenshot({ path: `${OUT}/hist-${tag}-question.png` });
    const wide = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok(wide <= 0, `${tag} nothing wider than the screen (${wide})`);
    ok(!errs.length, `${tag} no page error ${errs.join(' | ')}`);
    await ctx.close();
  }
  await b.close();
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
