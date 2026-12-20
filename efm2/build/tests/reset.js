// "Reset my progress" with another device left open on the same Google account (bug of the 17 Dec 2026 audit).
// The reset date stays with the progress: no device may bring back the answers, exams, flashcards or QCM from before it.
// Run: python3 -m http.server 8765 from the repo root, then: node reset.js [shots dir]  (needs playwright)
const { chromium, devices } = require('playwright');
const SHOTS = process.argv[2] || '/tmp';
const URL = 'http://localhost:8765/efm2/index.html';
let STORE = {}, WRITES = 0;
const FAKE = `window.EFM2Account={init(c,onUser){setTimeout(()=>onUser({uid:'u1',name:'Sam',email:'sam@example.com',photo:''}),30)},signIn(){},signOut(){},
 async load(uid){return await window.__load(uid)},
 async save(uid,d){const nested=(x,inArr)=>Array.isArray(x)?(inArr||x.some(y=>nested(y,true))):(x&&typeof x==='object'?Object.values(x).some(y=>nested(y,false)):false);
   if(nested(d,false)) throw new Error('Nested arrays are not supported'); await window.__save(uid,JSON.parse(JSON.stringify(d)))}};`;
const results = []; const check = (n, ok, i) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n, i === undefined ? '' : i); };
const errs = [];
async function device(b, name, dev) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? { ...devices[dev] } : { viewport: { width: 1440, height: 900 } }) });
  await ctx.exposeFunction('__load', uid => STORE[uid] || null);
  await ctx.exposeFunction('__save', (uid, d) => { STORE[uid] = d; WRITES++; });
  await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={projectId:"x"};' }));
  await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
  await ctx.route('**fonts.g**', r => r.abort());
  await ctx.route('**youtube**', r => r.abort());
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message));
  p.dev = name;
  return p;
}
// what a device holds on its own, and what the account holds
const local = p => p.evaluate(() => {
  const S = JSON.parse(localStorage.getItem('efm2-v1') || '{"q":{}}'), X = JSON.parse(localStorage.getItem('efm2-sess') || 'null');
  const fc = Object.values(S.sum || {}).filter(r => r.fc && Object.keys(r.fc).length).length;
  return { q: Object.values(S.q || {}).filter(r => r.a).length, ex: (S.ex || []).length, log: (S.log || []).length, fc, r0: S.r0 || 0, sess: !!(X && X.ids && X.ids.length) };
});
const cloud = () => {
  const d = STORE.u1; if (!d) return null;
  const S = JSON.parse(d.J), X = d.X ? JSON.parse(d.X) : null;
  return { q: Object.values(S.q || {}).filter(r => r.a).length, ex: (S.ex || []).length, log: (S.log || []).length,
    fc: Object.values(S.sum || {}).filter(r => r.fc && Object.keys(r.fc).length).length, r0: S.r0 || 0, sess: !!(X && X.ids && X.ids.length), xt: X ? X.t : 0 };
};
const hash = (p, h) => p.evaluate(x => location.hash = x, h);
const back = async p => { await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(900); };
async function practice(p, n) {
  for (let i = 0; i < n; i++) { await p.click('.opt >> nth=0'); await p.click('[data-check]'); await p.waitForTimeout(120); const nx = await p.$('[data-next]'); if (nx) { await nx.click(); await p.waitForTimeout(120); } }
}
async function flashcard(p) {
  await hash(p, '#/s3/bioc/bc/summary/C1'); await p.waitForTimeout(1200);
  const c = await p.$('.fcardx'); if (!c) return false;
  await c.scrollIntoViewIfNeeded(); await c.click(); await p.waitForTimeout(100); await p.click('.fbtn .got'); await p.waitForTimeout(200);
  return true;
}
async function exam(p) {
  await hash(p, '#/s3/anat3/ent/exam'); await p.waitForTimeout(500);
  await p.click('details#fbox summary'); await p.click('label:has([data-ev="0"])'); await p.waitForTimeout(250); if (!(await p.isVisible('#exn'))) await p.click('details#fbox summary'); await p.selectOption('#exn', '10'); await p.click('[data-go="exam"]'); await p.waitForTimeout(400);
  for (let i = 0; i < 9; i++) { await p.click('.opt >> nth=0'); await p.click('[data-next]'); await p.waitForTimeout(60); }
  await p.click('.opt >> nth=0'); await p.click('[data-submit]'); await p.waitForTimeout(100); await p.click('[data-submit]'); await p.waitForTimeout(600);
}
async function reset(p) {
  await hash(p, '#/stats'); await p.waitForTimeout(600);
  await p.click('#reset'); await p.waitForTimeout(150); await p.click('#reset'); await p.waitForTimeout(1500);
}

