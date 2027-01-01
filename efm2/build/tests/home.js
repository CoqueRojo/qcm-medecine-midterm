// The home page (SAM, 22 Dec 2026): what to do now, the six exams, the module picked opened in place, my progress, the search.
// Run: python3 -m http.server 8765 from the repo root, then: node home.js  (needs playwright)
const { chromium, devices } = require('playwright'), fs = require('fs'), vm = require('vm'), path = require('path');
const URL = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2];
const STUB = `let cb;window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f({uid:'U1',name:'Test Person',email:'t@x.com'}),10)},signIn(){return Promise.resolve()},signOut(){cb(null);return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let bad = 0; const ok = (c, m, i) => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + m, c || i === undefined ? '' : i); };
const M = {}, box = { EFM2: { add: m => { M[m.id] = m; }, more: (id, l) => { M[id].q.push(...l); } } }; box.window = box;
for (const f of ['anat3', 'vf', 'phy2', 'sem1', 'bioc', 'hist', 'mid25']) vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../data', f + '.js'), 'utf8'), box);
async function open(b, opt, when, S) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...opt }), p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await p.addInitScript(T => { const R = Date.now(), now = Date.now.bind(Date); Date.now = () => T + (now() - R); }, Date.parse(when));
  await p.addInitScript(s => { if (window !== top) return; if (!localStorage.getItem('efm2-v1')) { localStorage.setItem('efm2-v1', s); localStorage.setItem('efm2-owner', 'U1'); } }, JSON.stringify(S));
  await p.goto(URL + '#/'); await p.waitForTimeout(900); return p;
}
const stage = p => p.evaluate(() => ({ t: document.querySelector('.st-t h2').textContent, pc: parseInt(document.querySelector('.st-p b').textContent), subs: [...document.querySelectorAll('.hp-h b')].map(x => x.textContent), open: document.querySelectorAll('.hp.open').length, chap: (document.querySelector('.hd p b') || {}).textContent, doors: [...document.querySelectorAll('.hd-d a')].map(a => a.getAttribute('href')) }));
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
(async () => {
  const b = await chromium.launch(), T = '2026-12-22T10:00:00+01:00', t = Date.parse(T);
  // C1 of biochemistry finished (summary read and every prof question), C2 half; three days in a row
  const q = {}, log = []; const put = (x, k, r) => { q[x.id] = { a: 1, c: r, l: r, p: r, t: t - k * 864e5, k: r, f: r }; log.push([t - k * 864e5, x.id, r]); };
  const c1 = M.bioc.q.filter(x => x.ch === 'C1' && x.cat !== 'other' && x.a.length < x.o.length); c1.forEach((x, i) => put(x, i % 3, 1));
  log.sort((x, y) => x[0] - y[0]);
  const S = { q, ex: [], pref: {}, log, sum: { 'bioc-bc-C1': { u: 1 }, 'bioc-bc-C2': { u: 1 } } };
  const p = await open(b, { viewport: { width: 1280, height: 900 } }, T, S);
  ok(/Good morning, Test/.test(await p.textContent('h1')) && /13 days before Anatomy 3/.test(await p.textContent('.hm-h p')), 'greeting and days to the next exam');
  let s = await stage(p);
  ok(s.t === 'Anatomy 3' && s.subs.length === 3 && s.open === 1 && s.doors.length >= 3, 'the next exam is open, with its first part', JSON.stringify(s));
  ok(!(await p.$('.dplan')) && !/questions a day|Goal/.test(await p.textContent('#app')), 'no number of questions to do a day');
  // pick modules: tap, arrow keys
  await p.click('[data-hm="bioc"]'); await p.waitForTimeout(350); s = await stage(p);
  const chip = c => p.getAttribute(`[data-hc="${c}"]`, 'aria-label');
  ok(s.t === 'Clinical Biochemistry' && /100% done/.test(await chip('C1')) && await p.isVisible('.hc.ok[data-hc="C1"]'), 'a chapter read and with every question done is finished', await chip('C1'));
  ok(/ 50% done/.test(await chip('C2')) && / 0% done/.test(await chip('C3')), 'summary read only: half; nothing: 0', [await chip('C2'), await chip('C3')]);
  ok(s.pc >= 12 && s.pc <= 15, 'module: the mean of its 11 chapters on the final', s.pc);
  await p.focus('[data-hm="bioc"]'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300); s = await stage(p);
  ok(/History/.test(s.t) && await p.evaluate(() => document.activeElement.dataset.hm === 'hist'), 'arrow keys change the module and keep the focus');
  // parts and chapters open in place; every door leads to a real page
  await p.click('[data-hm="sem1"]'); await p.waitForTimeout(300); await p.click('[data-hs="end"]'); await p.waitForTimeout(250); await p.click('[data-hc="E2"]'); await p.waitForTimeout(150); s = await stage(p);
  ok(/Thyroid/.test(s.chap) && s.doors.includes('#/s3/sem1/end/summary/E2') && s.open === 1, 'a part, then a chapter, without leaving the page', JSON.stringify(s));
  await p.click('.hd-d a[href="#/s3/sem1/end/summary/E2"]'); await p.waitForTimeout(700); ok(/Thyroid/.test(await p.textContent('#app')) && !(await p.$('.hm')), 'the course opens');
  await p.goBack(); await p.waitForTimeout(700); s = await stage(p); ok(s.t === 'Semiology 1' && /Thyroid/.test(s.chap), 'coming back finds the same module and chapter', JSON.stringify(s));
  const dead = []; for (const m of Object.keys(M)) { await p.click(`[data-hm="${m}"]`); await p.waitForTimeout(280); for (const h of await p.$$eval('.st-a a', l => l.map(a => a.getAttribute('href')))) dead.push(h); }
  const tools = [...new Set(dead)]; dead.length = 0;
  for (const h of tools) { await p.evaluate(x => location.hash = x, h); await p.waitForTimeout(450); if (await p.$('.hm')) dead.push(h); }
  ok(tools.length >= 18 && !dead.length, `the ${tools.length} tool links of the modules lead somewhere`, dead);
  // progress and search
  await p.evaluate(() => location.hash = '#/'); await p.waitForTimeout(600);
  ok(/^3/.test(await p.textContent('.pr-k div:first-child dd')) && (await p.$$('[data-hd]')).length === 14, 'three days in a row, 14 days drawn');
  await p.click('[data-hd="2026-12-21"]'); ok(/Mon 21 Dec/.test(await p.textContent('#hmsay')) && /question/.test(await p.textContent('#hmsay')), 'a day tapped says its questions', await p.textContent('#hmsay'));
  await p.fill('#hmq', 'thyr'); const r = await p.$$eval('#hmr a', l => l.map(a => a.textContent.trim())); ok(r.length >= 3 && /Thyroid gland/.test(r[0]), 'search: thyroid chapters first', r);
  await p.fill('#hmq', '<img src=x onerror=window.H=1>'); ok(!(await p.evaluate(() => window.H)) && /No chapter/.test(await p.textContent('#hmr')), 'search: nothing found says so');
  await p.fill('#hmq', 'n4'); await p.keyboard.press('Enter'); await p.waitForTimeout(600); ok(/#\/s3\/anat3\/neuro\/summary\/N4/.test(await p.evaluate(() => location.hash)), 'search: Enter opens the first result', await p.evaluate(() => location.hash));
  // the calendar gives the next task
  await p.evaluate(() => location.hash = '#/cal'); await p.waitForTimeout(900); await p.evaluate(() => location.hash = '#/'); await p.waitForTimeout(600);
  ok(await p.isVisible('.hm-next .nx-t b') && /Calendar today/.test(await p.textContent('.hm-next .cal-l')), 'the next task of the calendar');
  ok(!p.errs.length, 'pc: no script error', p.errs); await p.context().close();
  // the evening before, the day of the exam, and after the last one
  for (const [when, re] of [['2027-01-03T20:00:00+01:00', /Anatomy 3 is tomorrow/], ['2027-01-04T08:00:00+01:00', /Anatomy 3 is today/], ['2027-01-04T13:00:00+01:00', /2 days before Vital/], ['2027-01-19T10:00:00+01:00', /Every exam is over/]]) { const x = await open(b, {}, when, { q: {}, ex: [], pref: {} }); const h = await x.textContent('.hm-h p'); ok(re.test(h) && !x.errs.length && await x.$('.hm-stage h2'), 'on ' + when.slice(0, 16), h + x.errs); await x.context().close(); }
  // phones: swipe, no sideways scroll, big enough targets
  for (const dev of ['iPhone 13', 'Galaxy S8']) for (const colorScheme of ['light', 'dark']) {
    const x = await open(b, { ...devices[dev], colorScheme }, T, S), tag = dev + ' ' + colorScheme;
    const slide = dx => x.evaluate(dx => { const el = document.querySelector('.hp-h'), t = q => new Touch({ identifier: 1, target: el, clientX: 200 + q, clientY: 300 }); el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [t(0)], changedTouches: [t(0)] })); el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], changedTouches: [t(dx)] })); }, dx);
    await slide(-120); await x.waitForTimeout(350); const s1 = await stage(x); await slide(120); await x.waitForTimeout(350); const s2 = await stage(x);
    ok(/Vital/.test(s1.t) && s2.t === 'Anatomy 3', tag + ': a swipe changes the module', s1.t + ' / ' + s2.t);
    ok((await wide(x)) <= 0, tag + ': nothing wider than the screen', await wide(x));
    const small = await x.evaluate(() => [...document.querySelectorAll('.hm button:not([data-hd]), .hm a, .hm input')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.height < 40 || r.width < 40); }).map(e => e.className + ' ' + e.textContent.trim().slice(0, 20)));
    ok(!small.length, tag + ': every target is 40 px or more', small);
    if (OUT) await x.screenshot({ path: `${OUT}/home-${dev.slice(0, 6)}-${colorScheme}.png`, fullPage: true });
    ok(!x.errs.length, tag + ': no script error', x.errs); await x.context().close();
  }
  await b.close(); console.log(bad ? 'SOME FAIL' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
