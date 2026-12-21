// "Who is online" (#/online, SAM 21 Dec 2026), with a stubbed Firebase: notes presence/<uid> kept here in Node.
// Run: python3 -m http.server 8765 from the repo root, then: node online.js  (needs playwright)
const { chromium } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html';
let PRES = {}, DENY = true;
const STUB = `
  let cb, cur = null;
  window.EFM2Account = {
    init(c, f) { cb = f; setTimeout(() => f(cur), 10); },
    signIn() { cur = { uid: window.NEXT_UID, name: 'User ' + window.NEXT_UID, email: window.NEXT_UID.toLowerCase() + '@gmail.com' }; cb(cur); return Promise.resolve(); },
    signOut() { cur = null; cb(null); return Promise.resolve(); },
    load() { return Promise.resolve(null); }, save() { return Promise.resolve(); },
    ping(uid, d) { return window.prPing(uid, d).then(r => { if (r === 'DENY') { const e = new Error('no'); e.code = 'permission-denied'; throw e; } }); },
    seen(since) { return window.prSeen(since).then(r => { if (r === 'DENY') { const e = new Error('no'); e.code = 'permission-denied'; throw e; } return r; }); } };`;
async function open(browser, ua) {
  const ctx = await browser.newContext(Object.assign({ serviceWorkers: 'block' }, ua ? { userAgent: ua } : {})), p = await ctx.newPage();
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.exposeFunction('prPing', async (uid, d) => { if (DENY) return 'DENY'; PRES[uid] = d; return 'ok'; });
  await p.exposeFunction('prSeen', async since => DENY ? 'DENY' : Object.entries(PRES).filter(([, d]) => d.t >= since).map(([uid, d]) => Object.assign({ uid }, d)));
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await p.goto(URL); await p.waitForTimeout(400);
  return p;
}
const signIn = async (p, uid) => { await p.evaluate(u => window.NEXT_UID = u, uid); await p.click('#gsign'); await p.waitForTimeout(700); };
const go = async (p, h, w = 400) => { await p.evaluate(x => location.hash = x, h); await p.waitForTimeout(w); };
const results = [];
const check = (name, ok, info) => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name, info || ''); };
(async () => {
  const b = await chromium.launch();
  const sam = await open(b), fr = await open(b, 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1');
  // 1. rules not published yet: notes are refused quietly, the page explains what to paste, with the owner's id
  await signIn(sam, 'SAM'); await go(sam, '#/online', 600);
  const lock = await sam.evaluate(() => ({ t: (document.querySelector('.onl-lock') || {}).textContent || '', r: (document.querySelector('#onlrules') || {}).textContent || '', link: !!document.querySelector('#side a[href="#/online"]') }));
  check('without the rules: owner box with rules for this account', /Only the owner/.test(lock.t) && lock.r.includes("request.auth.uid == 'SAM'") && lock.r.includes('match /progress/{uid}') && !lock.link, JSON.stringify(lock).slice(0, 200));
  // 2. rules published: each signed-in person leaves a note with the page they are on
  DENY = false;
  await signIn(fr, 'FRIEND'); await go(fr, '#/s3/anat3/ent/exam', 300);
  await fr.waitForTimeout(2200);
  await sam.reload(); await sam.waitForTimeout(500); await signIn(sam, 'SAM'); await go(sam, '#/', 300); await go(sam, '#/online', 900);
  const n = PRES.FRIEND || {};
  check('friend note: name, page, phone', n.n === 'User FRIEND' && /Prof questions/.test(n.w) && n.dv === 'phone' && n.off === false, JSON.stringify(n));
  const v = await sam.evaluate(() => ({ n: document.querySelector('.onl-hero b').textContent, rows: [...document.querySelectorAll('.onl-list li.live')].map(li => li.textContent.replace(/\s+/g, ' ').trim()), link: !!document.querySelector('#side a[href="#/online"]') }));
  check('owner sees 2 online with the friend page', v.n === '2' && v.rows.some(r => /User FRIEND/.test(r) && /Prof questions/.test(r)) && v.rows.some(r => /you/.test(r)), JSON.stringify(v));
  check('menu link for the owner', v.link);
  // 3. the friend locks the phone: the note says off and the friend moves to "Earlier"
  await fr.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await fr.waitForTimeout(300);
  // and an old note (10 min) is not online
  PRES.OLD = { n: 'Old visitor', e: 'old@gmail.com', ph: '', t: Date.now() - 600000, s: Date.now() - 900000, w: 'Home', dv: 'computer', off: false };
  await go(sam, '#/', 300); await go(sam, '#/online', 900);
  const v2 = await sam.evaluate(() => ({ n: document.querySelector('.onl-hero b').textContent, earlier: [...document.querySelectorAll('.onl-list li:not(.live)')].map(li => li.textContent.replace(/\s+/g, ' ').trim()) }));
  check('locked phone and old note are not online', PRES.FRIEND.off === true && v2.n === '1' && v2.earlier.length === 2 && v2.earlier.some(r => /Old visitor/.test(r) && /last seen/.test(r)), JSON.stringify(v2));
  // 4. a QCM page is named with its question number
  await fr.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); });
  await fr.click('[data-go="practice"]').catch(() => { }); await fr.waitForTimeout(400);
  await fr.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await fr.waitForTimeout(300);
  check('QCM note says question n/N', /^QCM · .* · question 1\/\d+/.test(PRES.FRIEND.w) && PRES.FRIEND.off === false, PRES.FRIEND.w);
  // 5. someone else has no menu link and no list
  DENY = true; await go(fr, '#/online', 600); DENY = false;
  const f = await fr.evaluate(() => ({ lock: !!document.querySelector('.onl-lock'), list: !!document.querySelector('.onl-list'), link: !!document.querySelector('#side a[href="#/online"]') }));
  check('not the owner: no list, no link', f.lock && !f.list && !f.link, JSON.stringify(f));
  for (const x of [sam, fr]) if (x.errs.length) check('no page error', false, x.errs.join(' | '));
  await b.close();
  process.exit(results.every(Boolean) ? 0 : 1);
})();