(async () => {
  const b = await chromium.launch();

  // ---- 1. the bug of the audit: PC + iPad, reset on the iPad, the PC left open answers again ----
  const pc = await device(b, 'PC'), tab = await device(b, 'iPad', 'iPad (gen 7)'), phone = await device(b, 'iPhone', 'iPhone 13');
  await pc.goto(URL + '#/s3/bioc/bc/exam/C1'); await pc.waitForTimeout(1200);
  await pc.click('[data-go="practice"]'); await pc.waitForTimeout(400);
  await practice(pc, 3);
  const fcOk = await flashcard(pc);
  await exam(pc);
  await pc.waitForTimeout(2800);
  const before = cloud();
  check('PC: 3 answers + exam + flashcard saved in the account', before && before.q >= 13 && before.ex === 1 && before.fc === 1 && fcOk, JSON.stringify(before));

  // the phone opens now and stays open with the old progress (and an old QCM)
  await phone.goto(URL + '#/'); await phone.waitForTimeout(1500);
  const ph0 = await local(phone);
  check('iPhone: sees the old progress before the reset', ph0.q === before.q && ph0.ex === 1 && ph0.sess, JSON.stringify(ph0));

  // the iPad opens, sees it all, then resets
  await tab.goto(URL + '#/'); await tab.waitForTimeout(1500);
  const t0 = await local(tab);
  check('iPad: sees the PC progress', t0.q === before.q && t0.ex === 1 && t0.fc === 1, JSON.stringify(t0));
  await reset(tab);
  await tab.screenshot({ path: `${SHOTS}/reset-ipad-after.png`, fullPage: false });
  const c1 = cloud(), t1 = await local(tab);
  check('iPad reset: account emptied, reset date kept', c1.q === 0 && c1.ex === 0 && c1.fc === 0 && c1.log === 0 && c1.r0 > 0 && !c1.sess, JSON.stringify(c1));
  check('iPad reset: the device is empty too', t1.q === 0 && t1.ex === 0 && t1.fc === 0 && !t1.sess, JSON.stringify(t1));

  // the PC, left open on its old exam result, answers one new question: before the fix it sent the old answers back
  await hash(pc, '#/s3/bioc/bc/exam/C2');   // no reload (a reload reads the account): the page stays open as it was
  await pc.waitForTimeout(1200);
  await pc.click('[data-go="practice"]'); await pc.waitForTimeout(400);
  await practice(pc, 1);
  await pc.waitForTimeout(2800);
  const c2 = cloud(), pc2 = await local(pc);
  check('PC answers after the reset: the account keeps only the new answer', c2.q === 1 && c2.ex === 0 && c2.fc === 0 && c2.log === 1 && c2.r0 === c1.r0, JSON.stringify(c2));
  check('PC answers after the reset: the PC drops its old progress', pc2.q === 1 && pc2.ex === 0 && pc2.fc === 0 && pc2.r0 === c1.r0, JSON.stringify(pc2));
  check('PC answers after the reset: its new QCM is kept', c2.sess && pc2.sess);

  // the iPad comes back to the tab: it sees the new answer, not the old ones
  await back(tab);
  const t3 = await local(tab);
  check('iPad back on the tab: only the new answer', t3.q === 1 && t3.ex === 0 && t3.fc === 0, JSON.stringify(t3));

  // the iPhone was open the whole time: coming back to the tab, it drops the old progress and its old QCM is not offered
  await back(phone);
  const ph1 = await local(phone);
  check('iPhone back on the tab: old progress gone', ph1.q === 1 && ph1.ex === 0 && ph1.fc === 0 && ph1.r0 === c1.r0, JSON.stringify(ph1));
  await phone.screenshot({ path: `${SHOTS}/reset-iphone-home.png` });
  // and when it answers, nothing old goes back to the account
  await hash(phone, '#/s3/vf/vf/exam'); await phone.waitForTimeout(600);
  await phone.click('[data-go="practice"]'); await phone.waitForTimeout(400);
  await practice(phone, 1); await phone.waitForTimeout(2800);
  const c4 = cloud();
  check('iPhone answers: the account has the 2 new answers only', c4.q === 2 && c4.ex === 0 && c4.fc === 0, JSON.stringify(c4));

  // the PC opens its progress page: 2 answers
  await hash(pc, '#/stats'); await back(pc);
  const pc4 = await local(pc);
  check('PC: 2 answers after all devices met', pc4.q === 2 && pc4.ex === 0, JSON.stringify(pc4));
  await pc.screenshot({ path: `${SHOTS}/reset-pc-stats.png` });

  // ---- 2. a device that kept an old QCM on #/q: the reset done elsewhere closes it ----
  for (const x of [pc, tab, phone]) await x.context().close();   // the pages of part 1 would keep saving into the same account
  STORE = {};
  const a = await device(b, 'PC-2'), c = await device(b, 'iPad-2', 'iPad (gen 7)');
  await a.goto(URL + '#/s3/bioc/bc/exam/C1'); await a.waitForTimeout(1200);
  await a.click('[data-go="practice"]'); await a.waitForTimeout(400);
  await practice(a, 2); await a.waitForTimeout(2800);   // the PC stays on its QCM, question 3
  await c.goto(URL + '#/'); await c.waitForTimeout(1500);
  await reset(c);
  await back(a);
  const a1 = await local(a), onQ = await a.evaluate(() => location.hash);
  check('PC on an old QCM: the reset elsewhere closes it', !a1.sess && a1.q === 0 && onQ !== '#/q', JSON.stringify(a1) + ' ' + onQ);
  await a.screenshot({ path: `${SHOTS}/reset-pc-old-qcm.png` });

  // ---- 3. an account saved before this version (no reset date): nothing is dropped ----
  for (const x of [a, c]) await x.context().close();
  STORE = { u1: { app: 'efm2', v: 3, J: JSON.stringify({ q: { a3000: { a: 1, c: 1, l: 1, t: 5 }, a3001: { a: 1, c: 0, l: 0, t: 6 } }, ex: [{ mod: 'anat3', t: 7, n: 10, ok: 5, p: 5, title: 'x' }], pref: {} }), X: 'null', t: 7 } };
  const o = await device(b, 'old-account');
  await o.goto(URL + '#/'); await o.waitForTimeout(1500);
  const o1 = await local(o);
  check('account from before: everything still there', o1.q === 2 && o1.ex === 1 && !o1.r0, JSON.stringify(o1));

  // ---- 4. the old Sync page is gone ----
  await hash(o, '#/sync'); await o.waitForTimeout(500);
  const syncTxt = await o.textContent('#app');
  check('#/sync: no jsonblob page any more', !/sync code|jsonblob|backup code/i.test(syncTxt));
  check('no Sync link in the header or the menu', !(await o.$('a[href="#/sync"]')));
  check('no page error', !errs.length, errs.join(' | '));
  await b.close();
  console.log(results.every(Boolean) ? 'ALL PASS' : 'SOME FAIL'); process.exit(results.every(Boolean) ? 0 : 1);
})();
