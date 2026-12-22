// Flashcards with a review date per card (spaced repetition) and the page "Cards due today" (#/cards), every module.
// Run: python3 -m http.server 8765 from the repo root, then: node cards.js [shots dir]  (needs playwright)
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
const hash = (p, h) => p.evaluate(x => location.hash = x, h);
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const sumOf = key => { const d = STORE.u1; return d ? (JSON.parse(d.J).sum || {})[key] || {} : {}; };
async function answer(p, ok) { await p.click('#deck .fcardx'); await p.waitForTimeout(80); await p.click(ok ? '#deck .fbtn .got' : '#deck .fbtn .again'); await p.waitForTimeout(150); }
const badge = async p => { await p.click('#side [data-fly="tools"]'); const t = await p.$eval('#side a[href="#/cards"] small', x => x.textContent).catch(() => ''); await p.click('#side [data-fly="tools"]'); return t; };

(async () => {
  const b = await chromium.launch();
  const K = 'bioc-bc-C1';
  // ---- 1. in a summary: knew card A, missed card B ----
  const pc = await device(b, 'PC', '2026-12-17T10:00:00+01:00');
  await pc.goto(URL + '#/s3/bioc/bc/summary/C1'); await pc.waitForTimeout(1500);
  const ctx0 = await pc.textContent('#deck .fctx');
  check('a card never seen says "new card"', /new card/.test(ctx0), ctx0);
  await answer(pc, true);    // card 0: box 1, back in 1 day
  await answer(pc, false);   // card 1: box 0, again today
  await pc.waitForTimeout(1800);
  const r1 = sumOf(K), now1 = Date.parse('2026-12-17T10:00:00+01:00');
  check('knew it: box 1, review date tomorrow', r1.fc && r1.fc[0] === 1 && Math.abs(r1.fd[0] - now1 - 864e5) < 5 * 60e3, JSON.stringify(r1.fd));
  check('missed: box 0, review date today', r1.fc[1] === 0 && r1.fd[1] - now1 < 30 * 60e3);
  const meta = await pc.textContent('#deck .fmeta');
  check('the deck says how many are due today', /1 due today/.test(meta), meta);
  await pc.screenshot({ path: `${SHOTS}/cards-summary-pc.png` });

  // ---- 2. Cards due today: the missed card, in the menu, on the home page ----
  await hash(pc, '#/'); await pc.waitForTimeout(700);
  check('menu: Cards due today with 1', (await badge(pc)) === '1', await badge(pc));
  await hash(pc, '#/stats'); await pc.waitForTimeout(600);
  const fcl = await pc.textContent('#today .dp-fc').catch(() => '');
  check('Today card: 1 flashcard due today', /1 flashcard/.test(fcl), fcl);
  await hash(pc, '#/cards'); await pc.waitForTimeout(1200);
  const h1 = await pc.textContent('.phead p:last-child');
  check('#/cards: 1 card from 1 chapter', /^1 card from 1 chapter/.test(h1), h1);
  check('#/cards: the card carries its module and chapter', /Biochemistry C1/.test(await pc.textContent('#deck .fctx')));
  await pc.screenshot({ path: `${SHOTS}/cards-due-pc.png` });
  await answer(pc, true);
  const done = await pc.textContent('#deck .fdone').catch(() => '');
  check('#/cards: done after the 1 card', /All the cards due today are done/.test(done), done);
  await pc.waitForTimeout(1800);
  check('the reviewed card goes to tomorrow', sumOf(K).fc[1] === 1 && sumOf(K).fd[1] - now1 > 20 * 36e5);

  // ---- 3. the next day, on the iPhone: both cards are due ----
  const ph = await device(b, 'iPhone', '2026-12-18T12:00:00+01:00', 'iPhone 13');
  await ph.goto(URL + '#/cards'); await ph.waitForTimeout(1600);
  const h2 = await ph.textContent('.phead p:last-child');
  check('next day: 2 cards due', /^2 cards from 1 chapter/.test(h2), h2);
  check('iPhone: nothing wider than the screen', (await wide(ph)) <= 0);
  await ph.screenshot({ path: `${SHOTS}/cards-due-iphone.png` });
  await answer(ph, true); await answer(ph, true); await ph.waitForTimeout(1800);
  check('knew it twice: box 2, back in 3 days', sumOf(K).fc[0] === 2 && Math.round((sumOf(K).fd[0] - Date.parse('2026-12-18T12:00:00+01:00')) / 864e5) === 3);

  // ---- 4. cards from before review dates, and several modules ----
  const old = Date.parse('2026-12-07T10:00:00+01:00');
  STORE = { u1: { app: 'efm2', v: 3, J: JSON.stringify({ q: {}, ex: [], pref: {}, sum: {
    'anat3-neuro-N4': { fc: { 0: 2, 1: 5, 2: 0 }, t: old },          // box 2 (3 days) and box 0: due; box 5 (30 days): not yet
    'sem1-res-R1a': { fc: { 0: 1 }, fd: { 0: Date.parse('2026-12-17T08:00:00+01:00') }, t: old },
    'bioc-bc-C2': { fc: { 0: 1 }, fd: { 0: Date.parse('2026-12-25T08:00:00+01:00') }, t: old } } }), X: 'null', t: 1 } };
  const tab = await device(b, 'iPad', '2026-12-17T10:00:00+01:00', 'iPad (gen 7)');
  await tab.goto(URL + '#/cards'); await tab.waitForTimeout(1800);
  const h3 = await tab.textContent('.phead p:last-child'), rows = await tab.$$eval('.cdl li', l => l.map(x => x.textContent.replace(/\s+/g, ' ').trim()));
  check('old cards without a date: due from their box', /^3 cards from 2 chapters/.test(h3), h3);
  check('two modules in the list, not the card due on 25 Dec', rows.length === 2 && rows.some(r => /N4/.test(r)) && rows.some(r => /R1a/.test(r)) && !rows.some(r => /C2/.test(r)), rows.join(' | '));
  check('iPad: nothing wider than the screen', (await wide(tab)) <= 0);
  await tab.screenshot({ path: `${SHOTS}/cards-due-ipad.png` });
  await tab.evaluate(() => document.body.dataset.x = 1);
  await hash(tab, '#/s3/anat3/neuro/summary/N4'); await tab.waitForTimeout(1500);
  const m4 = await tab.textContent('#deck .fmeta'), c4 = await tab.textContent('#deck .fctx');
  check('summary deck: due cards first', /2 due today/.test(m4) && /due today/.test(c4), m4 + ' / ' + c4);
  // black theme
  await tab.evaluate(() => localStorage.setItem('efm2-theme', 'dark')); await tab.reload(); await tab.waitForTimeout(1500);
  await hash(tab, '#/cards'); await tab.waitForTimeout(1500);
  await tab.screenshot({ path: `${SHOTS}/cards-due-ipad-dark.png` });
  check('no page error', !errs.length, errs.join(' | '));
  await b.close();
  console.log(results.every(Boolean) ? 'ALL PASS' : 'SOME FAIL'); process.exit(results.every(Boolean) ? 0 : 1);
})();
