// The predicted marks (SAM, 21 Dec 2026): predict.js on simulated students whose real level is known, then the page #/mark,
// the home card, the CC mark, what a final exam training saves for the prediction, the account merge.
// Run: python3 -m http.server 8765 from the repo root, then: node predict.js [outdir]  (needs playwright)
const { chromium, devices } = require('playwright');
const { bank } = require('../finals_build.js'), F = require('../../finals.js'), P = require('../../predict.js');
const URL = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2] || '/tmp', DAY = 864e5, now = Date.now();
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const M = bank(), MODS = Object.keys(F.CFG);
let seed = 7; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const draw = p => { const x = rnd(); return x < p - .08 ? 1 : x < p + .08 ? .5 : 0; };

/* ---------- 1. simulated students ---------- */
// each chapter has a level (points per new question); a question done before is known three times out of four
function student(mid, sc) {
  const qs = M[mid].q, base = .35 + .5 * rnd(), ab = {}, st = {}, q = {}, ex = [], log = [];
  for (const p of F.CFG[mid]) { const pb = base + (rnd() - .5) * .2; for (const c in p.ch) { st[c] = rnd() < sc.start; ab[c] = st[c] ? Math.min(.95, Math.max(.1, pb + (rnd() - .5) * .35)) : .2; } }
  const ans = (x, t) => { const r = q[x.id] = q[x.id] || {}, v = draw(r.a ? Math.min(.97, ab[x.ch] + .75 * (1 - ab[x.ch])) : ab[x.ch]); if (!r.a) { r.f = v === 1 ? 1 : 0; if (v === .5) r.fp = .5; } r.a = (r.a || 0) + 1; r.p = v; r.l = v === 1 ? 1 : 0; r.t = t; log.push([t, x.id, r.l]); return v; };
  for (let k = 0; k < sc.reps; k++) for (const x of qs) if (st[x.ch] && F.isProf(x) && rnd() < .85) ans(x, now - (6 - k * 2) * DAY);
  for (const x of qs) if (st[x.ch] && !F.isProf(x) && rnd() < .2) ans(x, now - 3 * DAY);
  const by = Object.fromEntries(qs.map(x => [x.id, x]));
  for (let k = 0; k < sc.ex; k++) {
    const s = F.draw(mid, qs, { rnd }), t = now - (sc.ex - k) * DAY; let at = 0, tot = 0;
    const pt = s.parts.map(([id, n]) => { const o = [id, n, 0, 0, 0]; for (const i of s.ids.slice(at, at + n)) { const nw = !q[i], v = ans(by[i], t); o[2] += v; if (nw) { o[3]++; o[4] += v; } } at += n; tot += o[2]; return o; });
    ex.push({ mod: mid, t, n: 50, p: tot, fx: 'new', pt });
  }
  let e = 0; for (const p of F.CFG[mid]) { const tot = Object.values(p.ch).reduce((a, b) => a + b); for (const c in p.ch) { const pr = qs.filter(x => x.ch === c && F.isProf(x) && F.usable(x)), cv = pr.length ? P.REP[p.id] * pr.filter(x => q[x.id]).length / pr.length : 0; e += p.n / 50 * p.ch[c] / tot * (ab[c] + cv * .6 * (1 - ab[c])); } }
  let real = 0; for (let i = 0; i < 50; i++) real += draw(e);
  const ids = Object.keys(q);
  return { x: P.predict(mid, qs, { q, ex, log, now, learned: c => st[c], mem: () => .7 }), e: e * 20, real: real * .4, naive: ids.reduce((t, i) => t + q[i].p, 0) / ids.length * 20 };
}
for (const [name, sc] of [['half the chapters, no training', { start: .5, reps: 1, ex: 0 }], ['every question done 3 times, no training', { start: 1, reps: 3, ex: 0 }], ['3 trainings', { start: .9, reps: 2, ex: 3 }]]) {
  const l = []; for (const mid of MODS) for (let i = 0; i < 40; i++) { const s = student(mid, sc); if (s.x.ok) l.push(s); }
  const avg = f => l.reduce((t, s) => t + f(s), 0) / l.length, bias = avg(s => s.x.raw * 20 - s.e), err = avg(s => Math.abs(s.x.raw * 20 - s.e)), inn = avg(s => +(s.real >= s.x.lo && s.real <= s.x.hi));
  ok(Math.abs(bias) < .8 && err < 1.1 && inn > .78, `${name}: off by ${err.toFixed(2)} / 20 on average (bias ${bias.toFixed(2)}; the plain average of the answers: ${avg(s => s.naive - s.e).toFixed(2)}), real mark in the range ${(100 * inn).toFixed(0)} %`);
}

