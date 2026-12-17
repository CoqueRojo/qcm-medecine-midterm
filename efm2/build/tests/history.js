// Progress page: revision time (active time per day and per module, every device), the curve of right answers, every mock exam.
// Run: python3 -m http.server 8765 from the repo root, then: node history.js [shots dir]  (needs playwright)
const { chromium, devices } = require('playwright');
const SHOTS = process.argv[2] || '/tmp';
const URL = 'http://localhost:8765/efm2/index.html';
let STORE = {};
const FAKE = `window.EFM2Account={init(c,onUser){setTimeout(()=>onUser({uid:'u1',name:'Sam',email:'sam@example.com',photo:''}),30)},signIn(){},signOut(){},
 async load(uid){return await window.__load(uid)}, async save(uid,d){await window.__save(uid,JSON.parse(JSON.stringify(d)))}};`;
const results = []; const check = (n, ok, i) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n, i === undefined ? '' : i); };
const errs = [];
const NOW = '2026-12-17T18:00:00+01:00', T0 = Date.parse(NOW), D = 864e5;
async function device(b, name, dev) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? { ...devices[dev] } : { viewport: { width: 1440, height: 900 } }) });
  await ctx.exposeFunction('__load', uid => STORE[uid] || null);
  await ctx.exposeFunction('__save', (uid, d) => { STORE[uid] = d; });
  await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={projectId:"x"};' }));
  await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
  await ctx.route('**fonts.g**', r => r.abort()); await ctx.route('**youtube**', r => r.abort());
  // the clock reads 17 Dec 18:00 and keeps ticking; window.__off moves it forward
  await ctx.addInitScript(T => { const R = Date.now(), now = Date.now.bind(Date); Date.now = () => T + (now() - R) + (window.__off || 0); }, T0);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message));
  return p;
}
const hash = (p, h) => p.evaluate(x => location.hash = x, h);
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const tmOf = () => STORE.u1 ? JSON.parse(STORE.u1.J).tm || {} : {};
const day = t => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Africa/Casablanca' });

