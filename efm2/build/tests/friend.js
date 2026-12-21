// A new person signs in on a phone: sign-in screens, slow network, old saved data, QCM, zoom.
// Run: python3 -m http.server 8765 from the repo root, then: node friend.js  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html';
let DB = {}, DELAY = 0, SIGNIN_ERR = null;
const STUB = `
  let cb, eb, cur = null;
  window.EFM2Account = {
    init(c, f, e) { cb = f; eb = e; setTimeout(() => f(cur), 10); },
    signIn() { if (window.SIGNIN_ERR) { const e = new Error('x'); e.code = window.SIGNIN_ERR; return Promise.reject(e); }
      cur = { uid: 'FRIEND', name: 'Friend', email: 'friend@example.com' }; cb(cur); return Promise.resolve(); },
    signOut() { cur = null; cb(null); return Promise.resolve(); },
    load(uid) { return window.dbLoad(uid); },
    save(uid, d) { return window.dbSave(uid, d); } };`;
async function open(b, opts = {}) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...({ ...devices[opts.dev || 'iPhone 13'], ...(opts.ua ? { userAgent: opts.ua } : {}) }) });
  if (opts.local) await ctx.addInitScript(l => { if (!sessionStorage.getItem('seeded')) { for (const [k, v] of Object.entries(l)) localStorage.setItem(k, v); sessionStorage.setItem('seeded', 1); } }, opts.local);
  const p = await ctx.newPage();
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.exposeFunction('dbLoad', async uid => { if (DELAY) await new Promise(r => setTimeout(r, DELAY)); return DB[uid] ? JSON.parse(JSON.stringify(DB[uid])) : null; });
  await p.exposeFunction('dbSave', async (uid, d) => { DB[uid] = d; });
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await p.goto(URL + (opts.hash || '')); await p.waitForTimeout(400);
  return p;
}
const results = [];
const check = (name, ok, info) => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name, info || ''); };
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
(async () => {
  const b = await chromium.launch(), pages = [];
  // 1. app browsers (Instagram…) get told to open Safari / Chrome
  let p = await open(b, { ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0' }); pages.push(p);
  check('Instagram browser: open-in-Safari help', await p.isVisible('.inapp'), await p.textContent('.inapp').catch(() => ''));
  p = await open(b); pages.push(p);
  check('normal Safari: no app-browser help', !(await p.isVisible('.inapp')));
  // 2. a blocked Google window gives a clear message and a working button
  await p.evaluate(() => window.SIGNIN_ERR = 'auth/popup-blocked'); await p.click('#gsign'); await p.waitForTimeout(300);
  const err = await p.textContent('.err').catch(() => '');
  check('blocked pop-up: clear message, button usable', /blocked the Google window/.test(err) && await p.isEnabled('#gsign'), err);
  await p.evaluate(() => window.SIGNIN_ERR = null);
  // 3. slow network: the site opens after ~6 s, the saved progress arrives later and is kept
  DB = { FRIEND: { app: 'efm2', S: { q: { a3000: { a: 1, c: 1, l: 1, t: 5 } }, ex: [], pref: {} }, t: 1 } }; DELAY = 8000;
  await p.click('#gsign'); await p.waitForTimeout(7000);
  const opened = await p.evaluate(() => !document.body.classList.contains('gate') && !!document.querySelector('.monitor.short'));
  await p.waitForTimeout(3500); DELAY = 0;
  const local = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('efm2-v1') || '{"q":{}}').q));
  check('slow network: site opens, saved progress merged', opened && local.includes('a3000'), JSON.stringify({ opened, local }));
  // 4. a chapter without prof questions does not lock the QCM at "0 questions"
  await p.evaluate(() => location.hash = '#/s3/phy2/mus/exam/M4'); await p.waitForTimeout(400);
  let t = await p.textContent('[data-go="practice"]'), note = await p.textContent('.nomatch').catch(() => '');
  check('chapter with no question: other chapters shown', /Start · [1-9]/.test(t) && /no prof question yet/.test(note), t + ' | ' + note);
  await p.evaluate(() => location.hash = '#/s3/phy2/mus/exam'); await p.waitForTimeout(300);
  t = await p.textContent('[data-go="practice"]');
  check('coming back later: still questions', /Start · [1-9]/.test(t), t);
  // 5. "None" then reset
  await p.click('[data-none]'); await p.waitForTimeout(200);
  await p.click('[data-reset]'); await p.waitForTimeout(200);
  t = await p.textContent('[data-go="practice"]');
  check('no match: one tap shows all again', /Start · [1-9]/.test(t), t);
  // 6. a full practice run and an exam run, on the phone
  await p.click('[data-go="practice"]'); await p.waitForTimeout(300);
  for (let i = 0; i < 3; i++) { await p.click('.opt >> nth=1'); await p.click('[data-check]'); await p.waitForTimeout(150); const nx = await p.$('[data-next]'); if (nx) { await nx.click(); await p.waitForTimeout(150); } }
  const w1 = await wide(p);
  await p.evaluate(() => location.hash = '#/s3/anat3/ent/exam'); await p.waitForTimeout(300);
  await p.click('details#fbox summary'); await p.click('label:has([data-ev="0"])'); await p.waitForTimeout(250); if (!(await p.isVisible('#exn'))) await p.click('details#fbox summary'); await p.selectOption('#exn', '10'); await p.click('[data-go="exam"]'); await p.waitForTimeout(300);
  for (let i = 0; i < 9; i++) { await p.click('.opt >> nth=0'); await p.click('[data-next]'); await p.waitForTimeout(80); }
  await p.click('[data-submit]'); await p.waitForTimeout(500);
  const res = await p.textContent('#app');
  check('practice + exam on a phone, nothing wider than the screen', w1 <= 0 && (await wide(p)) <= 0 && /\d/.test(res), 'wide=' + w1);
  await p.evaluate(() => location.hash = '#/stats'); await p.waitForTimeout(400);
  check('progress page after answers', (await wide(p)) <= 0 && (await p.textContent('#app')).length > 50);
  // 7. selects are 16 px on a phone (no auto zoom on iPhone)
  await p.evaluate(() => location.hash = '#/s3/anat3/ent/exam'); await p.waitForTimeout(300);
  const fs = await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#exn')).fontSize));
  check('exam selects at 16 px on a phone', fs >= 16, fs + 'px');
  // 8. old saved data from an earlier version of the site
  for (const x of pages) await x.context().close();   // the earlier phones would keep saving their own QCM into the same account
  DB = {};   // a fresh account: since 13 Dec the account also carries the last QCM, which would replace this old one
  p = await open(b, { dev: 'Pixel 5', hash: '#/q', local: { 'efm2-owner': 'FRIEND', 'efm2-v1': JSON.stringify({ q: { a3000: { a: 1, c: 0, l: 0, t: 3 } } }), 'efm2-sess': JSON.stringify({ mod: 'anat3', ids: ['a3000', 'zzz-gone', 'a3001'], i: 7, mode: 'practice', title: 'Old', done: false }) } }); pages.push(p);
  await p.click('#gsign'); await p.waitForTimeout(600);
  await p.evaluate(() => location.hash = '#/q'); await p.waitForTimeout(400);
  const ok8 = await p.isVisible('.opt'); if (ok8) { await p.click('.opt >> nth=0'); await p.click('[data-check]'); await p.waitForTimeout(200); }
  check('old saved session opens without error', ok8 && await p.isVisible('.verdict'));
  // 9. long summaries fit the narrowest phone
  p = await open(b, { dev: 'Galaxy S8' }); pages.push(p); await p.click('#gsign'); await p.waitForTimeout(500);
  const bad = [];
  for (const h of ['#/', '#/s3', '#/s3/sem1/res/summary/R1b', '#/s3/sem1/car/summary/C6', '#/s3/sem1/end/summary/E4b', '#/radar', '#/stats']) { await p.evaluate(x => location.hash = x, h); await p.waitForTimeout(450); if ((await wide(p)) > 0) bad.push(h); }
  check('360 px phone: no sideways scroll', !bad.length, bad.join(' '));
  for (const x of pages) if (x.errs.length) check('no page error', false, x.errs.join(' | '));
  await b.close();
  process.exit(results.every(Boolean) ? 0 : 1);
})();
