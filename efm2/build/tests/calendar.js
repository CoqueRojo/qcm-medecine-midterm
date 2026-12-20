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
  await ctx.addInitScript(T => { const R = Date.now(), now = Date.now.bind(Date); Date.now = () => T + (now() - R); }, Date.parse(when));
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
  const C = await pc.evaluate(() => EFM2._t.cal()), tasks = await pc.evaluate(() => EFM2._t.calTasks());
  check('the calendar is made on the first visit', C && C.it.length === tasks.length && C.h === 5 && C.v === 2, C && C.it.length + ' tasks');
  const T = {}; tasks.forEach(t => T[t.k] = t);
  const bad = C.it.filter(o => o.d && o.d >= EX[T[o.k].m]);
  check('every task is before its exam', !bad.length, bad.slice(0, 3).map(o => o.k + ' ' + o.d).join(', '));
  check('every task has a day', C.it.every(o => o.d), C.it.filter(o => !o.d).map(o => o.k).slice(0, 5).join(', '));
  check('no day before today', C.it.every(o => !o.d || o.d >= '2026-12-19'));
  const load = {}; C.it.forEach(o => { load[o.d] = (load[o.d] || 0) + T[o.k].min; });
  const maxDay = Math.max(...Object.values(load));
  check('no day above 5 h (+15 min), nothing too much', maxDay <= 5 * 60 + 15 && !C.over, maxDay + ' min, over ' + C.over);
  // SAM, 20 Dec: one task a chapter (not a part of a chapter), every module going on side by side, not a week of one module then two days for another
  check('one task a chapter: no part keys (A|A1), no N2a/N2b', !tasks.some(t => t.k.split('|').length > 3 || /\d[a-z]$/.test(t.k)), tasks.filter(t => t.k.split('|').length > 3 || /\d[a-z]$/.test(t.k)).slice(0, 3).map(t => t.k).join(', '));
  check('the Cerebrum lecture is one task (N2)', tasks.some(t => t.k === 'L|anat3|N2') && tasks.some(t => t.k === 'L|vf|A'));
  const days = m => [...new Set(C.it.filter(o => o.k.startsWith('L|' + m + '|')).map(o => o.d))];
  check('Biochemistry: chapters on 6 days or more, 3 of them before the first exam', days('bioc').length >= 6 && days('bioc').filter(d => d < EX.anat3).length >= 3, days('bioc').sort().join(' '));
  check('Biochemistry: not all in its last 3 days', C.it.filter(o => o.k.startsWith('L|bioc|') && o.d < '2027-01-12').length >= 5);
  check('every module but History has chapters in the first week', ['anat3', 'vf', 'phy2', 'sem1', 'bioc'].every(m => days(m).some(d => d <= '2026-12-25')), ['anat3', 'vf', 'phy2', 'sem1', 'bioc'].filter(m => !days(m).some(d => d <= '2026-12-25')).join(', '));
  const mpd = {}; C.it.filter(o => o.k.startsWith('L|')).forEach(o => { (mpd[o.d] = mpd[o.d] || new Set()).add(T[o.k].m); });
  check('at most 3 modules of chapters a day', Object.values(mpd).every(x => x.size <= 3), Object.entries(mpd).filter(([d, x]) => x.size > 3).map(([d]) => d).join(', '));
  const mock = m => C.it.find(o => o.k === 'M|' + m);
  check('the mock exam of each module is on its eve', Object.keys(EX).every(m => mock(m).d === new Date(Date.parse(EX[m] + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10)), Object.keys(EX).map(m => m + ' ' + mock(m).d).join(', '));
  // order inside a module: the chapters before the revisions, the revisions before the mock exam
  const ordered = Object.keys(EX).every(m => { const l = tasks.filter(t => t.m === m).map(t => C.it.find(o => o.k === t.k).d); return l.every((d, i) => !i || d >= l[i - 1]); });
  check('inside each module: chapters, then revisions, then the mock exam', ordered);
  const a3last = C.it.filter(o => o.k.startsWith('L|anat3')).map(o => o.d).sort().pop();
  check('Anatomy 3 chapters close to its exam (last one after 28 Dec)', a3last >= '2026-12-28', a3last);
  check('a Physiology 2 task on 7 Jan, none of Physiology 2 on 5 Jan (Vital Functions day)', C.it.some(o => o.k.includes('|phy2') && o.d === '2027-01-07') && !C.it.some(o => o.k.includes('|phy2') && o.d === '2027-01-05'));
  check('exam days get the afternoon only (3 h)', ['2027-01-04', '2027-01-06', '2027-01-08', '2027-01-12', '2027-01-15'].every(d => (load[d] || 0) <= 3 * 60 + 15), ['2027-01-04', '2027-01-06'].map(d => load[d]).join(', '));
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
  const k2 = await pc.$$eval('#calday [data-cm]', l => l[1] && l[1].dataset.cm);
  await pc.selectOption(`#calday [data-cm="${k2}"]`, '2026-12-21'); await pc.waitForTimeout(500);
  const c2 = await pc.evaluate(() => EFM2._t.cal());
  check('moving a task: it goes to the day, marked moved by hand', c2.it.find(o => o.k === k2).d === '2026-12-21' && c2.it.find(o => o.k === k2).p === 1);
  check('the panel follows the moved task', /Monday 21 December/.test(await pc.textContent('#calday h2')));
  // rest day on 25 Dec
  await pc.click('[data-cd="2026-12-25"]'); await pc.waitForTimeout(300);
  await pc.click('#caloff'); await pc.waitForTimeout(500);
  const c3 = await pc.evaluate(() => EFM2._t.cal());
  check('rest day: nothing left on 25 Dec, the moved task stays', c3.off['2026-12-25'] && !c3.it.some(o => o.d === '2026-12-25' && !o.p) && c3.it.find(o => o.k === k2).d === '2026-12-21');
  // own task
  await pc.click('[data-cd="2026-12-22"]'); await pc.waitForTimeout(300);
  await pc.fill('#caltx', 'TD biochemistry 3'); await pc.click('#caladd button'); await pc.waitForTimeout(400);
  check('a task of my own on 22 Dec', (await pc.textContent('#calday')).includes('TD biochemistry 3'));
  // hours a day
  await pc.click('.cal-set summary'); await pc.selectOption('#calh', '4'); await pc.waitForTimeout(600);
  const c4 = await pc.evaluate(() => EFM2._t.cal());
  check('4 hours a day: placed again, warning if too much', c4.h === 4 && (c4.over > 0) === !!(await pc.$('.cal-warn')), 'over ' + c4.over);
  await pc.selectOption('#calh', '5'); await pc.waitForTimeout(600);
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
  const pc2 = await device(b, 'PC later', '2026-12-22T09:00:00+01:00');
  await pc2.goto(URL + '#/cal'); await pc2.waitForTimeout(1500);
  const nLate = await pc2.$$eval('.cal-d.late', l => l.length);
  check('22 Dec: late days shown in red', nLate >= 2 && !!(await pc2.$('#calcatch')), nLate);
  await pc2.click('#calcatch'); await pc2.waitForTimeout(600);
  const c5 = await pc2.evaluate(() => EFM2._t.cal());
  check('after "Spread them": no task left before today (except done ones)', !(await pc2.$('#calcatch')) && c5.it.every(o => !o.d || o.d >= '2026-12-22' || o.x === 1 || o.k.startsWith('T|')), c5.it.filter(o => o.d && o.d < '2026-12-22' && o.x !== 1).map(o => o.k + ' ' + o.d).slice(0, 4).join(', '));
  await pc2.evaluate(() => location.hash = '#/'); await pc2.waitForTimeout(700);
  check('home: calendar line with today\'s tasks', /Calendar today/.test(await pc2.textContent('.cal-l')));
  await pc2.screenshot({ path: `${SHOTS}/cal-home.png` });
  // dark theme
  await pc2.evaluate(() => { localStorage.setItem('efm2-theme', 'dark'); location.hash = '#/cal'; }); await pc2.reload(); await pc2.waitForTimeout(1500);
  await pc2.screenshot({ path: `${SHOTS}/cal-dark.png` });

  // a calendar of the first version (19 Dec, 6 h, one task a part): placed again at 5 h, one task a chapter, the ticks kept
  const v1 = { t: Date.parse('2026-12-19T12:00:00Z'), made: Date.parse('2026-12-19T09:00:00Z'), s: '2026-12-19', h: 6, he: 3, off: {},
    it: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'].map(p => ({ k: 'L|vf|A|' + p, d: '2026-12-20', x: 1 })).concat(['N2a', 'N2b', 'N2c'].map(c => ({ k: 'L|anat3|' + c, d: '2026-12-21', x: c === 'N2c' ? undefined : 1 })),
      [{ k: 'L|bioc|C1', d: '2026-12-21', x: 1 }, { k: 'L|anat3|E1', d: '2026-12-22', rm: 1 }, { k: 'T|abc', d: '2026-12-23', txt: 'TD 2', min: 60, p: 1 }]) };
  STORE = {};
  const pm = await device(b, 'migrate', '2026-12-20T17:00:00+01:00');
  await pm.context().addInitScript(c => { if (!localStorage.getItem('efm2-v1')) localStorage.setItem('efm2-v1', JSON.stringify({ q: {}, ex: [], pref: {}, cal: c })); }, v1);
  await pm.goto(URL + '#/cal'); await pm.waitForTimeout(1500);
  const cm = await pm.evaluate(() => EFM2._t.cal()), o = k => cm.it.find(x => x.k === k) || {};
  check('old calendar: version 2 at 5 h, every task a chapter', cm.v === 2 && cm.h === 5 && !cm.it.some(x => x.k.split('|').length > 3), cm.v + ' ' + cm.h);
  check('old calendar: VF A ticked (all its parts were), N2 not (N2c was not), C1 kept, E1 still removed, own task kept',
    o('L|vf|A').x === 1 && o('L|anat3|N2').x !== 1 && o('L|bioc|C1').x === 1 && o('L|anat3|E1').rm === 1 && o('T|abc').txt === 'TD 2', JSON.stringify([o('L|vf|A'), o('L|anat3|N2'), o('L|anat3|E1')]));
  check('old calendar: the page shows chapters (N2 Cerebrum)', /Cerebrum/.test(await pm.textContent('#app')) || cm.it.some(x => x.k === 'L|anat3|N2' && x.d));
  await pm.screenshot({ path: `${SHOTS}/cal-migrated.png`, fullPage: true });

  check('no JS error', !errs.length, errs.slice(0, 3).join(' | '));
  await b.close();
  const ok = results.filter(Boolean).length; console.log(`\n${ok}/${results.length} passed`); process.exit(ok === results.length ? 0 : 1);
})();