(async () => {
  const b = await chromium.launch();
  // an account with 10 days of history: another device's time, answers and 3 mock exams
  const ids = ['a3000', 'a3001', 'a3002', 'a3003', 'a3004', 'a3005', 'a3006', 'a3007'];
  const log = [], tm = { other: {} };
  for (let k = 9; k >= 1; k--) { const t = T0 - k * D; tm.other[day(t)] = { anat3: 1800 + k * 60, vf: k % 2 ? 900 : 0 };
    ids.forEach((id, i) => log.push([t + i * 1000, id, i < 3 + (9 - k) / 2 ? 1 : 0])); }
  const ex = [{ mod: 'anat3', t: T0 - 5 * D, n: 20, ok: 11, p: 12.5, title: 'Exam · Anatomy 3 · Neuroanatomy' }, { mod: 'vf', t: T0 - 3 * D, n: 10, ok: 7, p: 7.5, title: 'Exam · Vital Functions' }, { mod: 'anat3', t: T0 - 1 * D, n: 40, ok: 30, p: 31, title: 'Exam · Anatomy 3 · ENT' }];
  STORE = { u1: { app: 'efm2', v: 3, J: JSON.stringify({ q: {}, ex, pref: {}, log, tm }), X: 'null', t: 1 } };

  // ---- 1. time counts while the page is used, in the module of the page ----
  const pc = await device(b, 'PC');
  await pc.goto(URL + '#/s3/anat3/neuro/exam'); await pc.waitForTimeout(1500);
  for (let i = 0; i < 4; i++) { await pc.mouse.click(5, 300); await pc.evaluate(() => EFM2._t.tick()); }
  await hash(pc, '#/s3/bioc/bc/exam'); await pc.waitForTimeout(300);
  for (let i = 0; i < 2; i++) { await pc.mouse.click(5, 300); await pc.evaluate(() => EFM2._t.tick()); }
  // idle for 2 minutes: nothing more
  await pc.evaluate(() => { window.__off = 120e3; EFM2._t.tick(); EFM2._t.tick(); });
  await pc.evaluate(() => { window.__off = 0; });
  const mine = await pc.evaluate(() => { const S = JSON.parse(localStorage.getItem('efm2-v1')), d = localStorage.getItem('efm2-dev'); return S.tm[d]; });
  const today = day(T0);
  check('active time: 60 s in Anatomy 3, 30 s in Biochemistry, nothing while idle', mine && mine[today] && mine[today].anat3 === 60 && mine[today].bioc === 30, JSON.stringify(mine));

  // ---- 2. the Progress page ----
  await hash(pc, '#/stats'); await pc.waitForTimeout(800);
  const k = await pc.$$eval('.hx-k > div', l => l.map(x => x.textContent.replace(/\s+/g, ' ').trim()));
  // other device: last 7 days = k 1..6 → anat3 (1800+60k) + vf (900 on odd k) ; today 90 s here
  let week = 90; for (let j = 1; j <= 6; j++) week += 1800 + j * 60 + (j % 2 ? 900 : 0);
  const hm = sec => { const m = Math.round(sec / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0'); };
  check('tiles: today, last 7 days (both devices), since the start', k[0].startsWith('2 min') && k[1].startsWith(hm(week)), k.join(' | ') + ' · expected week ' + hm(week));
  const bars = await pc.$$eval('.hx-f:first-of-type svg .bar', l => l.length);
  check('14-day chart: one bar per day with time (9 + today)', bars === 10, bars);
  const mods = await pc.$$eval('.hx-m li', l => l.map(x => x.textContent.replace(/\s+/g, ' ').trim()));
  check('this week by module: Anatomy 3, Vital F., Biochemistry', mods.some(x => /^Anatomy 3/.test(x)) && mods.some(x => /^Vital F/.test(x)) && mods.some(x => /^Biochemistry/.test(x)), mods.join(' | '));
  const dots = await pc.$$eval('.hx svg .dot', l => l.length);
  check('curve: one point per day with 5 answers or more', dots === 9, dots);
  const tips = await pc.$$eval('.hx svg .dot', l => l.map(x => x.parentNode.querySelector('title').textContent));
  check('curve: each point has a tooltip with its numbers', /^[A-Z][a-z]{2} \d+: \d+% right, 8 answers/.test(tips[0]), tips[0]);
  const exr = await pc.$$eval('.hx-ex tbody tr', l => l.map(x => x.textContent.replace(/\s+/g, ' ').trim()));
  check('every mock exam, newest first, in points', exr.length === 3 && /31\/40/.test(exr[0]) && /12\.5\/20/.test(exr[2]), exr.join(' | '));
  await pc.click('.hx-d summary'); await pc.waitForTimeout(200);
  const trs = await pc.$$eval('.hx-d tbody tr', l => l.length);
  check('the numbers as a table', trs === 10, trs);
  const sec = await pc.$('.hx'); await sec.screenshot({ path: `${SHOTS}/history-pc.png` });
  const exs = await pc.$('.hx-ex'); await exs.screenshot({ path: `${SHOTS}/history-exams-pc.png` });
  await pc.waitForTimeout(2000);

  // ---- 3. the account keeps both devices; the iPhone sees the same totals ----
  await pc.evaluate(() => EFM2._t.tick());   // a 4th tick saves to the account
  await pc.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await pc.waitForTimeout(1500);
  const acc = tmOf();
  check('the account holds the time of both devices', Object.keys(acc).length === 2 && acc.other, Object.keys(acc).join(', '));
  const ph = await device(b, 'iPhone', 'iPhone 13');
  await ph.goto(URL + '#/stats'); await ph.waitForTimeout(1600);
  const k2 = await ph.$$eval('.hx-k > div', l => l.map(x => x.textContent.replace(/\s+/g, ' ').trim()));
  check('iPhone: same last-7-days total', k2[1] === k[1] || k2[1].startsWith(hm(week).split(' ')[0]), k2.join(' | '));
  check('iPhone: nothing wider than the screen', (await wide(ph)) <= 0);
  await (await ph.$('.hx')).screenshot({ path: `${SHOTS}/history-iphone.png` });
  const tab = await device(b, 'iPad', 'iPad (gen 7)');
  await tab.evaluate(() => 0).catch(() => 0);
  await tab.goto(URL + '#/stats'); await tab.waitForTimeout(1600);
  await tab.evaluate(() => localStorage.setItem('efm2-theme', 'dark')); await tab.reload(); await tab.waitForTimeout(1600);
  check('iPad: nothing wider than the screen', (await wide(tab)) <= 0);
  await (await tab.$('.hx')).screenshot({ path: `${SHOTS}/history-ipad-dark.png` });
  check('no page error', !errs.length, errs.join(' | '));
  await b.close();
  console.log(results.every(Boolean) ? 'ALL PASS' : 'SOME FAIL'); process.exit(results.every(Boolean) ? 0 : 1);
})();
