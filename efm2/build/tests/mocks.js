// The mock exams sent on Evalbox (SAM, 28 Dec 2026): one section in every module (#/mock/<module>), the paper, its correction, the mark kept.
// Run: python3 -m http.server 8765 from the repo root, then: node mocks.js  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html';
const STUB = `let cb;window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f({uid:'U1',name:'Test',email:'t@x.com'}),10)},signIn(){return Promise.resolve()},signOut(){cb(null);return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let bad = 0; const ok = (c, m, i) => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + m, c || i === undefined ? '' : i); };
async function open(b, opt, hash) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...opt }), p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await p.goto(URL + hash); await p.waitForTimeout(800); return p;
}
const go = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(500); };
(async () => {
  const b = await chromium.launch(), p = await open(b, { viewport: { width: 1440, height: 900 } }, '#/mock/anat3');
  // every question is on the site; the letters of the paper are the answers of the site (a question shared with an older paper: the same number of answers)
  const d = await p.evaluate(() => {
    const out = [];
    for (const l of Object.values(EFM2MOCK._t.PAPERS)) for (const x of l) {
      if (x.key.length !== x.q.length || new Set(x.q).size !== x.q.length || x.q.some((id, i) => !EFM2._t.q(id).src.some(s => s === 'Evalbox Dec 2026 · Q' + (x.no ? x.no[i] : i + 1)))) out.push(x.id);
      x.q.forEach((id, i) => { const q = EFM2._t.q(id); if (!q || q.a.length !== x.key[i].length || (/^m[kvpsbh]\d/.test(id) && q.a.map(a => 'ABCD'[a]).join('') !== x.key[i])) out.push(id); });
      x.doubt.forEach(id => { if (!x.q.includes(id) || EFM2._t.q(id).ks !== 'warn') out.push(id + ' doubt'); });
    }
    return out;
  });
  ok(!d.length, 'the papers are complete and their letters are the answers of the site', d);
  ok(await p.$$eval('.mo-l li', l => l.length) === 30 && /right out of 30/.test(await p.textContent('.mo-ok')), 'the correction has 30 lines and says what Evalbox gave');
  for (const m of ['vf', 'phy2', 'sem1', 'bioc', 'hist']) {
    await go(p, '#/s3/' + m); const l = await p.$(`#app a[href="#/mock/${m}"]`);
    await go(p, '#/mock/' + m); ok(l && /yet|Mock exam 1/.test(await p.textContent('#app')), `${m}: the section is on the page of the module`);
  }
  await go(p, '#/mock/vf'); const vf = await p.textContent('#app');
  ok(/Not tested on Evalbox yet|right out of 25/.test(vf) && (await p.$$('.mo-l li')).length === 25, 'Vital Functions: 25 lines, and says if the correction was tested', vf.slice(0, 400));
  await go(p, '#/mock/phy2'); const ph = await p.textContent('#app');
  ok(/official key of the paper/.test(ph) && /Official correction/.test(ph) && /In question 9, the key/.test(ph) && !/Not tested/.test(ph) && (await p.$$('.mo-l li')).length === 25, 'Physiology 2: the 25 questions with the official key', ph.slice(0, 400));
  ok(!/Glycerol/.test(await p.$eval('.mo-l li:nth-child(12) .mo-a', x => x.textContent)), 'Physiology 2: glycerol is not a right option');
  await go(p, '#/mock/sem1'); const se = await p.textContent('#app');
  ok(/28 right out of 28/.test(se) && /Official correction/.test(se) && (await p.$$('.mo-l li')).length === 28, 'Semiology 1: the 28 questions, with the mark on Evalbox', se.slice(0, 400));
  await go(p, '#/mock/bioc'); const bb = await p.textContent('#app');
  ok(/25 right out of 25/.test(bb) && /Official correction/.test(bb) && (await p.$$('.mo-l li')).length === 25, 'Clinical Biochemistry: the 25 questions, with the mark on Evalbox', bb.slice(0, 400));
  await go(p, '#/mock/hist'); const hi = await p.textContent('#app');
  ok(/25 right out of 25/.test(hi) && /Official correction/.test(hi) && (await p.$$('.mo-l li')).length === 25, 'History and Art: the 25 questions, with the mark on Evalbox', hi.slice(0, 400));
  // the two photos are there BEFORE the answer, in the exam and one by one (SAM, 2 Jan 2027)
  const faces = async () => { await p.evaluate(() => Promise.all([...document.querySelectorAll('#app img[src*="img/faces/"]')].map(i => { i.loading = 'eager'; i.scrollIntoView(); return i.decode().catch(() => 0); }))); return p.$$eval('#app img[src*="img/faces/"]', l => l.map(i => [i.getAttribute('src'), i.naturalWidth, Math.round(i.getBoundingClientRect().width)])); };
  await p.click('[data-cut="art"]'); await p.click('[data-exam]'); await p.waitForTimeout(500);
  await p.evaluate(() => [...document.querySelectorAll('#app button')].find(x => /start/i.test(x.textContent)).click()); await p.waitForTimeout(500);
  const f2 = await faces(); ok(f2.length === 2 && f2.every(x => x[1] > 200 && x[2] > 150), 'History and Art: the photos of questions 24 and 25 in the exam, before the answer', f2);
  await p.click('[data-submit]'); await p.waitForTimeout(100); await p.click('[data-submit]'); await p.waitForTimeout(4200);   // "tap again" stays 4 seconds
  await go(p, '#/s3/anat3'); await p.click('#app a[href="#/mock/anat3"]'); await p.waitForTimeout(400);
  await p.click('[data-exam]'); await p.waitForTimeout(500);
  const prep = await p.textContent('#app'); ok(/36/.test(prep) && /30/.test(prep), 'the exam: 30 questions in 36 minutes');
  await p.evaluate(() => [...document.querySelectorAll('#app button')].find(x => /start/i.test(x.textContent)).click()); await p.waitForTimeout(400);
  const badge = await p.innerText('.evl-h'); ok(/mock exam/i.test(badge) && (await p.$$('.evl-q')).length === 30, 'the 30 questions in one list, each says: mock exam', badge);
  await p.evaluate(() => {   // every right option ticked: 30 / 30
    const P = EFM2MOCK._t.PAPERS.anat3[0];
    document.querySelectorAll('.evl-q').forEach((c, k) => {
      const q = EFM2._t.q(P.q[k]), right = q.a.map(a => q.o[a]);
      c.querySelectorAll('.opt').forEach(o => { if (right.includes(o.querySelector('.ot').textContent.trim())) o.click(); });
    });
  });
  await p.click('[data-submit]'); await p.waitForTimeout(100); await p.click('[data-submit]'); await p.waitForTimeout(400);
  await p.waitForTimeout(600);
  ok(/The mock exams/.test(await p.textContent('#app')), 'the result page goes back to the mock exams');
  await go(p, '#/mock/anat3'); const mo = await p.textContent('.mo-p'); ok(/30 \/ 30/.test(mo), 'the mark is kept on the page', mo.slice(0, 400));
  await p.click('[data-prac]'); await p.waitForTimeout(400); ok(await p.$('[data-check]'), 'one by one: the answer after each question');
  await go(p, '#/tools'); ok(await p.isVisible('#app a[href="#/mock"]'), 'the page is in the tools');
  await go(p, '#/mock'); ok((await p.$$('.mo-i li')).length === 6, 'the list has the six modules');
  // the home page: the last paper sent, with the mark once it is taken; two papers: the last one and a link to all; nothing once the exam is over
  await go(p, '#/'); const hc = await p.textContent('.mo-hc'); ok(/Mock exam 1, History/.test(hc) && /25 questions/.test(hc), 'home: the card of the last mock exam sent', hc);
  await p.click('.mo-hc'); await p.waitForTimeout(400); ok(await p.evaluate(() => location.hash) === '#/mock/hist', 'home: the card opens the mock exams of the module');
  const two = await p.evaluate(() => { const P = EFM2MOCK._t.PAPERS, l = P.vf, last = EFM2MOCK.homeCard(), ph = P.phy2, sm = P.sem1, bc = P.bioc, hh = P.hist; P.phy2 = []; P.sem1 = []; P.bioc = []; P.hist = []; const h = EFM2MOCK.homeCard(); P.vf = [{ ...l[0], day: P.anat3[0].day }]; const same = EFM2MOCK.homeCard(); P.vf = []; const one = EFM2MOCK.homeCard(); P.vf = l; P.phy2 = ph; P.sem1 = sm; P.bioc = bc; P.hist = hh; return [h, same, one, last]; });
  ok(/#\/mock\/vf"/.test(two[0]) && /See the 2 mock exams/.test(two[0]) && /#\/mock\/anat3"/.test(two[1]) && /30 \/ 30/.test(two[2]) && !/See the/.test(two[2]) && /See the 6 mock exams/.test(two[3]), 'home: two papers, the last sent first, then the exam that comes first; the best mark', two);
  ok(await p.evaluate(() => { const n = Date.now; Date.now = () => Date.parse('2027-01-19T12:00:00+01:00'); const h = EFM2MOCK.homeCard(); Date.now = n; return h; }) === '', 'home: the card goes once the exam is over');
  // one part only (SAM, 1 Jan 2027)
  const cuts = await p.evaluate(() => Object.entries(EFM2MOCK._t.PAPERS).flatMap(([m, l]) => l.map(x => [m, x.q.length, EFM2MOCK._t.parts(m, x).map(c => c.id + c.q.length).join(' ')])));
  ok(JSON.stringify(cuts) === JSON.stringify([['anat3', 30, 'neuro10 ent5 mx15'], ['vf', 25, 'vf19 fa6 renal4 digestive3 endocrine9 immune3'], ['phy2', 25, 'ren6 bio6 neu6 mus7'], ['sem1', 28, 'res10 car6 end6 dig6'], ['bioc', 25, 'pre2 hormones10 liver3 kidney2 heart2 calcium3 water3'], ['hist', 25, 'his15 art10']]), 'the parts of each paper, none empty', cuts);
  await go(p, '#/mock/anat3'); await p.click('[data-cut="ent"]');
  const ent = await p.evaluate(() => ({ n: [...document.querySelectorAll('.mo-l li')].length, go: document.querySelector('[data-exam]').textContent, best: !!document.querySelector('.mo-b'), up: getComputedStyle(document.querySelector('.mo-l li')).counterIncrement, on: document.querySelector('.mo-c [aria-pressed=true]').dataset.cut }));
  ok(ent.n === 5 && /6 min/.test(ent.go) && !ent.best && ent.up === 'n 16' && ent.on === 'ent', 'ENT only: 5 questions, 6 minutes, numbers of the paper, no mark yet', ent);
  await p.click('[data-exam]'); await p.waitForTimeout(400); await p.evaluate(() => [...document.querySelectorAll('#app button')].find(x => /start/i.test(x.textContent)).click()); await p.waitForTimeout(400);
  const se2 = await p.evaluate(() => { const P = EFM2MOCK._t.PAPERS.anat3[0].q.slice(15, 20), l = [...document.querySelectorAll('.evl-q')]; l.forEach((c, k) => { const q = EFM2._t.q(P[k]), right = q.a.map(a => q.o[a]); c.querySelectorAll('.opt').forEach(o => { if (right.includes(o.querySelector('.ot').textContent.trim())) o.click(); }); }); return l.length; });
  await p.click('[data-submit]'); await p.waitForTimeout(100); await p.click('[data-submit]'); await p.waitForTimeout(600);
  ok(se2 === 5 && await p.$('#app a[href="#/mock/anat3/ent"]'), 'ENT only: the 5 ENT questions, and the result goes back to the same part', se2);
  await go(p, '#/mock/anat3/ent'); const b1 = await p.textContent('.mo-b'); await p.click('[data-cut=""]'); const b2 = await p.textContent('.mo-b');
  ok(/on ENT: 5 \/ 5/.test(b1) && /mark: 30 \/ 30/.test(b2), 'the mark of a part is kept apart from the one of the paper', [b1, b2]);
  await go(p, '#/s3/anat3/neuro'); ok(await p.isVisible('#app a[href="#/mock/anat3/neuro"]'), 'the page of a part opens its mock questions');
  await go(p, '#/mock/anat3/neuro'); await p.click('[data-prac]'); await p.waitForTimeout(400); ok(await p.evaluate(() => EFM2._t.sess ? EFM2._t.sess().ids.length === 10 : /\/ ?10|of 10/.test(document.querySelector('#app').textContent)), 'Neuroanatomy only, one by one: 10 questions');
  ok(!p.errs.length, 'no page error', p.errs);
  for (const [t, o] of [['iPhone', devices['iPhone 13']], ['small phone', { viewport: { width: 320, height: 640 } }], ['iPad', devices['iPad (gen 7)']]]) {
    const q = await open(b, o, '#/mock/anat3'); await q.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; }));
    ok(await q.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth) && !q.errs.length, t + ': nothing wider than the screen', q.errs);
  }
  await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
