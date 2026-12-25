// Final exam training (SAM, 21 Dec 2026): 50 questions in the parts of the module, 4 fixed papers per module, new ones
// from the whole bank and papers on one part. The chapters that are not on the exam never come.
// Run: python3 -m http.server 8765 from the repo root, then: node finals.js [outdir]  (needs playwright)
const { chromium, devices } = require('playwright');
const { bank, check } = require('../finals_build.js'), F = require('../../finals.js');
const fs = require('fs'), path = require('path'), vm = require('vm');
const URL = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2] || '/tmp';
const STUB = `let cb,cur={uid:'T',name:'Tester',email:'t@example.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const sess = p => p.evaluate(() => JSON.parse(localStorage.getItem('efm2-sess')));
const PARTS = { anat3: 3, vf: 2, phy2: 2, sem1: 4, bioc: 1, hist: 2 };

/* ---------- 1. the papers ---------- */
const M = bank(), w = { window: { EFM2_FINALS: { SETS: {} } } };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../final-sets.js'), 'utf8'), w);
const SETS = w.window.EFM2_FINALS.SETS;
for (const mid of Object.keys(PARTS)) {
  const qs = M[mid].q, by = Object.fromEntries(qs.map(q => [q.id, q])), ch = F.chapters(mid), sets = SETS[mid] || [];
  ok(F.CFG[mid].length === PARTS[mid] && F.CFG[mid].reduce((t, p) => t + p.n, 0) === 50, `${mid}: ${PARTS[mid]} part(s), 50 questions`);
  const err = check(mid, sets, qs); ok(sets.length === 4 && !err.length, `${mid}: 4 fixed papers follow the rules ${err.slice(0, 3).join('; ')}`);
  const seen = new Set(sets.flatMap(s => s.ids.map(i => by[i].ch))), none = ch.filter(c => !seen.has(c));
  ok(!none.length, `${mid}: the 4 papers cover the ${ch.length} chapters ${none}`);
  const bad = []; for (let k = 0; k < 25; k++) bad.push(...check(mid, [F.draw(mid, qs)], qs));
  ok(!bad.length, `${mid}: 25 new papers follow the rules ${bad.slice(0, 3).join('; ')}`);
  // like the real papers: few patient cases, and the prof's mix of 1, 2 and 3 right options (25 papers together, 12 points of tolerance)
  const cs = [], mix = {}; for (let k = 0; k < 25; k++) { const s = F.draw(mid, qs); let at = 0;
    for (const [id, n] of s.parts) { const p = F.CFG[mid].find(x => x.id === id), l = s.ids.slice(at, at + n).map(i => by[i]), h = mix[id] = mix[id] || [0, 0, 0]; at += n;
      l.forEach(q => h[q.a.length - 1]++); const c = l.filter(q => q.cat === 'cas').length; if (c > p.cas) cs.push(`${id} ${c}`); } }
  ok(!cs.length, `${mid}: no more patient cases than the profs ${cs.slice(0, 3)}`);
  const off = F.CFG[mid].filter(p => p.r && p.r.some((x, i) => Math.abs(x - 100 * mix[p.id][i] / 25 / p.n) > 12)).map(p => `${p.id} ${mix[p.id].map(x => Math.round(100 * x / 25 / p.n)).join('/')} for ${p.r.join('/')}`);
  ok(!off.length, `${mid}: as many questions with 1, 2 and 3 right options as the profs ${off}`);
  // a chapter of the site is in the exam, or left out on purpose
  const known = { anat3: F.OFF.anat3, bioc: F.OFF.bioc, sem1: ['OLD', 'RX', 'CX'], phy2: ['X0'], vf: ['X', 'X1'], hist: [] }[mid];
  const lost = M[mid].chapters.map(c => c.id).filter(c => !ch.includes(c) && !known.includes(c));
  ok(!lost.length, `${mid}: no chapter forgotten ${lost}`);
}

(async () => {
  const b = await chromium.launch();
  for (const [dev, tag] of [['iPhone 13', 'phone'], [null, 'pc']]) {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? { ...devices[dev] } : { viewport: { width: 1280, height: 900 } }) });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    const go = async h => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(500); };
    const wide = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);

    /* ---------- 2. the links and the pages ---------- */
    await p.goto(URL + '#/'); await p.waitForTimeout(900);
    ok(await p.isVisible('.st-a a[href^="#/final/"]'), `${tag} home: a button to the next final`);
    await go('#/final');
    ok((await p.$$('.fxall .fxlk')).length === 6, `${tag} #/final lists the 6 modules`);
    ok(await wide() <= 0, `${tag} #/final fits the screen`);
    await p.screenshot({ path: `${OUT}/finals-${tag}-index.png`, fullPage: true });
    for (const mid of Object.keys(PARTS)) {
      await go('#/s3/' + mid);
      const link = await p.$(`#app a[href="#/final/${mid}"]`);
      await go('#/final/' + mid);
      const v = await p.evaluate(() => ({ sets: document.querySelectorAll('.fxsets [data-fx]').length, parts: document.querySelectorAll('.fxparts li').length, one: document.querySelectorAll('.fxone [data-fx]').length }));
      const want = PARTS[mid] > 1 ? PARTS[mid] : 0;
      ok(link && v.sets === 5 && v.parts === want && v.one === want && await wide() <= 0, `${tag} ${mid}: button on its page, 4 exams + a new one, ${want} parts, fits the screen ${JSON.stringify([!!link, v])}`);
      if (mid === 'anat3' || mid === 'bioc') await p.screenshot({ path: `${OUT}/finals-${tag}-${mid}.png`, fullPage: true });
    }

    /* ---------- 3. exam 1 of anatomy, from the preparation page to the result ---------- */
    await go('#/final/anat3');
    await p.click('[data-fx="1"]'); await p.waitForTimeout(400);
    const prep = await p.evaluate(() => ({ n: document.querySelectorAll('.fxprep li').length, t: document.querySelector('#app').innerText }));
    ok(prep.n === 3 && /1h|60 ?min|01:00/i.test(prep.t), `${tag} preparation page: 3 parts, one hour`);
    await p.screenshot({ path: `${OUT}/finals-${tag}-prep.png`, fullPage: true });
    await p.click('#evquit'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => location.hash) === '#/final/anat3' && !(await sess(p)), `${tag} Quit goes back to the exams, nothing started`);
    await p.click('[data-fx="1"]'); await p.waitForTimeout(300); await p.click('#evgo'); await p.waitForTimeout(400);
    let s = await sess(p); const first = s.ids;
    ok(first.join() === SETS.anat3[0].ids.join(), `${tag} exam 1 is always the same paper`);
    const lab = {};
    for (let i = 0; i < 50; i++) {
      if ([0, 16, 17, 32, 33, 49].includes(i)) lab[i] = await p.$eval('.fxpt', x => x.textContent);
      if (i === 17) await p.screenshot({ path: `${OUT}/finals-${tag}-question.png` });
      // the first 20 are answered right, the others are skipped
      if (i < 20) {
        const cur = await sess(p), id = cur.ids[cur.i], a = await p.evaluate(x => EFM2._t.q(x).a, id);
        for (const o of a) await p.click(`.opt[data-o="${cur.perm[id].indexOf(o)}"]`);
        await p.click('[data-val]');
      } else await p.click('[data-skip]');
      await p.waitForTimeout(60);
    }
    ok(/1 of 3 · Neuro/.test(lab[0]) && /1 of 3/.test(lab[16]) && /2 of 3 · ENT/.test(lab[17]) && /2 of 3/.test(lab[32]) && /3 of 3 · Maxillo/.test(lab[33]) && /3 of 3/.test(lab[49]), `${tag} each question names its part ${JSON.stringify(lab)}`);
    await p.waitForTimeout(500);
    let r = await p.evaluate(() => ({ rows: [...document.querySelectorAll('.fxr li b')].map(x => x.textContent), weak: document.querySelectorAll('.fxw li').length }));
    ok(r.rows.join('|') === '17 / 17|3 / 16|0 / 17' && r.weak > 0, `${tag} result part by part: ${r.rows.join(' · ')}, ${r.weak} chapters to work on`);
    ok(await wide() <= 0, `${tag} the result fits the screen`);
    await p.screenshot({ path: `${OUT}/finals-${tag}-result.png`, fullPage: true });
    await go('#/final/anat3');
    r = await p.evaluate(() => ({ one: document.querySelector('[data-fx="1"] .fxs').textContent, next: (document.querySelector('.fxset.next') || { dataset: {} }).dataset.fx, ex: JSON.parse(localStorage.getItem('efm2-v1')).ex.slice(-1)[0] }));
    ok(/Best 20 \/ 50/.test(r.one) && r.next === '2' && r.ex.fx === '1', `${tag} the mark is kept, exam 2 is next`);
    // a paper drawn again is a new paper: the mark of the old one stays written, and the paper is to take again
    if (SETS.anat3[0].at) {
      ok(r.ex.fv === SETS.anat3[0].at, `${tag} the mark says which version of the paper it is (${r.ex.fv})`);
      const old = v => p.evaluate(x => { const s = JSON.parse(localStorage.getItem('efm2-v1')), e = s.ex[s.ex.length - 1]; if (x) e.fv = x; else delete e.fv; localStorage.setItem('efm2-v1', JSON.stringify(s)); }, v);
      await old(''); await p.reload(); await p.waitForTimeout(1200);
      r = await p.evaluate(() => ({ one: document.querySelector('[data-fx="1"] .fxs').textContent, next: document.querySelector('.fxset.next').dataset.fx }));
      await p.screenshot({ path: `${OUT}/finals-${tag}-updated.png`, fullPage: true }); await old(SETS.anat3[0].at); await p.reload(); await p.waitForTimeout(1200);
      ok(/Not taken yet/.test(r.one) && /best 20 \/ 50 on the paper before the update/.test(r.one) && r.next === '1', `${tag} a mark of the old version: ${r.one}`);
    }

    /* ---------- 4. new exams, one part, free order ---------- */
    const start = async k => { await go('#/final/anat3'); await p.click(`[data-fx="${k}"]`); await p.waitForTimeout(300); await p.click('#evgo'); await p.waitForTimeout(300); return (await sess(p)).ids; };
    const n1 = await start('new'), n2 = await start('new'), same = (a, c) => a.filter(x => c.includes(x)).length;
    ok(n1.length === 50 && same(n1, first) <= 5, `${tag} new exam: ${same(n1, first)} question(s) of the exam just taken`);
    ok(same(n1, n2) < 30, `${tag} another new exam is another paper (${same(n1, n2)} in common)`);
    const one = await start('p-mx'), subs = await p.evaluate(l => [...new Set(l.map(x => EFM2._t.q(x).sub + (/^(F1|F2|F3|O[123]$)/.test(EFM2._t.q(x).ch) ? '!' : '')))].join(), one);
    ok(one.length === 50 && subs === 'mx', `${tag} one part only: 50 maxillofacial questions, no excluded chapter (${subs})`);
    await go('#/final/anat3');
    ok(await p.$('a.resume'), `${tag} an exam not finished can be continued`);
    await p.click('.fxopt label:nth-of-type(2)'); await p.waitForTimeout(200); await p.click('[data-fx="2"]'); await p.waitForTimeout(400);
    s = await sess(p);
    ok(!s.ev && s.ids.length === 50 && await p.$('[data-next]'), `${tag} free order: the classic exam`);
    ok(!errs.length, `${tag} no script error ${errs.slice(0, 3)}`);
    await ctx.close();
  }
  await b.close();
  console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
})();
