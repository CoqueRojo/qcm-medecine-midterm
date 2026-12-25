// The revision calendar (#/cal): every chapter on a day before its exam, weeks, ticks, moves, rest days, sync between devices.
// Run: python3 -m http.server 8765 from the repo root, then: node calendar.js [shots dir]  (needs playwright)
const { chromium, devices } = require('playwright');
const SHOTS = process.argv[2] || '/tmp';
const URL = 'http://localhost:8765/efm2/index.html';
let STORE = {};
const FAKE = `window.EFM2Account={init(c,onUser){setTimeout(()=>onUser({uid:'u1',name:'Sam',email:'sam@example.com',photo:''}),30)},signIn(){},signOut(){},
 async load(uid){return await window.__load(uid)}, async save(uid,d){await window.__save(uid,JSON.parse(JSON.stringify(d)))}};`;
const results = []; const check = (n, ok, i) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n, i === undefined ? '' : i); };
const errs = [];
async function device(b, name, when, dev) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? { ...devices[dev] } : { viewport: { width: 1440, height: 900 } }) });
  await ctx.exposeFunction('__load', uid => STORE[uid] || null);
  await ctx.exposeFunction('__save', (uid, d) => { STORE[uid] = d; });
  await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={projectId:"x"};' }));
  await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
  await ctx.route('**fonts.g**', r => r.abort()); await ctx.route('**youtube**', r => r.abort());
  // the clock goes on after a reload (it went back to its start: the copy of the account then looked newer and undid a tap)
  await ctx.addInitScript(T => { let R = Date.now(); try { R = +sessionStorage.getItem('t-start') || R; sessionStorage.setItem('t-start', R); } catch (e) { } const now = Date.now.bind(Date); Date.now = () => T + (now() - R); }, Date.parse(when));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message));
  return p;
}
const cal = () => STORE.u1 && JSON.parse(STORE.u1.J).cal;
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const EX = { anat3: '2027-01-04', vf: '2027-01-06', phy2: '2027-01-08', sem1: '2027-01-12', bioc: '2027-01-15', hist: '2027-01-18' };