/* ---------- 2. rules ---------- */
const qs = M.anat3.q, all = (v, x = {}) => Object.fromEntries(qs.filter(q => F.chapters('anat3').includes(q.ch)).map(q => [q.id, Object.assign({ a: 1, f: v, p: v, l: v, t: now }, x)]));
const run = (q, ex = []) => P.predict('anat3', qs, { q, ex, log: [], now, learned: () => false });
ok(!run({}).ok && run({}).answers === 0, 'no answer: no mark');
ok(run(all(1)).mark >= 18.5 && run(all(0)).mark <= 1.5, `everything right ${run(all(1)).mark}, everything wrong ${run(all(0)).mark}`);
ok(run(all(0, { a: 3, p: 1, l: 1 })).mark < 5, 'questions missed first, then redone until right, do not lift the mark much (' + run(all(0, { a: 3, p: 1, l: 1 })).mark + ')');
const ex = (fx, p, d) => ({ mod: 'anat3', t: now - d * DAY, n: 50, p, fx });
ok(run({}, [ex('1', 30, 0)]).mark === run({}, [ex('1', 30, 0), ex('1', 50, -.01)]).mark, 'a fixed exam taken again does not count');
ok(run({}, [ex('p-eye', 45, 0)]).parts[3].p > .8 && run({}, [ex('p-eye', 45, 0)]).parts.slice(0, 3).every(x => x.p < .6), 'a training on one part tells about this part');
const cut = [Object.assign(ex('1', 40, 0), { pt: [['neuro', 17, 8, 17, 8], ['ent', 16, 8, 16, 8], ['mx', 17, 16, 17, 16]] })], both = l => run({}, l).parts.slice(2).every(x => x.p > .8);
ok(both(cut) && both([ex('p-mx', 45, 0)]), 'a paper taken before the maxillofacial part was cut in two still counts, for the face and for the eye');
ok(run(all(1), [ex('new', 20, 0)]).mark < run(all(1)).mark - 4, 'a recent training leads over the QCM');
ok(P.need(12, 10) === 9.5 && P.need(20, 10) === 7.5 && Math.abs(P.total(15, 10) - 11) < 1e-9, 'CC 20 %, final 80 %');
if (MODS.some(m => !F.CFG[m].every(p => p.id in P.REP))) ok(false, 'a part without its share of repeated questions');

