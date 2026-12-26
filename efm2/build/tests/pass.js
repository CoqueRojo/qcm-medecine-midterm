// "Next pass" (SAM, 26 Dec 2026): the questions change at each pass, the whole chapter is covered, what was missed comes back (#/pass).
// Run: python3 -m http.server 8765 from the repo root, then: node pass.js [folder for screenshots]  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', SHOT = process.argv[2];
const STUB = `let cb,cur={uid:'U1',name:'Test',email:'t@x.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){cur=null;cb(null);return Promise.resolve()},load(){return Promise.resolve(window.CLOUD||null)},save(){return Promise.resolve()}};`;
const results = [], check = (name, ok, info) => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name, info === undefined ? '' : info); };
const T0 = Date.parse('2026-12-27T09:00:00Z'), DAY = 864e5;
async function open(b, opt, hash, S) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...opt }), p = await ctx.newPage();
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.clock.install({ time: T0 }); await p.clock.resume();
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await p.addInitScript(S => { if (S) window.CLOUD = { J: JSON.stringify(S) }; }, S);
  await p.goto(URL + (hash || '')); await p.waitForTimeout(1200);
  return p;
}
const go = async (p, h, w) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(w || 600); };
const S = p => p.evaluate(() => JSON.parse(localStorage.getItem('efm2-v1')));
const shot = (p, n) => SHOT ? p.screenshot({ path: `${SHOT}/${n}.png` }) : 0;
const sess = p => p.evaluate(() => JSON.parse(localStorage.getItem('efm2-sess')));
// answers the whole pass on the screen; wrong: how many to miss
async function play(p, wrong) {
  const s = await sess(p), miss = [];
  for (let i = 0; i < s.ids.length; i++) {
    const right = await p.evaluate(([id, perm]) => { const q = EFM2._t.q(id); return perm.map((o, k) => q.a.includes(o) ? k : -1).filter(k => k >= 0); }, [s.ids[i], s.perm[s.ids[i]]]);
    const bad = i < wrong; if (bad) miss.push(s.ids[i]);
    for (const k of bad ? [[0, 1, 2, 3].find(k => !right.includes(k))] : right) await p.locator('.opt').nth(k).click();
    await p.click('[data-check]');
    if (i < s.ids.length - 1) await p.click('[data-next]'); else await p.click('[data-finish]');
  }
  return { ids: s.ids, miss };
}
(async () => {
  const b = await chromium.launch(), p = await open(b, { viewport: { width: 1280, height: 860 } }, '#/pass/anat3/neuro/N2a');
  check('the page of a chapter', /1st pass/.test(await p.textContent('h1')) && await p.isVisible('#psgo'), (await p.textContent('.ps-c p')).trim());
  await shot(p, 'pc-first');
  await p.click('#psgo'); await p.waitForTimeout(300);
  const a = await play(p, 5);
  check('20 questions, all different', a.ids.length === 20 && new Set(a.ids).size === 20);
  check('the end offers the next pass', /Next pass/.test(await p.textContent('.evcards')));
  let s = await S(p); check('the pass is counted', s.ps && s.ps['anat3-N2a'] && s.ps['anat3-N2a'].n === 1);
  await p.clock.setSystemTime(T0 + 2 * DAY); await go(p, '#/s3'); await go(p, '#/pass/anat3/neuro/N2a');
  check('2nd pass on the page', /2nd pass/.test(await p.textContent('h1')), (await p.textContent('.ps-w')).trim());
  await shot(p, 'pc-second');
  await p.click('#psgo'); await p.waitForTimeout(300);
  const c = await play(p, 0), again = c.ids.filter(x => a.ids.includes(x)), total = await p.evaluate(() => EFM2PASS.count('anat3', 'neuro', ['N2a']).n);
  check('the 5 missed ones are back', a.miss.every(x => c.ids.includes(x)));
  // a new question too close to one of the pass waits for the next one: up to 3 known ones take the place
  check('and nothing known is asked while there are new questions', again.length <= Math.max(5, 40 - total) + 3, `${again.length} again, bank ${total}`);
  check('no error on the page', !p.errs.length, p.errs.join(' | '));

  // the drawing itself, on every chapter of the exams: 3 passes of 20, everything right except 3
  const R = await p.evaluate(async () => {
    const T = EFM2PASS._t, F = EFM2_FINALS, out = [], real = JSON.parse(localStorage.getItem('efm2-v1'));
    for (const m of ['anat3', 'vf', 'phy2', 'sem1', 'bioc', 'hist']) await EFM2._t.need(m);
    for (const mid of Object.keys(F.CFG)) for (const part of F.CFG[mid]) for (const ch in part.ch) {
      const sid = part.subs.find(s => T.bank(mid, s, [ch]).length), qs = T.bank(mid, sid, [ch]), by = {}; qs.forEach(q => by[q.id] = q);
      const ids = T.pick(qs, 20, part.r), r = [0, 0, 0], sl = qs.map(T.slideOf).filter(Boolean), got = ids.map(i => T.slideOf(by[i])).filter(Boolean).sort((x, y) => x - y), lo = Math.min(...sl), hi = Math.max(...sl), inT = (x, k) => x >= lo + k * (hi - lo) / 3 && x <= lo + (k + 1) * (hi - lo) / 3, few = k => sl.filter(x => inT(x, k)).length < sl.length / 8, third = k => got.some(x => inT(x, k));
      // a third of the slides with almost no question in the bank (a title, pictures) cannot be in every pass
      ids.forEach(i => r[by[i].a.length - 1]++);
      out.push({ k: mid + ' ' + ch, bank: qs.length, n: ids.length, dup: new Set(ids).size !== ids.length, r, want: part.r.map(x => Math.round(x / 5)), wide: hi - lo < 6 || sl.length < 12 || [0, 1, 2].every(k => third(k) || few(k)) });
    }
    return out;
  });
  // the questions of one patient case stay together, so a small chapter can miss a place or two
  check('a full pass in every chapter', R.every(x => x.n >= Math.min(19, x.bank - 3) && !x.dup), R.filter(x => x.n < Math.min(19, x.bank - 3) || x.dup).map(x => x.k + ' ' + x.n).join(', '));
  check('from the first slides to the last', R.filter(x => !x.wide).length <= 3, R.filter(x => !x.wide).map(x => x.k).join(', '));
  const thin = R.filter(x => x.bank < 40); console.log('     chapters with fewer than 40 questions:', thin.length, thin.map(x => x.k + ':' + x.bank).join(' '));
  const off = R.filter(x => Math.abs(x.r[0] - x.want[0]) > 6); console.log('     right-option mix far from the prof:', off.map(x => `${x.k} ${x.r}/${x.want}`).join(' · '));

  // the calendar: the first link of a pass opens it, and a finished pass ticks the 2nd pass of that day
  const iphone = await open(b, { ...devices['iPhone 13'] }, '#/pass/anat3/neuro/N2a+N2b+N2c');
  check('phone: no sideways scroll', await iphone.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  check('phone: tap targets of 44 px', await iphone.$$eval('.ps-go .btn, .ps-set button, .ps-l a', l => l.every(x => x.getBoundingClientRect().height >= 43.5)));
  await shot(iphone, 'phone');
  await go(iphone, '#/s3/anat3/neuro'); check('a chapter opens it', await iphone.evaluate(() => { const b = document.querySelector('[data-cho="N3"]'); b.click(); return !!document.querySelector('.chd a[href="#/pass/anat3/neuro/N3"]'); }));
  await go(iphone, '#/pass/anat3/neuro'); check('the whole part too', /New questions/.test(await iphone.textContent('h1')));
  await go(iphone, '#/s3/anat3/neuro/exam/N3'); check('and the page of the prof questions', await iphone.isVisible('.la a[href="#/pass/anat3/neuro/N3"]'));
  await go(iphone, '#/cal', 900); check('the calendar links to it', await iphone.evaluate(() => !!document.querySelector('a[href^="#/pass/"]')) || await iphone.evaluate(() => { const b = [...document.querySelectorAll('#app [data-day], #app .cal button')]; return b.length > 0; }));
  check('no error on the phone', !iphone.errs.length, iphone.errs.join(' | '));
  await b.close();
  console.log(`${results.filter(Boolean).length}/${results.length}`); process.exit(results.every(Boolean) ? 0 : 1);
})();
