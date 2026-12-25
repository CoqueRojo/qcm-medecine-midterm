// The plan of the day ("Today" card on the home page) and "Treat next" (Progress page).
// Run: python3 -m http.server 8765 from the repo root, then: node plan.js [shots dir]  (needs playwright)
const { chromium, devices } = require('playwright');
const SHOTS = process.argv[2] || '/tmp';
const URL = 'http://localhost:8765/efm2/index.html';
let STORE = {};
const FAKE = `window.EFM2Account={init(c,onUser){setTimeout(()=>onUser({uid:'u1',name:'Sam',email:'sam@example.com',photo:''}),30)},signIn(){},signOut(){},
 async load(uid){return await window.__load(uid)}, async save(uid,d){await window.__save(uid,JSON.parse(JSON.stringify(d)))}};`;
const results = []; const check = (n, ok, i) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n, i === undefined ? '' : i); };
const errs = [];
const OLD = ['sem1/OLD', 'sem1/RX', 'phy2/X0'];
// a device whose clock reads `when` (it keeps ticking from there)
async function device(b, name, when, dev) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? { ...devices[dev] } : { viewport: { width: 1440, height: 900 } }) });
  await ctx.exposeFunction('__load', uid => STORE[uid] || null);
  await ctx.exposeFunction('__save', (uid, d) => { STORE[uid] = d; });
  await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={projectId:"x"};' }));
  await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
  await ctx.route('**fonts.g**', r => r.abort()); await ctx.route('**youtube**', r => r.abort());
  await ctx.addInitScript(T => { const R = Date.now(), now = Date.now.bind(Date); Date.now = () => T + (now() - R); }, Date.parse(when));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message));
  return p;
}
const rows = p => p.$$eval('#today .dp-l li', l => l.map(x => ({ code: x.querySelector('.code').textContent, mod: x.querySelector('.tt span:last-child').textContent.split(' · ')[0], n: x.querySelector('.dp-n').textContent, fin: !!x.querySelector('.finb') })));
const head = p => p.textContent('#today h2').catch(() => '');
const plan = () => STORE.u1 && JSON.parse(STORE.u1.J).plan;
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

