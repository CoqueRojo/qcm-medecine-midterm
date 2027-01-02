// "The mark I need" (SAM, 2 Jan 2027, in place of the predicted marks): the rules of SAM (20 / 80, average of the submodules 10 or more, under 7 in
// one of them = resit) checked against a count of every possible result,
// then the pages #/need and #/need/<module>, the links of the other pages, the marks kept and merged. The marks here are invented.
// Run: python3 -m http.server 8765 from the repo root, then: node need.js [outdir]  (needs playwright)
const { chromium, devices } = require('playwright');
global.window = {}; require('../../need.js'); const F = window.EFM2_FINALS = require('../../finals.js'), P = window.EFM2NEED._t;
const URL = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2] || '/tmp';
let fails = 0; const ok = (c, m, x) => { if (!c) fails++; console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' -> ' + JSON.stringify(x))); };

/* ---------- 1. the rules, against every possible result ---------- */
{ const bad = [], k = { n: 0 }, mk = (m, q, n) => .2 * m + 16 * q / n;   // the rules written again here, apart from need.js
  for (const [mid, n] of [['sem1', [25, 25]], ['phy2', [25, 25]], ['vf', [30, 20]]]) for (let a = 0; a <= 20; a += 2.5) for (let b = 0; b <= 20; b += 2.5) for (const g of [10, 12, 14, 16, 18]) {
    const G = P.groups(mid, [a, b]), s = P.solve(G, g); k.n++; let any = false; const pass = (x, y) => mk(a, x, n[0]) >= 7 - 1e-9 && mk(b, y, n[1]) >= 7 - 1e-9 && (mk(a, x, n[0]) + mk(b, y, n[1])) / 2 >= g - 1e-9;
    for (let x = 0; x <= n[0]; x++) for (let y = 0; y <= n[1]; y++) if (pass(x, y)) any = true;
    if (!any !== !s) bad.push([mid, a, b, g, 'possible?']); if (s && (!pass(...s) || s[0] && pass(s[0] - 1, s[1]) || s[1] && pass(s[0], s[1] - 1) || Math.abs(s[0] / n[0] - s[1] / n[1]) > .08)) bad.push([mid, a, b, g, s]);
  }
  for (const mid of ['anat3', 'bioc', 'hist']) for (let m = 0; m <= 20; m += .25) for (const g of [10, 12, 14, 16, 18]) { k.n++; const s = P.solve(P.groups(mid, mid === 'anat3' ? [m, m] : [m]), g); let q = 0; while (q <= 50 && mk(m, q, 50) < g - 1e-9) q++; if (q > 50 ? s : !s || s[0] !== q) bad.push([mid, m, g, s, q]); }
  ok(!bad.length, `the right answers given pass, one less does not, at the same level everywhere (${k.n} cases)`, bad.slice(0, 5));
  const G = P.groups('sem1', [10, 10]), S = (a, b) => [P.subMark(G[0], a), P.subMark(G[1], b), P.total(G, [a, b]), P.under(G, [a, b]).length];
  ok(Math.abs(P.subMark({ m: 10, n: 25 }, 12.5) - 10) < 1e-9, 'by hand: 10 at the midterm and 10 at the final give 10');
  ok(P.floor(G[0]) === 8 && P.under(G, [7, 25]).length === 1 && S(7, 25)[2] > 10, 'by hand: 7 right out of 25 is under 7, the resit, even with a good average', S(7, 25));
  ok(P.floor({ m: 7, n: 20 }) === 7 && !P.under([{ m: 7, n: 20 }], [7]).length === (1.4 + 5.6 >= 7 - 1e-9), '7 exactly is enough');
  const a = P.plan(G, 10, { res: 2, car: 7 }); ok(a.ok && a.qs[0] === 9 && a.qs[1] === 16 && a.q.res === 2, 'a weak submodule above 7: the other one makes up for it', a);
  const b = P.plan(G, 10, { res: 2, car: 3 }); ok(!b.ok && P.under(G, b.qs).length === 1, 'a submodule under 7: nothing makes up for it', b);
  const c = P.plan(G, 10, { res: 0 }); ok(c.ok && c.q.car >= 8 && c.qs[0] >= 8, 'a part at 0: its submodule still reaches 7', c);
  const A = P.groups('anat3', [10, 10]), d = P.plan(A, 10, { ent: 0 }); ok(d.ok && d.qs[0] === 25 && d.q.ent === 0, 'Anatomy 3, one mark: no lowest mark in a part', d);
  ok(Object.keys(F.CFG).every(m => P.SUB[m].flatMap(g => g.parts).join() === F.CFG[m].map(p => p.id).join()), 'every part of a final is in one submodule');
}