/* ---------- 3. the site ---------- */
const seeded = () => {   // Anatomy and Semiology well worked, First Aid and VF a bit, History nothing
  const q = {}, log = []; seed = 3;
  for (const [mid, share, lv] of [['anat3', .6, .8], ['sem1', .5, .62], ['vf', .3, .7], ['phy2', .25, .6], ['bioc', .35, .7]]) for (const x of M[mid].q) {
    if (rnd() > share || (mid === 'phy2' && /^M/.test(x.ch))) continue;
    const v = draw(lv), t = now - rnd() * 8 * DAY; q[x.id] = { a: 1, c: v === 1 ? 1 : 0, l: v === 1 ? 1 : 0, f: v === 1 ? 1 : 0, p: v, t, k: v === 1 ? 1 : 0 }; log.push([t, x.id, v === 1 ? 1 : 0]);
  }
  return { q, log: log.sort((a, b) => a[0] - b[0]), pref: {}, ex: [{ mod: 'anat3', t: now - DAY, n: 50, ok: 34, p: 36.5, title: 'Exam · Final exam 1 · Anatomy 3', fx: '1' }] };
};
const STUB = `let cur={uid:'T',name:'Tester',email:'t@example.com'};window.EFM2Account={init(c,f){setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(window.__cloud||null)},save(){return Promise.resolve()}};`;
async function site(b, dev, theme) {
  const tag = (dev ? 'phone' : 'pc') + (theme === 'dark' ? ' dark' : ''), f = tag.replace(' ', '-');
  const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? devices[dev] : { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 }) });
  await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const p = await ctx.newPage(), errs = [], got = []; p.on('pageerror', e => errs.push(e.message)); p.on('request', r => { if (/data\/ai-/.test(r.url())) got.push(r.url()); });
  const go = async h => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(700); };
  const wide = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await p.goto(URL + '#/'); await p.evaluate(t => localStorage.setItem('efm2-theme', t), theme); await p.waitForTimeout(1700);
  await go('#/stats'); ok(!got.length && /your likely mark/.test(await p.textContent('#mkhome')), `${tag} nothing answered: the card of the Progress page says what to do, no extra file loaded`);
  await go('#/mark'); await p.waitForSelector('.mk'); ok((await p.$$('.mk0')).length === 6, `${tag} nothing answered: no mark invented`);
  await go('#/stats');
  await p.evaluate(s => { localStorage.setItem('efm2-v1', s); localStorage.removeItem('efm2-mark'); }, JSON.stringify(seeded())); await p.reload();
  await p.waitForFunction(() => document.querySelectorAll('#mkhome .mkm').length === 5, null, { timeout: 9000 }).catch(() => { });
  const home = await p.$$eval('#mkhome li', l => l.map(x => x.innerText.replace(/\s+/g, ' ')));
  ok(home.length === 6 && home.filter(x => /\/ 20/.test(x)).length === 5 && /not enough/.test(home[5]) && await wide() <= 0, `${tag} Progress: 5 marks, History not enough answers (${home.join(' | ')})`);
  await (await p.$('#mkhome')).screenshot({ path: `${OUT}/predict-${f}-home.png` });
  await p.click('#mkhome .mkh-t a'); await p.waitForTimeout(700);
  const pg = await p.$$eval('.mk', l => l.map(x => (x.querySelector('.mk-v b') || {}).textContent || '-'));
  ok(pg.length === 6 && home.slice(0, 5).every((x, i) => x.includes(pg[i] + ' / 20')) && await wide() <= 0, `${tag} the page shows the same marks (${pg.join(', ')})`);
  // the CC mark, comma accepted, kept after a reload
  await p.fill('[data-cc="anat3"]', '15,5'); const t1 = await p.textContent('[data-ccr="anat3"]');
  ok(/Module mark: about [\d.]+ \/ 20/.test(t1) && /You need 8\.7 \/ 20/.test(t1), `${tag} CC 15,5: ${t1}`);
  await p.fill('[data-cc="sem1"]', '45'); ok(/between 0 and 20/.test(await p.textContent('[data-ccr="sem1"]')) && await p.evaluate(() => !(JSON.parse(localStorage.getItem('efm2-v1')).cc || {}).sem1), `${tag} CC 45 refused`);
  await p.reload(); await p.waitForTimeout(1500);
  ok(await p.inputValue('[data-cc="anat3"]') === '15.5', `${tag} the CC mark is kept`);
  await p.click('.fxhow summary'); await p.screenshot({ path: `${OUT}/predict-${f}.png`, fullPage: true });
  await p.click(dev ? '#sidebtn' : '#side [data-fly="tools"]'); await p.waitForTimeout(300); ok(await p.$('.lnav a[href="#/mark"]'), `${tag} link in the menu`);
  // a training saves its parts, with the questions never done apart, and moves the mark
  await go('#/final/sem1'); const m0 = await p.textContent('.mkln b');
  await p.click('[data-fx="new"]'); await p.waitForTimeout(300); await p.click('#evgo'); await p.waitForTimeout(300);
  const nw = await p.evaluate(() => { const q = JSON.parse(localStorage.getItem('efm2-v1')).q; return JSON.parse(localStorage.getItem('efm2-sess')).ids.filter(i => !q[i]).length; });
  for (let i = 0; i < 50; i++) {
    if (i < 12) { const c = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('efm2-sess')), id = s.ids[s.i]; return EFM2._t.q(id).a.map(o => s.perm[id].indexOf(o)); }); for (const d of c) await p.click(`.opt[data-o="${d}"]`); await p.click('[data-val]'); } else await p.click('[data-skip]');
    await p.waitForTimeout(25);
  }
  await p.waitForTimeout(500);
  const e = await p.evaluate(() => JSON.parse(localStorage.getItem('efm2-v1')).ex.slice(-1)[0]), S = k => e.pt.reduce((t, x) => t + x[k], 0);
  ok(e.pt.length === 4 && S(1) === 50 && S(2) === e.p && e.p === 12 && S(3) === nw, `${tag} the training is kept part by part (${JSON.stringify(e.pt)}, ${nw} new)`);
  const m1 = await p.textContent('.fxres .mkln b'); ok(parseFloat(m1) < parseFloat(m0), `${tag} a bad training lowers the mark: ${m0} → ${m1}`);
  if (!dev && theme === 'light') {
    // another device: its CC mark arrives, the newest one wins
    await p.addInitScript(() => { window.__cloud = { J: JSON.stringify({ q: {}, ex: [], cc: { bioc: { v: 13, t: 5 }, anat3: { v: 2, t: 5 } } }) }; });
    await p.goto(URL + '#/mark'); await p.reload(); await p.waitForTimeout(1800);
    ok(await p.inputValue('[data-cc="bioc"]') === '13' && await p.inputValue('[data-cc="anat3"]') === '15.5', 'account: CC marks merged, the newest wins');
    await p.goto(URL + '#/stats'); await p.waitForTimeout(700); await p.click('#reset'); await p.click('#reset'); await p.waitForTimeout(300); await go('#/mark');
    ok((await p.$$('.mk0')).length === 6 && await p.inputValue('[data-cc="anat3"]') === '15.5', 'reset: the marks go, the CC marks stay');
  }
  ok(!errs.length, `${tag} no script error ${errs.slice(0, 3)}`);
  await ctx.close();
}
(async () => {
  const b = await chromium.launch();
  await Promise.all([site(b, null, 'light'), site(b, 'iPhone 13', 'light'), site(b, 'iPhone 13', 'dark')]);
  await b.close();
  console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
})();