(async () => {
  const b = await chromium.launch();
  // ---- 1. a new account on 17 Dec: a plan across the modules ----
  const pc = await device(b, 'PC', '2026-12-17T09:00:00+01:00');
  await pc.goto(URL + '#/stats'); await pc.waitForTimeout(1500);
  const r1 = await rows(pc), h1 = await head(pc);
  console.log('  17 Dec plan:', h1, '|', r1.map(r => r.mod + ' ' + r.code + ' ' + r.n).join(', '));
  const tot1 = +/(\d+) questions/.exec(h1)[1];
  check('17 Dec: Today card on the Progress page', r1.length >= 3 && tot1 > 0 && /questions in \d+ chapter/.test(h1), h1);
  check('17 Dec: the 6 modules with an exam ahead get a share (History too: real questions since 25 Dec)', new Set(r1.map(r => r.mod)).size === 6, [...new Set(r1.map(r => r.mod))].join(', '));
  check('17 Dec: the total is the sum of the rows', tot1 === r1.reduce((a, r) => a + +/(\d+) q/.exec(r.n)[1], 0));
  const allNeeds = await pc.evaluate(() => EFM2._t.needs());
  check('no chapter of a former prof (Semiology RX, CX, OLD; Physiology X0)', !allNeeds.some(x => ['sem1/OLD', 'sem1/RX', 'sem1/CX', 'phy2/X0'].includes(x.m + '/' + x.c)) && allNeeds.length > 100, allNeeds.length);
  const a3 = r1.filter(r => r.mod === 'Anatomy 3');
  check('Anatomy 3: chapters on the final come first', a3.length && a3[0].fin, a3.map(r => r.code + (r.fin ? '*' : '')).join(' '));
  check('the plan is saved with the account', plan() && plan().d === '2026-12-17' && plan().items.length === r1.length);
  await pc.screenshot({ path: `${SHOTS}/plan-pc.png` });
  const shotTop = await pc.$('#today'); if (shotTop) await shotTop.screenshot({ path: `${SHOTS}/plan-card-pc.png` });

  // ---- 2. start the first chapter: the session has its questions; answering moves the count, not the goal ----
  await pc.click('#today [data-plan="0"]'); await pc.waitForTimeout(600);
  const meta = await pc.textContent('.qmeta').catch(() => ''), total = await pc.evaluate(() => JSON.parse(localStorage.getItem('efm2-sess')).ids.length);
  check('Start opens the first planned chapter', meta.includes(r1[0].code) && total === +/(\d+) q/.exec(r1[0].n)[1], meta.slice(0, 60) + ' / ' + total);
  for (let i = 0; i < 3; i++) { await pc.click('.opt >> nth=0'); await pc.click('[data-check]'); await pc.waitForTimeout(120); const nx = await pc.$('[data-next]'); if (nx) { await nx.click(); await pc.waitForTimeout(120); } }
  await pc.evaluate(() => location.hash = '#/stats'); await pc.waitForTimeout(700);
  const r2 = await rows(pc), h2 = await head(pc), s2 = await pc.textContent('#today .dp-s');
  check('after 3 answers: the row reads 3/n', r2[0].n.startsWith('3/'), r2[0].n);
  check('after 3 answers: the goal did not move', h2 === h1 && /3 done/.test(s2), h2 + ' · ' + s2);
  await pc.waitForTimeout(1800);

  // ---- 3. another device the same day: the same plan ----
  const tab = await device(b, 'iPad', '2026-12-17T15:00:00+01:00', 'iPad (gen 7)');
  await tab.goto(URL + '#/stats'); await tab.waitForTimeout(1600);
  const r3 = await rows(tab);
  check('iPad, same day: same plan as the PC', JSON.stringify(r3.map(r => r.code)) === JSON.stringify(r1.map(r => r.code)) && r3[0].n.startsWith('3/'), r3.map(r => r.code + ' ' + r.n).join(', '));
  check('iPad: nothing wider than the screen', (await wide(tab)) <= 0);
  await tab.screenshot({ path: `${SHOTS}/plan-ipad.png` });

  // ---- 4. the next morning: a new plan ----
  const pc2 = await device(b, 'PC next day', '2026-12-18T08:00:00+01:00');
  await pc2.goto(URL + '#/stats'); await pc2.waitForTimeout(1600);
  check('next morning: a new plan for 18 Dec', plan().d === '2026-12-18' && (await rows(pc2)).length > 0, plan().d);

  // ---- 5. the day before Anatomy 3: every Anatomy 3 chapter not in memory is in the plan ----
  STORE = {};
  const ph = await device(b, 'iPhone', '2027-01-03T09:00:00+01:00', 'iPhone 13');
  await ph.goto(URL + '#/stats'); await ph.waitForTimeout(1600);
  const r5 = await rows(ph), a35 = r5.filter(r => r.mod === 'Anatomy 3');
  const nA3 = await ph.evaluate(() => EFM2._t.needs().filter(x => x.m === 'anat3' && x.need >= .5).length);
  check('3 Jan: Anatomy 3 takes the whole of what is left (every chapter with prof questions)', a35.length > 20 && a35.length === nA3, a35.length + ' of ' + nA3 + ' chapters');
  check('iPhone: nothing wider than the screen', (await wide(ph)) <= 0);
  await ph.screenshot({ path: `${SHOTS}/plan-iphone.png` });
  const card = await ph.$('#today'); if (card) await card.screenshot({ path: `${SHOTS}/plan-card-iphone.png` });
  // after the Anatomy 3 exam (4 Jan, 14:00): no more Anatomy 3
  const ph2 = await device(b, 'iPhone 4 Jan', '2027-01-04T14:00:00+01:00', 'iPhone 13');
  STORE = {}; await ph2.goto(URL + '#/stats'); await ph2.waitForTimeout(1600);
  const r6 = await rows(ph2);
  check('4 Jan after the exam: Anatomy 3 left out, Vital Functions first', !r6.some(r => r.mod === 'Anatomy 3') && r6[0].mod === 'Vital F. & FA', r6.slice(0, 3).map(r => r.mod + ' ' + r.code).join(', '));

  // ---- 6. Treat next (Progress): same rules ----
  await pc.evaluate(() => location.hash = '#/stats'); await pc.waitForTimeout(700);
  const tri = await pc.$$eval('.tri li .code', l => l.map(x => x.textContent));
  check('Treat next: no chapter of a former prof', tri.length && !tri.some(c => ['OLD', 'RX', 'CX', 'X0'].includes(c)), tri.join(' '));
  const triFin = await pc.$$eval('.tri li', l => l.filter(x => x.querySelector('.tt span').textContent.startsWith('Anatomy 3')).map(x => x.querySelector('.code').textContent));
  check('Treat next: Anatomy 3 final chapters ranked first in Anatomy 3', !triFin.length || ['F4', 'F5a', 'F5b', 'O4', 'O5', 'O6'].includes(triFin[0]), triFin.join(' '));
  await pc.screenshot({ path: `${SHOTS}/plan-treat-next.png` });
  check('no page error', !errs.length, errs.join(' | '));
  await b.close();
  console.log(results.every(Boolean) ? 'ALL PASS' : 'SOME FAIL'); process.exit(results.every(Boolean) ? 0 : 1);
})();