/* ---------- 2. the site ---------- */
const STUB = `window.EFM2Account={init(c,f){setTimeout(()=>f({uid:'T',name:'Tester',email:'t@example.com'}),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(window.__cloud||null)},save(){return Promise.resolve()}};`;
async function site(b, dev, theme) {
  const tag = (dev ? 'phone' : 'pc') + (theme === 'dark' ? ' dark' : ''), f = tag.replace(' ', '-');
  const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? devices[dev] : { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 }) });
  await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await ctx.addInitScript(T => { const R = Date.now(), now = Date.now.bind(Date); Date.now = () => T + (now() - R); }, Date.parse('2027-01-02T20:00:00+01:00'));
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  const go = async h => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(600); }, T = async s => (await p.textContent(s)).replace(/\s+/g, ' ').trim();
  const wide = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth), S = () => p.evaluate(() => JSON.parse(localStorage.getItem('efm2-v1')));
  await p.goto(URL + '#/'); await p.evaluate(t => localStorage.setItem('efm2-theme', t), theme); await p.reload(); await p.waitForTimeout(1500);
  ok(/The mark I need/.test(await T('.st-p')) && !/redicted/.test(await T('body')), `${tag} home: the link, no predicted mark`);
  await go('#/need'); ok((await p.$$('[data-row]')).length === 6 && (await p.$$('.nd-none')).length === 6 && (await p.$$('[data-nd]')).length === 10, `${tag} six modules, ten midterm marks to type, nothing invented`);
  await p.fill('[data-nd=bioc]', '12,5'); let r = await T('[data-row=bioc]'); ok(/answers24 \/ 50/.test(r) && /Final9\.4 \/ 20/.test(r) && /miss26/.test(r), `${tag} 12,5 in Biochemistry`, r);
  await p.fill('#nd-sem1-0', '9'); r = await T('[data-row=sem1]'); ok(/23 to 29 right/.test(r), `${tag} one mark of two: between two numbers`, r);
  await p.fill('#nd-sem1-1', '13'); r = await T('[data-row=sem1]'); ok(/answers25 \/ 50/.test(r) && /Never below9 \/ 25 Cardio, Respiratory7 \/ 25 Endocrine, Digestive/.test(r), `${tag} the two marks: 25 right, and the lowest in each submodule`, r);
  await p.fill('#nd-hist-0', '45'); ok(/45 is above 20/.test(await T('#nde-hist')) && !((await S()).cc || {}).hist, `${tag} 45 refused`);
  await p.fill('#nd-hist-0', ''); ok(await T('#nde-hist') === '', `${tag} the message goes away`);
  await p.click('[data-goal="18"]'); r = await T('[data-row=sem1]'); ok(/answers50|Out of reach/.test(r), `${tag} 18 wanted`, r); ok(await wide() <= 0, `${tag} nothing wider than the screen`);
  await p.click('[data-goal="12"]'); await p.screenshot({ path: `${OUT}/need-${f}.png`, fullPage: true }); await p.click('[data-goal="10"]');
  await p.reload(); await p.waitForTimeout(1500); ok(await p.inputValue('[data-nd=bioc]') === '12.5' && await p.inputValue('#nd-sem1-1') === '13' && (await S()).cc.sem1.v === 11, `${tag} the marks are kept`);
  // one module
  await p.click('[data-row=sem1]  th .btn'); await p.waitForTimeout(600);
  ok(await T('.nd-q b') === '25' && (await p.$$('.nd-g li')).length === 2 && /Under 9 right answers: the resit/.test(await T('.nd-g')), `${tag} Semiology: 25 right, two submodules, the lowest in each`, await T('.nd-top'));
  const part = () => p.$$eval('[data-part]', l => l.map(i => +i.value)), sum = l => l.reduce((a, b) => a + b), put = (s, x) => p.$eval(s, (i, x) => { i.value = x; i.dispatchEvent(new Event('input', { bubbles: true })); }, x), set = (id, x) => put(`[data-part=${id}]`, x);
  let v = await part(); ok(v.length === 4 && sum(v) === 25, `${tag} four parts, 25 in all`, v);
  await set('res', 2); v = await part(); ok(v[0] === 2 && sum(v) === 25 && v[0] + v[1] >= 9 && /make up for it/.test(await T('#ndps')), `${tag} 2 in Respiratory: the others go up, the submodule stays above 7`, [v, await T('#ndps')]);
  await p.screenshot({ path: `${OUT}/need-${f}-sem1.png`, fullPage: true });
  await set('car', 5); ok(/Cardio, Respiratory stays under 7: the resit/.test(await T('#ndps')) && /resit/.test(await T('[data-g="0"]')), `${tag} 7 right out of 25: the resit`, [await T('#ndps'), await T('[data-g="0"]')]);
  await p.click('[data-even]'); ok(sum(await part()) === 25 && /same level/.test(await T('#ndps')), `${tag} back to the same level everywhere`);
  await put('[data-try="0"]', 8); await put('[data-try="1"]', 25); ok(/^Resit: Cardio, Respiratory is under 7\. The average of 12\.\d+ does not save it/.test(await T('#ndts')), `${tag} a good average does not save a submodule under 7`, await T('#ndts'));
  await put('[data-try="0"]', 9); await put('[data-try="1"]', 15); ok(/^Not passed: 9\.88/.test(await T('#ndts')), `${tag} 24 right: not passed`, await T('#ndts'));
  await put('[data-try="1"]', 16); ok(/^Passed with 10\.2/.test(await T('#ndts')), `${tag} 25 right: passed`, await T('#ndts'));
  ok(await wide() <= 0, `${tag} module: nothing wider than the screen`);
  await go('#/need/bioc'); ok(!(await p.$('[data-part]')) && !(await p.$('.nd-g')) && await T('.nd-q b') === '24', `${tag} one mark only: no submodule, no part`);
  await go('#/need/anat3'); await p.fill('#nd-anat3-0', '14'); await p.fill('#nd-anat3-1', '10'); ok((await part()).length === 4 && !(await p.$('.nd-g')) && !/resit/i.test(await T('#ndb')), `${tag} Anatomy 3: one mark, four parts that make up for each other`);
  // the other pages
  await go('#/mark/bioc'); ok(/#\/need\/bioc$/.test(p.url()), `${tag} the old address opens the new page`);
  await go('#/stats'); ok((await p.$$('#ndhome li')).length === 6 && /24 \/ 50/.test(await T('#ndhome')), `${tag} Progress: the card`);
  await go('#/final/bioc'); ok(/24 \/ 50/.test(await T('.ndln')), `${tag} Final exams: the line`, await T('.ndln'));
  await go('#/s3/sem1'); ok(/To pass 25 \/ 50/.test(await T('.mp-p')), `${tag} the module: the link`, await T('.mp-p'));
  await p.click(dev ? '#sidebtn' : '#side [data-fly="tools"]'); await p.waitForTimeout(300); if (dev) { await p.click('#side [data-fly="tools"]'); await p.waitForTimeout(300); } ok(await p.$('.lnav a[href="#/need"]') && !(await p.$('.lnav a[href="#/mark"]')), `${tag} in the menu, in place of the predicted marks`); await p.keyboard.press('Escape');
  // a whole paper: what it gives against what is needed, and its parts on the page
  await go('#/final/sem1'); await p.click('[data-fx="new"]'); await p.waitForTimeout(300); await p.click('#evgo'); await p.waitForTimeout(300);
  for (let i = 0; i < 6; i++) for (const d of await p.evaluate(k => { const s = JSON.parse(localStorage.getItem('efm2-sess')), id = s.ids[k]; return EFM2._t.q(id).a.map(o => s.perm[id].indexOf(o)); }, i)) await p.click(`#evq${i} .opt[data-o="${d}"]`);
  await p.click('[data-submit]'); await p.waitForTimeout(100); await p.click('[data-submit]'); await p.waitForTimeout(500);
  ok(/the resit: under 7 in a submodule/.test(await T('.fxres .ndln')), `${tag} the result of a paper, by the rules`, await T('.fxres .ndln'));
  await go('#/need/sem1'); await p.click('[data-last]'); v = await part(); ok(v[0] === 6 && sum(v) === 6, `${tag} the parts of the last paper`, v);
  if (!dev) {
    await p.addInitScript(() => { window.__cloud = { J: JSON.stringify({ q: {}, ex: [], cc: { phy2: { v: 11, t: 5 }, bioc: { v: 2, t: 5 } } }) }; }); await p.goto(URL + '#/need/phy2'); await p.reload(); await p.waitForTimeout(1800);
    ok(/average you typed before is 11/.test(await T('.nd-s')) && await T('.nd-q b') === '25', 'an average typed before today still counts', await T('#ndb')); await go('#/need'); ok(await p.inputValue('[data-nd=bioc]') === '12.5', 'account: the mark typed last wins');
  }
  ok(!errs.length, `${tag} no script error`, errs); await ctx.close();
}
(async () => {
  const b = await chromium.launch(); await Promise.all([site(b, null, 'light'), site(b, 'iPhone 13', 'light'), site(b, 'iPhone 13', 'dark')]); await b.close();
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL ' + e.message); process.exit(1); });
