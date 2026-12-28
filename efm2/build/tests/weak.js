// "My weak points" (SAM, 24 Dec 2026): what was missed comes back on 3 days, with other questions on the same idea (#/weak).
// Run: python3 -m http.server 8765 from the repo root, then: node weak.js [folder for screenshots]  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', SHOT = process.argv[2];
const STUB = `let cb,cur={uid:'U1',name:'Test',email:'t@x.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){cur=null;cb(null);return Promise.resolve()},load(){return Promise.resolve(window.CLOUD||null)},save(){return Promise.resolve()}};`;
const results = [];
const check = (name, ok, info) => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name, info === undefined ? '' : info); };
const T0 = Date.parse('2026-12-24T18:00:00Z'), DAY = 864e5;
// a person with mistakes: AI and prof questions of Semiology and Anatomy, Quick fire, a right answer that faded, an old prof's question
function progress() {
  const S = { q: {}, ex: [], pref: {}, log: [], qf: {} };
  const ans = (id, ok, d) => { const t = T0 - d * DAY, r = S.q[id] = S.q[id] || { a: 0, c: 0, k: 0 }; r.a++; r.c += ok; r.l = ok; r.p = ok; r.t = t; r.k = ok ? r.k + 1 : 0; if (r.f == null) r.f = ok; S.log.push([t, id, ok]); };
  ['sz02', 'sc14', 'aisem1R3a-09', 'varsem1R3a-02', 'aisem1E3-05', 'aisem1G2-04', 'finsem1E3-03', 'aisem1C1-12', 'sd34', 'se20', 'a3154', 'a3316', 'aianat3E8-07', 'aianat3N1-10', 'finanat3F4-02', 'pb40', 'bc01'].forEach((id, i) => ans(id, 0, 1 + i % 5));
  ans('sz02', 1, .5);                                        // redone right once: he knows the answer of that one, not yet the idea
  ans('sz01', 1, 9); ans('a3000', 1, 9);                      // right, but long ago
  ans('aianat3F1-01', 0, 2);                                  // not on the exam
  S.qf['sem1-end-E4a'] = { t: T0 - DAY, q: { chhu: [0, Math.floor((T0 - DAY) / 6e4)] } };
  return S;
}
async function open(b, opt, hash, S, at) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...opt }); const p = await ctx.newPage();
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.clock.install({ time: at || T0 }); await p.clock.resume();
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await p.addInitScript(S => { if (S) window.CLOUD = { J: JSON.stringify(S) }; }, S);
  await p.goto(URL + (hash || '')); await p.waitForTimeout(900);
  return p;
}
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const go = async (p, h, w) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(w || 500); };
const shot = (p, n, full) => SHOT ? p.screenshot({ path: `${SHOT}/${n}.png`, fullPage: !!full }) : 0;
const S = p => p.evaluate(() => JSON.parse(localStorage.getItem('efm2-v1')));
// the item on the screen, from the saved round (or the round in memory before the first answer)
const item = async p => { const s = await S(p), r = s.wk && Object.values(s.wk).sort((a, b) => b.u - a.u)[0]; return r && r.it[r.i]; };
// answers the question shown: right or wrong
async function answer(p, right) {
  const it = await item(p);
  if (await p.$('#wkv')) await p.click('#wkv');
  const q = await p.evaluate(id => { const q = id.startsWith('qf:') ? EFM2WEAK._t.all(id.split(':')[1].split('-')[0]).id[id] : EFM2._t.q(id); const d = document.createElement('div'), t = s => { d.innerHTML = s; return d.textContent; }; return { a: q.a.map(i => id.startsWith('qf:') ? t(q.o[i]) : q.o[i]), n: q.o.length }; }, it.q);
  const opts = await p.$$eval('.opt .ot', l => l.map(x => x.textContent));
  const pick = opts.map((o, i) => [o, i]).filter(([o]) => q.a.includes(o) === right).map(x => x[1]);
  for (const i of right ? pick : pick.slice(0, 1)) await p.click(`.opt[data-o="${i}"]`);
  await p.click('#wkc');
  return it;
}
(async () => {
  const b = await chromium.launch(), S0 = progress();
  const p = await open(b, { viewport: { width: 1440, height: 900 } }, '#/', S0);
  check('home: the line with today\'s questions', /Your weak points/.test(await p.textContent('.wk-hm')) && await p.isVisible('.wk-hm .btn'), (await p.textContent('.wk-hm')).trim());
  await shot(p, 'pc-home');
  await go(p, '#/s3/sem1'); check('module page links to it', await p.isVisible('a[href="#/weak/sem1"]'));
  await go(p, '#/s3/sem1/end'); check('part page links to it', await p.isVisible('a[href="#/weak/sem1/end"]'));
  await p.click('#side [data-fly="tools"]'); await p.click('#side a[href="#/weak"]'); await p.waitForTimeout(500);
  check('the menu opens it', /My weak points/.test(await p.textContent('h1')));
  const dd = await p.$$eval('.wk-k dd', l => l.map(x => +x.textContent));
  check('17 mistakes (one on a close copy of a real question) + 1 Quick fire, not the chapter that is off the exam', dd[0] === 18 && dd[1] === 0, dd.join(','));
  check('chapters listed with their summary', (await p.$$('.wk-c li')).length >= 8 && await p.isVisible('.wk-c a[href*="/summary/"]'));
  await shot(p, 'pc-page', true);
  await p.selectOption('#wkl', 'sem1'); check('the module that worries is kept', (await S(p)).wf.m === 'sem1');

  // day 1
  await p.click('#wkgo'); await p.waitForSelector('#wkr', { timeout: 15000 });
  await p.click('#wkx'); await p.waitForTimeout(300); check('Stop before the first answer goes back', await p.isVisible('#wkgo'));
  await p.click('#wkgo'); await p.waitForSelector('#wkr');
  let r = (await S(p)).wk.all; const mod = id => id.startsWith('qf:') ? id.slice(3, 7) : /^(?:(?:ai|fin|pas|var)sem1|s[a-z]\d|m[ek]\d)/.test(id) ? 'sem1' : 'x';
  check('about half from Semiology', r.it.filter(x => mod(x.k) === 'sem1').length >= 7, r.it.filter(x => mod(x.k) === 'sem1').length + '/' + r.it.length);
  check('most missed ideas come with another question', r.it.filter(x => x.c === 'm' && x.q !== x.k).length >= r.it.filter(x => x.c === 'm').length * .7, r.it.filter(x => x.c === 'm' && x.q !== x.k).length + '/' + r.it.filter(x => x.c === 'm').length);
  check('what fades is in it too, options hidden when it can be', r.it.some(x => x.c === 'f'));
  check('no question twice', new Set(r.it.map(x => x.q)).size === r.it.length);
  check('the number of right answers is not told', /Tick every option/.test(await p.textContent('#wkq')) || await p.isVisible('#wkv'));
  const bg = await answer(p, false); await p.waitForTimeout(600);
  // a question that asks "Why?" keeps the correction hidden until its answer is shown
  if (await p.isVisible('#wkf [data-wyw]')) check('a "Why?" hides the summary first', await p.isHidden('#wks')), await p.click('#wkf [data-wyw]');
  check('a miss: the lines of the summary in place', await p.isVisible('#wks a'), bg.q);
  await shot(p, 'pc-miss', true);
  if (await p.$('.wk-sl button')) await p.click('.wk-sl button'), check('the whole section opens', (await p.textContent('.wk-sl button')) === 'Show only these lines'), await shot(p, 'pc-section', true), await p.click('.wk-sl button');
  r = (await S(p)).wk.all; const ag = r.it.findIndex(x => x.a);
  check('it comes back 3 questions later, with another question', ag === 4 - 1 || ag === 3, `${ag} ${r.it[ag].q} for ${bg.q}`);
  await p.click('#wkn');
  // leaving and coming back: the round goes on
  await answer(p, true); await go(p, '#/'); check('home: Continue', /Continue/.test(await p.textContent('.wk-hm')), (await p.textContent('.wk-hm')).trim());
  check('the menus are back after leaving', !(await p.evaluate(() => document.body.classList.contains('qmode'))));
  await p.click('.wk-hm'); await p.waitForSelector('#wkr'); check('goes on at the third question', (await S(p)).wk.all.i === 2);
  let n = 0, hid = 0; while (await p.$('#wkr') && n++ < 40) { if (await p.$('#wkv')) { hid++; if (hid === 1) await shot(p, 'pc-think'); } await answer(p, true); if (n === 1) { await p.waitForTimeout(300); await shot(p, 'pc-right'); } await p.keyboard.press('Enter'); await p.waitForTimeout(60); }
  check('result', /\d+ \/ \d+/.test(await p.textContent('.wk-sc')), (await p.textContent('.wk-sc')).trim()); await shot(p, 'pc-end', true);
  let s = await S(p); r = s.wk.all; const first = r.it.filter(x => !x.a && x.c === 'm' && x.k !== bg.k), w = s.wp;
  check('right once: 1 day out of 3, back tomorrow', first.every(x => w[x.k].s === 1 && w[x.k].d === '2026-12-25'), first.filter(x => w[x.k].s !== 1).map(x => x.k).join());
  if (bg.c === 'm') check('the missed one is at 0, tomorrow', w[bg.k].s === 0 && w[bg.k].d === '2026-12-25', JSON.stringify(w[bg.k]));
  check('the answers count for the questions too', r.it.filter(x => !x.q.startsWith('qf:')).every(x => s.q[x.q] && s.q[x.q].t >= T0) && r.it.filter(x => x.q.startsWith('qf:')).every(x => { const [, k, c] = x.q.split(':'); return s.qf[k].q[c]; }));
  await go(p, '#/'); check('home: done for today', /done for today/.test(await p.textContent('.wk-hm')));
  check('no error on the page', p.errs.length === 0, p.errs.join(' | '));

  // the next days: another device, the account's copy
  const dayN = async (st, k) => { const q = await open(b, { ...devices['iPhone 13'] }, '#/weak', st, T0 + k * DAY); return q; };
  let used = {}; first.forEach(x => { used[x.k] = [x.q]; });
  let ph = await dayN(s, 1); await shot(ph, 'phone-page', true); check('phone: no sideways scroll', await wide(ph) <= 0);
  await ph.click('#wkgo'); await ph.waitForSelector('#wkr', { timeout: 15000 }); await shot(ph, 'phone-question'); check('phone: no sideways scroll in a round', await wide(ph) <= 0);
  let r2 = (await S(ph)).wk.all; let same = r2.it.filter(x => used[x.k] && used[x.k].includes(x.q)).length;
  check('day 2: not the same questions again', same <= 3, `${same} of ${r2.it.filter(x => used[x.k]).length}`);
  check('day 2: the date is the day of the miss', !/2[45] Dec/.test(await ph.textContent('.wk-w')) || r2.it[0].k === bg.k || r2.it[0].c === 'f', (await ph.textContent('.wk-w')).trim());
  await answer(ph, false); await ph.waitForTimeout(700); await shot(ph, 'phone-miss', true); check('phone: no sideways scroll after a miss', await wide(ph) <= 0);
  await ph.click('#wkn'); n = 0; while (await ph.$('#wkr') && n++ < 40) { await answer(ph, true); await ph.click('#wkn'); await ph.waitForTimeout(40); }
  s = await S(ph); const two = Object.entries(s.wp).filter(([, y]) => y.s === 2); check('day 2: right on 2 days, back in 2 days', two.length > 5 && two.every(([, y]) => y.d === '2026-12-27'), two.length);
  ph = await dayN(s, 3); await ph.click('#wkgo'); await ph.waitForSelector('#wkr', { timeout: 15000 });
  r2 = (await S(ph)).wk.all; const third = r2.it.filter(x => x.c === 'm' && s.wp[x.k] && s.wp[x.k].s === 2);
  check('day 3: the question that was missed itself, options hidden, when it can be', third.some(x => x.h) && third.filter(x => x.h).some(x => x.q === x.k), third.map(x => (x.h ? 'h' : '-') + (x.q === x.k ? '=' : '~')).join(' '));
  n = 0; let th = 0; while (await ph.$('#wkr') && n++ < 40) { if (await ph.$('#wkv') && !th++) await shot(ph, 'phone-think'); await answer(ph, true); await ph.click('#wkn'); await ph.waitForTimeout(40); }
  s = await S(ph); check('day 3: fixed', Object.values(s.wp).filter(y => y.s === 3).length >= third.length, Object.values(s.wp).filter(y => y.s === 3).length);
  await ph.click('#wkk'); await ph.waitForTimeout(200); check('the page counts them', +(await ph.$$eval('.wk-k dd', l => l[2].textContent)) >= third.length);
  check('phone: no error', ph.errs.length === 0, ph.errs.join(' | '));

  const cov = await p.evaluate(async () => { const T = EFM2WEAK._t; await T.load(['sem1']); const l = T.all('sem1').l.filter((q, i) => i % 9 === 0 && !EFM2WEAK._t.off(q)); let a = 0, n = 0; for (const q of l) { const s = await T.passage(q); if (s && s.sec) a++; if (T.near(q).length) n++; } return [Math.round(100 * a / l.length), Math.round(100 * n / l.length)]; });
  check('Semiology: lines of the summary and another question on the idea, for most questions', cov[0] >= 70 && cov[1] >= 60, cov.join(' % / ') + ' %');

  // two devices on the same day, a reset, a new person, the eve of an exam
  const m = await p.evaluate(() => { const S = { wp: { a: { t: 5, s: 1 } }, wk: { all: { d: '2026-12-24', u: 5, i: 3, it: [1] } } }; EFM2WEAK.merge(S, { wp: { a: { t: 9, s: 2 }, b: { t: 1, s: 0 } }, wk: { all: { d: '2026-12-24', u: 9, i: 6, it: [1] } } }); const a = JSON.stringify(S); EFM2WEAK.drop(S, 6); return [a, Object.keys(S.wp).join()]; });
  check('merge: the last change wins; a reset drops the old', /"s":2/.test(m[0]) && /"i":6/.test(m[0]) && m[1] === 'a', m.join(' '));
  const nw = await open(b, { ...devices['iPhone 13'] }, '#/weak', null); check('a new person: a way to begin', /Quick fire/.test(await nw.textContent('.wk-go')) && nw.errs.length === 0); await shot(nw, 'phone-new');
  await go(nw, '#/'); check('a new person: no line on the home page', !(await nw.$('.wk-hm')));
  const ev = await open(b, { viewport: { width: 1024, height: 768 } }, '#/weak', progress(), Date.parse('2027-01-03T10:00:00Z')); await ev.click('#wkgo'); await ev.waitForSelector('#wkr', { timeout: 15000 });
  const re = (await S(ev)).wk.all.it.filter(x => /^(?:a3|aianat3|finanat3)/.test(x.k)).length; check('the day before Anatomy: Anatomy first', re >= 5, re);
  const af = await open(b, { viewport: { width: 1024, height: 768 } }, '#/weak', progress(), Date.parse('2027-01-05T10:00:00Z')); check('after its exam a module is gone', !/Anatomy/.test(await af.textContent('#app')) && af.errs.length === 0);
  const dk = await open(b, { viewport: { width: 820, height: 1180 }, colorScheme: 'dark' }, '#/weak/sem1', progress()); await shot(dk, 'dark-page', true); await dk.click('#wkgo'); await dk.waitForSelector('#wkr', { timeout: 15000 }); await answer(dk, false); await dk.waitForTimeout(600); await shot(dk, 'dark-miss', true);
  check('one module only', (await S(dk)).wk.sem1.it.every(x => mod(x.k) === 'sem1')); check('dark: no error', dk.errs.length === 0);
  await b.close(); const bad = results.filter(x => !x).length; console.log(`${results.length - bad}/${results.length}`); process.exit(bad ? 1 : 0);
})();
