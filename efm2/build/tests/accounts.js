// Account sync tests with a stubbed Firebase (shared fake cloud kept here in Node).
// Run: python3 -m http.server 8765 from the repo root, then: node accounts.js  (needs playwright)
const { chromium } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html';
let DB = {}, FAIL_LOAD = false, DELAY = {};
const STUB = `
  let cb, cur = null;
  window.EFM2Account = {
    init(c, f) { cb = f; setTimeout(() => f(cur), 10); },
    signIn() { cur = { uid: window.NEXT_UID, name: 'User ' + window.NEXT_UID }; cb(cur); return Promise.resolve(); },
    signOut() { cur = null; cb(null); return Promise.resolve(); },
    load(uid) { return window.dbLoad(uid).then(r => { if (r === 'FAIL') throw new Error('offline'); return r; }); },
    save(uid, d) { return window.dbSave(uid, d); } };`;
async function open(browser) {
  const ctx = await browser.newContext({ serviceWorkers: 'block' }), p = await ctx.newPage();
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.exposeFunction('dbLoad', async uid => { if (DELAY[uid]) await new Promise(r => setTimeout(r, DELAY[uid])); return FAIL_LOAD ? 'FAIL' : (DB[uid] ? JSON.parse(JSON.stringify(DB[uid])) : null); });
  await p.exposeFunction('dbSave', async (uid, d) => { DB[uid] = d; });
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await p.goto(URL); await p.waitForTimeout(400);
  return p;
}
const signIn = async (p, uid, wait = 600) => { await p.evaluate(u => window.NEXT_UID = u, uid); await p.click('#gsign'); await p.waitForTimeout(wait); };
const signOut = async p => { await p.click('#me'); await p.click('#me'); await p.waitForTimeout(500); };
async function answer(p, sub = 'ent') {   // answers the first question of a sub-module
  await p.evaluate(s => location.hash = '#/s3/anat3/' + s + '/exam', sub); await p.waitForTimeout(300);
  await p.click('[data-go="practice"]'); await p.waitForTimeout(200);
  await p.click('.opt >> nth=0'); await p.click('[data-check]'); await p.waitForTimeout(1800);
}
const SQ = d => (d.J ? JSON.parse(d.J) : d.S).q;   // the account copy is one JSON text since 7 Dec 2026
const nq = d => d ? Object.keys(SQ(d)).length : 0;
const results = [];
const check = (name, ok, info) => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name, info || ''); };
(async () => {
  const b = await chromium.launch();
  // 1. a second account on the same browser does not get the first one's progress
  DB = {}; let p = await open(b);
  await signIn(p, 'A'); await answer(p); await signOut(p); await signIn(p, 'B');
  check('second account starts clean', nq(DB.A) === 1 && nq(DB.B) === 0, JSON.stringify({ A: nq(DB.A), B: nq(DB.B) }));
  // 2. a failed read never overwrites the cloud
  DB = { C: { app: 'efm2', S: { q: { a3000: { a: 1, c: 1, l: 1, t: 1 }, a3001: { a: 1, c: 0, l: 0, t: 2 } }, ex: [], pref: {} }, t: 1 } };
  p = await open(b); FAIL_LOAD = true; await signIn(p, 'C'); await answer(p); FAIL_LOAD = false;
  check('failed read keeps the cloud copy', nq(DB.C) === 2 && SQ(DB.C).a3000.t === 1, JSON.stringify(Object.keys(SQ(DB.C))));
  // 3. a slow sign-in that finishes after another account signed in is dropped
  DB = { D: { app: 'efm2', S: { q: { a3005: { a: 1, c: 1, l: 1, t: 5 } }, ex: [], pref: {} }, t: 1 } };
  p = await open(b); DELAY = { D: 1500 };
  await signIn(p, 'D', 50); await p.evaluate(() => { window.NEXT_UID = 'E'; }); await p.evaluate(() => window.EFM2Account.signIn()); await p.waitForTimeout(2200); DELAY = {};
  const local = await p.evaluate(() => Object.keys((JSON.parse(localStorage.getItem('efm2-v1') || '{"q":{}}')).q));
  check('slow sign-in does not leak into the next account', !local.includes('a3005') && !(DB.E && SQ(DB.E).a3005), JSON.stringify({ local, E: DB.E ? Object.keys(SQ(DB.E)) : null }));
  // 4. two devices, same account: both answers stay in the cloud
  DB = {}; const p1 = await open(b), p2 = await open(b);
  await signIn(p1, 'F'); await signIn(p2, 'F');
  await answer(p1, 'ent'); await answer(p2, 'neuro');
  check('two devices keep both answers', nq(DB.F) === 2, JSON.stringify(Object.keys(SQ(DB.F))));
  for (const x of [p, p1, p2]) if (x.errs.length) check('no page error', false, x.errs.join(' | '));
  await b.close();
  process.exit(results.every(Boolean) ? 0 : 1);
})();