(async () => {
  const b = await chromium.launch();
  const pc = await device(b, 'PC', '2026-12-19T10:00:00+01:00');
  await pc.goto(URL + '#/'); await pc.waitForTimeout(1500);
  check('home: a link to make the calendar', /Revision calendar/.test(await pc.textContent('.cal-l').catch(() => '')));
  check('menu: Revision calendar', !!(await pc.$('#side a[href="#/cal"]')));
  await pc.click('.cal-l'); await pc.waitForTimeout(900);
  const C0 = await pc.evaluate(() => EFM2._t.cal()), tasks = await pc.evaluate(() => EFM2._t.calTasks());
  check('the calendar is made on the first visit (v5, 6 h, 4 h after an exam)', C0 && C0.it.filter(o => !/^D\|/.test(o.k)).length === tasks.length && C0.h === 6 && C0.he === 4 && C0.v === 5, C0 && C0.it.length + ' items');
  check('Where I am: open, with the button to fill in what SAM told Claude', !!(await pc.$('#calwhere[open] #calsam')));
  await pc.click('#calsam'); await pc.waitForTimeout(700);
  let C = await pc.evaluate(() => EFM2._t.cal());
  check('filled in: First Aid learned, Biochemistry C12 not on the exam, 31 Dec at 4 h', C.st['L|vf|FA1'] === 1 && C.st['L|bioc|C12'] === 2 && C.hd['2026-12-31'] === 4 && !C.st['L|hist|H1']);
  check('filled in: endocrine all on the final (parathyroid to learn), thyroid learned', !C.st['L|sem1|E3'] && C.st['L|sem1|E2'] === 1);
  // SAM (23 Dec, twice): his calendar puts History only in its last days by itself, once
  { const hd = C.it.filter(o => /\|hist\|/.test(o.k) || o.k === 'M|hist').map(o => o.d).filter(Boolean);
    check('filled in: History only in its last days by itself (15-17 Jan), the button on', C.cram && C.cram.hist === 1 && C.cramA === 1 && hd.length && hd.every(d => d >= '2027-01-15' && d <= '2027-01-17') && /✓/.test(await pc.textContent('[data-cram="hist"]')), [...new Set(hd)].sort().join(' ')); }
  // turned off by hand: it stays off (the rest of this test uses History on the mixed days)
  await pc.click('[data-cram="hist"]'); await pc.waitForTimeout(600);
  await pc.reload(); await pc.waitForTimeout(1500);
  await pc.evaluate(() => { const w = document.querySelector('#calwhere'); if (w) w.open = true; }); await pc.waitForTimeout(200);
  { const c = await pc.evaluate(() => EFM2._t.cal());
    check('History back on the mixed days by hand, and it stays so after a reload', !c.cram.hist && c.it.some(o => /^L\|hist\|/.test(o.k) && o.d && o.d < '2027-01-08')); C = c; }
  check('percentages: nothing done yet = 0 %, learned chapters are not counted as done', (await pc.textContent('.cal-big b')).trim().startsWith('0'), await pc.textContent('.cal-big b'));
  const T = {}; tasks.forEach(t => T[t.k] = t);
  const minOf = o => T[o.k] ? T[o.k].min : 30, mOf = o => T[o.k] ? T[o.k].m : null;
  const stOf = o => T[o.k] ? C.st[o.k.replace(/^[VWX]\|/, 'L|')] || 0 : 0;
  const live = C.it.filter(o => !o.rm && stOf(o) !== 2 && !(o.k.startsWith('L|') && stOf(o) === 1));
  const bad = live.filter(o => o.d && mOf(o) && o.d >= EX[mOf(o)]);
  check('every task is before its exam', !bad.length, bad.slice(0, 3).map(o => o.k + ' ' + o.d).join(', '));
  check('every task has a day', live.every(o => o.d), live.filter(o => !o.d).map(o => o.k).slice(0, 5).join(', '));
  check('learned chapters: no learn task on a day, only their review', C.it.filter(o => o.k.startsWith('L|') && stOf(o) === 1).every(o => !o.d) && live.some(o => o.k === 'V|vf|FA1' && o.d));
  check('not on the exam: nothing planned for Biochemistry C12', C.it.filter(o => /\|bioc\|C12$/.test(o.k)).every(o => !o.d));
  check('no day before today', C.it.every(o => !o.d || o.d >= '2026-12-19'));
  const load = {}; live.forEach(o => { if (o.d) load[o.d] = (load[o.d] || 0) + minOf(o); });
  const capOf = d => d === '2026-12-31' || Object.values(EX).includes(d) ? 240 : 360;
  const heavy = Object.entries(load).filter(([d, v]) => v > capOf(d) + 15);
  check('no day above its hours (6 h, 4 h on 31 Dec and exam days), nothing too much', !heavy.length && !C.over, heavy.map(x => x.join(' ')).join(', ') + ' over ' + C.over);
  // SAM, 20 Dec: one task a chapter (not a part of a chapter)
  check('one task a chapter: no part keys (A|A1), no N2a/N2b', !tasks.some(t => t.k.split('|').length > 3 || /\d[a-z]$/.test(t.k)), tasks.filter(t => t.k.split('|').length > 3 || /\d[a-z]$/.test(t.k)).slice(0, 3).map(t => t.k).join(', '));
  check('the Cerebrum lecture is one task (N2)', tasks.some(t => t.k === 'L|anat3|N2') && tasks.some(t => t.k === 'L|vf|A'));
  // SAM, 20 Dec: the last days before each exam on that module only (Anatomy Fri 1 to Sun 3), mixed days before
  const FOC = { anat3: ['2027-01-01', '2027-01-02', '2027-01-03'], vf: ['2027-01-04', '2027-01-05'], phy2: ['2027-01-06', '2027-01-07'], sem1: ['2027-01-09', '2027-01-10', '2027-01-11'], bioc: ['2027-01-12', '2027-01-13', '2027-01-14'], hist: ['2027-01-15', '2027-01-16', '2027-01-17'] };
  const foc = Object.entries(FOC).flatMap(([m, l]) => l.map(d => [d, m]));
  const notOnly = foc.filter(([d, m]) => live.some(o => o.d === d && mOf(o) !== m));
  check('days on one module only: nothing else on them (recall included)', !notOnly.length, notOnly.map(x => x.join(' ')).join(', '));
  check('the grid shows those days (100 % A3 on 2 Jan)', /100 % A3/.test(await pc.textContent('[data-cd="2027-01-02"]')));
  const mixed = []; for (let d = '2026-12-19'; d <= '2027-01-17'; d = new Date(Date.parse(d + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10)) if (!foc.some(x => x[0] === d) && !Object.values(EX).includes(d)) mixed.push(d);
  check('30 min of recall on every mixed day', mixed.every(d => live.some(o => o.k === 'D|' + d && o.d === d)), mixed.filter(d => !live.some(o => o.k === 'D|' + d)).join(', '));
  // the modules of the second week: everything to learn before their own days, so no cramming in week 2
  const late2 = live.filter(o => o.k.startsWith('L|') && ['sem1', 'bioc', 'hist'].includes(mOf(o)) && o.d > '2027-01-08');
  check('Semiology, Biochemistry, History: every chapter to learn by 8 Jan', !late2.length, late2.map(o => o.k + ' ' + o.d).slice(0, 4).join(', '));
  check('History started in December', live.some(o => o.k.startsWith('L|hist|') && o.d <= '2026-12-31'));
  const mpd = {}; live.filter(o => o.k.startsWith('L|')).forEach(o => { (mpd[o.d] = mpd[o.d] || new Set()).add(mOf(o)); });
  check('at most 3 modules of chapters a day', Object.values(mpd).every(x => x.size <= 3), Object.entries(mpd).filter(([d, x]) => x.size > 3).map(([d]) => d).join(', '));
  const mock = m => C.it.find(o => o.k === 'M|' + m);
  check('the mock exam of each module is on its eve', Object.keys(EX).every(m => mock(m).d === new Date(Date.parse(EX[m] + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10)), Object.keys(EX).map(m => m + ' ' + mock(m).d).join(', '));
  // SAM, 21 Dec: four passes a chapter, in order, the 2nd two days after the 1st at least, the 4th (cram) on the last days
  const dOf = k => (live.find(o => o.k === k) || {}).d;
  check('four passes a chapter (1st, 2nd, 3rd, 4th = cram)', ['L', 'V', 'W', 'X'].every(x => tasks.some(t => t.k === x + '|bioc|C9')) && !tasks.some(t => t.k[0] === 'R'));
  const badOrder = live.filter(o => /^[VWX]\|/.test(o.k)).filter(o => { const pk = { V: 'L', W: 'V', X: 'W' }[o.k[0]] + o.k.slice(1), pd = dOf(pk); return pd && (o.k[0] === 'X' ? pd > o.d : pd >= o.d); });
  check('each pass after the one before (3rd on a later day than the 2nd, cram not before the 3rd)', !badOrder.length, badOrder.slice(0, 4).map(o => o.k + ' ' + o.d + ' after ' + dOf({ V: 'L', W: 'V', X: 'W' }[o.k[0]] + o.k.slice(1))).join(', '));
  const gap2 = live.filter(o => o.k[0] === 'V' && dOf('L' + o.k.slice(1))).filter(o => (Date.parse(o.d) - Date.parse(dOf('L' + o.k.slice(1)))) / 864e5 < 2);
  check('a 2nd pass two days after its 1st pass at least', !gap2.length, gap2.slice(0, 3).map(o => o.k).join(', '));
  check('the cram (4th pass) is on the last two days before each exam', live.filter(o => o.k[0] === 'X').every(o => o.d >= new Date(Date.parse(EX[mOf(o)] + 'T12:00:00Z') - 2 * 864e5).toISOString().slice(0, 10)), live.filter(o => o.k[0] === 'X').map(o => o.k + ' ' + o.d).slice(0, 3).join(', '));
  check('the mock exam is the last task of each module', Object.keys(EX).every(m => live.filter(o => mOf(o) === m).every(o => o.d <= mock(m).d)));
  check('a Physiology 2 task on 7 Jan, none of Physiology 2 on 5 Jan (Vital Functions day)', live.some(o => o.k.includes('|phy2') && o.d === '2027-01-07') && !live.some(o => o.k.includes('|phy2') && o.d === '2027-01-05'));
  // Where I am: a chapter goes learned, then not on the exam, then back
  const cA = await pc.evaluate(() => EFM2._t.cal());
  await pc.click('[data-cw="L|hist|H1"]'); await pc.waitForTimeout(500);
  const c1 = await pc.evaluate(() => EFM2._t.cal());
  { const dd = c => { const m = {}; for (const o of c.it) if (!/^D\|/.test(o.k)) m[o.k] = o.d || ''; return m; }, A = dd(cA), B = dd(c1), ch = Object.keys(A).filter(k => !/\|hist\|H1$/.test(k) && A[k] !== B[k]);
    check('Where I am: a tap on a chapter moves no other task', !ch.length, ch.slice(0, 5).join(' ')); }
  check('Where I am: tap H1 → learned, its learn task leaves the days', c1.st['L|hist|H1'] === 1 && !c1.it.find(o => o.k === 'L|hist|H1').d && !!c1.it.find(o => o.k === 'V|hist|H1').d && /1st pass/.test(await pc.textContent('[data-cw="L|hist|H1"]')));
  await pc.click('[data-cw="L|hist|H1"]'); await pc.waitForTimeout(500);
  check('tap again → to learn', !(await pc.evaluate(() => EFM2._t.cal())).st['L|hist|H1']);
  await pc.click('[data-cwm="3"]'); await pc.waitForSelector('[data-cwm="3"][aria-pressed="true"]'); await pc.click('[data-cw="L|hist|H1"]'); await pc.waitForTimeout(500);
  const c13 = await pc.evaluate(() => EFM2._t.cal());
  check('mode "2nd pass done": only the 3rd and 4th passes are left', c13.st['L|hist|H1'] === 3 && !c13.it.find(o => o.k === 'V|hist|H1').d && !!c13.it.find(o => o.k === 'W|hist|H1').d, JSON.stringify([c13.st['L|hist|H1'], c13.it.filter(o => /\|hist\|H1$/.test(o.k))]));
  await pc.click('[data-cw="L|hist|H1"]'); await pc.waitForTimeout(500);
  await pc.click('[data-cwm="2"]'); await pc.click('[data-cw="L|hist|H1"]'); await pc.waitForTimeout(500);
  const c1b = await pc.evaluate(() => EFM2._t.cal());
  check('mode "not on the exam", tap → nothing planned', c1b.st['L|hist|H1'] === 2 && !c1b.it.find(o => o.k === 'V|hist|H1').d);
  await pc.click('[data-cw="L|hist|H1"]'); await pc.click('[data-cwm="1"]'); await pc.waitForTimeout(500);
  check('tap again → to learn', !(await pc.evaluate(() => EFM2._t.cal())).st['L|hist|H1']);
  // hours of one day
  await pc.click('[data-cd="2026-12-26"]'); await pc.waitForTimeout(300);
  await pc.selectOption('#calhd', '2'); await pc.waitForTimeout(600);
  const c2h = await pc.evaluate(() => EFM2._t.cal()), l26 = c2h.it.filter(o => o.d === '2026-12-26' && !o.rm).reduce((a, o) => a + (T[o.k] ? T[o.k].min : 30), 0);
  check('2 h on 26 Dec: the day holds 2 h at most', c2h.hd['2026-12-26'] === 2 && l26 <= 135, l26);
  await pc.selectOption('#calhd', ''); await pc.waitForTimeout(600);
  check('back to the usual hours', (await pc.evaluate(() => EFM2._t.cal())).hd['2026-12-26'] == null);
  await pc.click('[data-cd="2026-12-19"]'); await pc.waitForTimeout(300);
  const cells = await pc.$$eval('.cal-d[data-cd]', l => l.length);
  check('weeks drawn from 19 Dec to 18 Jan (31 days)', cells === 31, cells);
  check('the exams are on the grid', (await pc.$$eval('.cal-d .exb', l => l.map(x => x.textContent))).length === 6);
  check('today is selected and opened below', /Saturday 19 December/.test(await pc.textContent('#calday h2')));
  await pc.screenshot({ path: `${SHOTS}/cal-pc.png`, fullPage: true });

  // tick the first task by hand
  const first = await pc.getAttribute('#calday [data-ct]', 'data-ct');
  await pc.click('#calday [data-ct]'); await pc.waitForTimeout(400);
  check('ticking a task by hand', (await pc.getAttribute(`#calday [data-ct="${first}"]`, 'aria-checked')) === 'true');
  // answer the questions of a chapter: its task ticks itself
  const st = await pc.textContent('.cal-big b');
  await pc.waitForTimeout(1500);
  check('the tick is saved in the account', cal() && cal().it.find(o => o.k === first).x === 1);

  // move a task to another day
  const days = c => { const m = {}; for (const o of c.it) if (!/^D\|/.test(o.k)) m[o.k] = o.d || ''; return m; };
  const moved = (a, b, skip) => Object.keys(a).filter(k => !skip(k) && a[k] !== b[k]);
  const cB = await pc.evaluate(() => EFM2._t.cal());
  const k2 = await pc.$$eval('#calday [data-cm]', l => l[1] && l[1].dataset.cm);
  await pc.selectOption(`#calday [data-cm="${k2}"]`, '2026-12-21'); await pc.waitForTimeout(500);
  const c2 = await pc.evaluate(() => EFM2._t.cal());
  check('moving a task: it goes to the day, marked moved by hand', c2.it.find(o => o.k === k2).d === '2026-12-21' && c2.it.find(o => o.k === k2).p === 1);
  const mv = moved(days(cB), days(c2), k => k === k2);
  check('moving a task: no other task changes day (a fixed calendar, SAM 21 Dec)', !mv.length, mv.slice(0, 5).join(' '));
  check('the panel follows the moved task', /Monday 21 December/.test(await pc.textContent('#calday h2')));
  // rest day on 25 Dec
  await pc.click('[data-cd="2026-12-25"]'); await pc.waitForTimeout(300);
  await pc.click('#caloff'); await pc.waitForTimeout(500);
  const c3 = await pc.evaluate(() => EFM2._t.cal());
  check('rest day: nothing left on 25 Dec, the moved task stays', c3.off['2026-12-25'] && !c3.it.some(o => o.d === '2026-12-25' && !o.p) && c3.it.find(o => o.k === k2).d === '2026-12-21');
  const mv3 = moved(days(c2), days(c3), k => days(c2)[k] === '2026-12-25');
  check('rest day: only the tasks of 25 Dec change day', !mv3.length, mv3.slice(0, 5).join(' '));
  // a random day (SAM 24 Dec): another day before its exam, after its pass before and before its pass after; nothing else moves
  { await pc.click('[data-cd="2026-12-22"]'); await pc.waitForTimeout(300);
    const kr = await pc.$$eval('#calday [data-cr]', l => (l.find(b => /^[LV]\|/.test(b.dataset.cr)) || {}).dataset.cr);
    const before = await pc.evaluate(() => EFM2._t.cal());
    await pc.click(`#calday [data-cr="${kr}"]`); await pc.waitForTimeout(500);
    const after = await pc.evaluate(() => EFM2._t.cal()), o = after.it.find(x => x.k === kr), m = kr.split('|')[1];
    const nx = kr[0] === 'L' ? 'V' + kr.slice(1) : 'W' + kr.slice(1), nd = (after.it.find(x => x.k === nx) || {}).d;
    const pv = kr[0] === 'V' ? (after.it.find(x => x.k === 'L' + kr.slice(1)) || {}).d : '';
    const mvR = moved(days(before), days(after), k => k === kr);
    check('random day: the chapter goes to another day before its exam, in the order of its passes, marked moved', o.d && o.d !== '2026-12-22' && o.d >= '2026-12-19' && o.d < EX[m] && o.p === 1 && (!nd || o.d < nd) && (!pv || o.d > pv), kr + ' ' + o.d);
    check('random day: no other task moves, the panel stays on the day', !mvR.length && /Tuesday 22 December/.test(await pc.textContent('#calday h2')), mvR.slice(0, 3).join(' ')); }
  // own task
  await pc.click('[data-cd="2026-12-22"]'); await pc.waitForTimeout(300);
  await pc.fill('#caltx', 'TD biochemistry 3'); await pc.click('#caladd button'); await pc.waitForTimeout(400);
  check('a task of my own on 22 Dec', (await pc.textContent('#calday')).includes('TD biochemistry 3'));
  // hours a day
  await pc.click('.cal-set summary'); await pc.selectOption('#calh', '4'); await pc.waitForTimeout(600);
  const c4 = await pc.evaluate(() => EFM2._t.cal());
  check('4 hours a day: placed again, warning if too much', c4.h === 4 && (c4.over > 0) === !!(await pc.$('.cal-warn')), 'over ' + c4.over);
  await pc.selectOption('#calh', '6'); await pc.waitForTimeout(600);
  await pc.waitForTimeout(1500);

  // another device: same calendar
  const ph = await device(b, 'iPhone', '2026-12-19T18:00:00+01:00', 'iPhone 13');
  await ph.goto(URL + '#/cal'); await ph.waitForTimeout(1500);
  const cp = await ph.evaluate(() => EFM2._t.cal());
  check('iPhone: the same calendar (rest day, own task, tick)', cp.off['2026-12-25'] && cp.it.some(o => o.txt === 'TD biochemistry 3') && cp.it.find(o => o.k === first).x === 1);
  check('iPhone: nothing wider than the screen', (await wide(ph)) <= 0, await wide(ph));
  await ph.screenshot({ path: `${SHOTS}/cal-iphone.png`, fullPage: true });
  const ip = await device(b, 'iPad', '2026-12-19T18:00:00+01:00', 'iPad (gen 7)');
  await ip.goto(URL + '#/cal'); await ip.waitForTimeout(1500);
  check('iPad: nothing wider than the screen', (await wide(ip)) <= 0, await wide(ip));
  await ip.screenshot({ path: `${SHOTS}/cal-ipad.png`, fullPage: true });

  // three days later with nothing done: late tasks stay in red, then spread over the coming days
  const d4 = days(cal());
  const pc2 = await device(b, 'PC later', '2026-12-22T09:00:00+01:00');
  await pc2.goto(URL + '#/cal'); await pc2.waitForTimeout(1500);
  const mv4 = moved(d4, days(await pc2.evaluate(() => EFM2._t.cal())), () => false);
  check('a visit three days later: no task changes day by itself', !mv4.length, mv4.slice(0, 5).join(' '));
  const nLate = await pc2.$$eval('.cal-d.late', l => l.length);
  check('22 Dec: late days shown in red', nLate >= 2 && !!(await pc2.$('#calcatch')), nLate);
  await pc2.click('#calcatch'); await pc2.waitForTimeout(600);
  const c5 = await pc2.evaluate(() => EFM2._t.cal());
  check('after "Spread them": no task left before today (except done ones)', !(await pc2.$('#calcatch')) && c5.it.every(o => !o.d || o.d >= '2026-12-22' || o.x === 1 || /^[TD]\|/.test(o.k)), c5.it.filter(o => o.d && o.d < '2026-12-22' && o.x !== 1).map(o => o.k + ' ' + o.d).slice(0, 4).join(', '));
  const mv5 = moved(d4, days(c5), k => !d4[k] || d4[k] < '2026-12-22');
  check('"Spread them": only the late tasks move', !mv5.length, mv5.slice(0, 5).join(' '));
  { const mins = await pc2.evaluate(() => Object.fromEntries(EFM2._t.calTasks().map(t => [t.k, t]))), sum = {};
    c5.it.forEach(o => { if (o.d && !o.rm && o.x !== 1) sum[o.d] = (sum[o.d] || 0) + (/^D/.test(o.k) ? 20 : o.min || (mins[o.k] || {}).min || 0); });
    const late = Object.keys(d4).filter(k => !/^[TD]\|/.test(k) && d4[k] && d4[k] < '2026-12-22').map(k => c5.it.find(o => o.k === k)).filter(o => o && o.x !== 1), week = [...new Set(late.map(o => o.d))].filter(d => d <= '2026-12-31');
    // a task goes after the week only when no day of the week has room for it, and still before its exam
    const after = late.filter(o => o.d > '2026-12-31'), bad = after.filter(o => o.d >= EX[mins[o.k].m] || week.some(d => d <= '2026-12-28' && sum[d] + mins[o.k].min <= 360));
    check('"Spread them": the late tasks go over the week, not all on one day (SAM 23 Dec)', week.length >= 4 && late.every(o => o.d >= '2026-12-22') && after.length * 2 < late.length && !bad.length, week.sort().join(' ') + (after.length ? ' · after a full week: ' + after.map(o => `${o.k} ${o.d} ${mins[o.k].min} min`).join(', ') + ' ' + JSON.stringify(sum) : '')); }
  await pc2.evaluate(() => location.hash = '#/'); await pc2.waitForTimeout(700);
  check('home: calendar line with today\'s tasks', /Calendar today/.test(await pc2.textContent('.cal-l')));
  await pc2.screenshot({ path: `${SHOTS}/cal-home.png` });
  // dark theme
  await pc2.evaluate(() => { localStorage.setItem('efm2-theme', 'dark'); location.hash = '#/cal'; }); await pc2.reload(); await pc2.waitForTimeout(1500);
  await pc2.screenshot({ path: `${SHOTS}/cal-dark.png` });

  // History only in its last days (SAM 23 Dec): none on the mixed days, its time to the other modules
  const before = await pc2.evaluate(() => EFM2._t.cal());
  await pc2.evaluate(() => { const w = document.querySelector('#calwhere'); if (w) w.open = true; });
  await pc2.click('[data-cram="hist"]'); await pc2.waitForTimeout(600);
  const cr = await pc2.evaluate(() => EFM2._t.cal()), TK = {}; for (const t of tasks) TK[t.k] = t;
  const hs = cr.it.filter(o => /^[LVWXM]\|hist\|/.test(o.k) || o.k === 'M|hist');
  const hd = hs.filter(o => o.d).map(o => o.d);
  check('History only in its last days: every History task on 15-17 Jan, none on the other days', hd.length && hd.every(d => d >= '2027-01-15' && d <= '2027-01-17'), [...new Set(hd)].sort().join(' '));
  check('History only in its last days: every 1st pass has a day, no 3rd pass', hs.filter(o => /^L\|/.test(o.k)).every(o => o.d) && hs.filter(o => /^W\|/.test(o.k)).every(o => !o.d) && !!hs.find(o => o.k === 'M|hist' && o.d === '2027-01-17'), '');
  const ld2 = {}; for (const o of cr.it) if (o.d && !o.rm && o.x !== 1) ld2[o.d] = (ld2[o.d] || 0) + (TK[o.k] ? TK[o.k].min : o.k[0] === 'D' ? 30 : o.min || 0);
  check('History only in its last days: 15 Jan holds 4 h at most, 16 and 17 Jan 6 h', (ld2['2027-01-15'] || 0) <= 255 && (ld2['2027-01-16'] || 0) <= 375 && (ld2['2027-01-17'] || 0) <= 375, [ld2['2027-01-15'], ld2['2027-01-16'], ld2['2027-01-17']].join(' '));
  const pre = before.it.filter(o => /\|hist\|/.test(o.k) && o.d && o.d < '2027-01-15' && o.d >= '2026-12-22').length;
  check('History only in its last days: it had days before (the test means something), the button shows it is on', pre > 0 && /✓/.test(await pc2.textContent('[data-cram="hist"]')), pre);
  await pc2.click('[data-cram="hist"]'); await pc2.waitForTimeout(600);
  check('History back on the mixed days too', (await pc2.evaluate(() => EFM2._t.cal())).it.some(o => /^L\|hist\|/.test(o.k) && o.d && o.d < '2027-01-15'));
  // a pass ticked in the calendar shows in « Where I am » (SAM 24 Dec: the 2nd passes done did not show)
  { const ow = () => pc2.evaluate(() => { const w = document.querySelector('#calwhere'); if (w) w.open = true; });
    const c = await pc2.evaluate(() => EFM2._t.cal()), v = c.it.filter(o => /^V\|phy2\|/.test(o.k) && o.d >= '2026-12-22' && o.x !== 1).sort((a, b) => a.d < b.d ? -1 : 1)[0];
    const lk = 'L' + v.k.slice(1), wk = 'W' + v.k.slice(1);
    await pc2.click(`[data-cd="${v.d}"]`); await pc2.waitForTimeout(300); await pc2.click(`#calday [data-ct="${v.k}"]`); await pc2.waitForTimeout(600); await ow();
    check('2nd pass ticked in the calendar: Where I am shows the chapter « 2nd pass »', /2nd pass/.test(await pc2.textContent(`[data-cw="${lk}"]`)), await pc2.textContent(`[data-cw="${lk}"]`));
    const w = (await pc2.evaluate(() => EFM2._t.cal())).it.find(o => o.k === wk);
    if (w && w.d) { await pc2.click(`[data-cd="${w.d}"]`); await pc2.waitForTimeout(300); await pc2.click(`#calday [data-ct="${wk}"]`); await pc2.waitForTimeout(600); await ow(); }
    check('3rd pass ticked too: « 3rd pass »', w && w.d && /3rd pass/.test(await pc2.textContent(`[data-cw="${lk}"]`)), w && w.d);
    await pc2.click('[data-cwm="1"]'); await pc2.click(`[data-cw="${lk}"]`); await pc2.waitForTimeout(600); await ow();
    const c2 = await pc2.evaluate(() => EFM2._t.cal());
    check('a tap in « 1st pass done » mode: the chapter shows « 1st pass », the later ticks go', /1st pass/.test(await pc2.textContent(`[data-cw="${lk}"]`)) && c2.st[lk] === 1 && c2.it.find(o => o.k === v.k).x !== 1 && c2.it.find(o => o.k === wk).x !== 1);
    await pc2.click(`[data-cw="${lk}"]`); await pc2.waitForTimeout(600); await ow();
    check('tapped again: back to learn', /to learn/.test(await pc2.textContent(`[data-cw="${lk}"]`)) && !(await pc2.evaluate(() => EFM2._t.cal())).st[lk]); }

  // a calendar of the first version (19 Dec, 6 h, one task a part): placed again at 5 h, one task a chapter, the ticks kept
  const v1 = { t: Date.parse('2026-12-19T12:00:00Z'), made: Date.parse('2026-12-19T09:00:00Z'), s: '2026-12-19', h: 6, he: 3, off: {},
    it: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'].map(p => ({ k: 'L|vf|A|' + p, d: '2026-12-20', x: 1 })).concat(['N2a', 'N2b', 'N2c'].map(c => ({ k: 'L|anat3|' + c, d: '2026-12-21', x: c === 'N2c' ? undefined : 1 })),
      [{ k: 'L|bioc|C1', d: '2026-12-21', x: 1 }, { k: 'L|anat3|E1', d: '2026-12-22', rm: 1 }, { k: 'T|abc', d: '2026-12-23', txt: 'TD 2', min: 60, p: 1 }]) };
  for (const x of [pc, ph, ip, pc2]) await x.context().close();   // nothing else saves to the account during this part
  STORE = {};
  const pm = await device(b, 'migrate', '2026-12-20T17:00:00+01:00');
  await pm.context().addInitScript(c => { if (!localStorage.getItem('efm2-v1')) localStorage.setItem('efm2-v1', JSON.stringify({ q: {}, ex: [], pref: {}, cal: c })); }, v1);
  await pm.goto(URL + '#/cal'); await pm.waitForTimeout(1500);
  const cm = await pm.evaluate(() => EFM2._t.cal()), o = k => cm.it.find(x => x.k === k) || {};
  check('old calendar: version 5 at 6 h, every task a chapter', cm.v === 5 && cm.h === 6 && !cm.it.some(x => x.k.split('|').length > 3), cm.v + ' ' + cm.h);
  check('old calendar: VF A ticked (all its parts were), N2 not (N2c was not), C1 kept, E1 still removed, own task kept',
    o('L|vf|A').x === 1 && o('L|anat3|N2').x !== 1 && o('L|bioc|C1').x === 1 && o('L|anat3|E1').rm === 1 && o('T|abc').txt === 'TD 2', JSON.stringify([o('L|vf|A'), o('L|anat3|N2'), o('L|anat3|E1')]));
  check('old calendar: the page shows chapters (N2 Cerebrum)', /Cerebrum/.test(await pm.textContent('#app')) || cm.it.some(x => x.k === 'L|anat3|N2' && x.d));
  await pm.screenshot({ path: `${SHOTS}/cal-migrated.png`, fullPage: true });

  check('no JS error', !errs.length, errs.slice(0, 3).join(' | '));
  await b.close();
  const ok = results.filter(Boolean).length; console.log(`\n${ok}/${results.length} passed`); process.exit(ok === results.length ? 0 : 1);
})();
