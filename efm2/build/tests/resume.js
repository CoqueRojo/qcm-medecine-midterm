// The last QCM follows the Google account: started on the PC, continued on the tablet at the same question, finished there,
// and the PC shows it when it comes back. Also: the end screen says it is saved. Firestore rules: no arrays inside arrays.
// Run: python3 -m http.server 8765 from the repo root, then: node resume.js  (needs playwright)
const { chromium } = require('playwright');
const STORE = {}; let SAVES = 0;
const FAKE = `window.EFM2Account={init(c,onUser){setTimeout(()=>onUser({uid:'u1',name:'Sam',email:'sam@example.com',photo:''}),30)},signIn(){},signOut(){},
 async load(uid){return await window.__load(uid)},
 async save(uid,d){const nested=(x,inArr)=>Array.isArray(x)?(inArr||x.some(y=>nested(y,true))):(x&&typeof x==='object'?Object.values(x).some(y=>nested(y,false)):false);
   if(nested(d,false)) throw new Error('Nested arrays are not supported'); await window.__save(uid,JSON.parse(JSON.stringify(d)))}};`;
const results = []; const check = (n, ok, i) => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + n, i == null ? '' : i); };
async function device(b, name, vp) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...({ viewport: vp }) });
  await ctx.exposeFunction('__load', uid => STORE[uid] || null);
  await ctx.exposeFunction('__save', (uid, d) => { STORE[uid] = d; SAVES++; });
  await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={projectId:"x"};' }));
  await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
  await ctx.route('**fonts.g**', r => r.abort());
  const p = await ctx.newPage(); p.on('pageerror', e => { console.log(name, 'ERR', e.message); results.push(false); });
  return p;
}
const hide = p => p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
const show = p => p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
(async () => {
  const b = await chromium.launch();
  const pc = await device(b, 'PC', { width: 1300, height: 850 }), tab = await device(b, 'TAB', { width: 820, height: 1180 });
  await pc.goto('http://localhost:8765/efm2/#/s3/bioc/bc/exam/C1'); await pc.waitForTimeout(900);
  await pc.click('[data-go="practice"]'); await pc.waitForTimeout(400);
  const ids = await pc.evaluate(() => JSON.parse(localStorage.getItem('efm2-sess')).ids);
  for (let i = 0; i < 3; i++) { await pc.click('.opt >> nth=0'); await pc.click('[data-check]'); await pc.waitForTimeout(80); await pc.click('[data-next]'); await pc.waitForTimeout(80); }
  await hide(pc); await pc.waitForTimeout(600);   // the PC is left: the save goes at once
  const X = STORE.u1 && JSON.parse(STORE.u1.X || 'null');
  check('account has the QCM in progress', X && X.i === 3 && X.ids.length === ids.length, X && `question ${X.i + 1}`);
  // the tablet opens the site: it offers to continue at question 4 of the same QCM
  await tab.goto('http://localhost:8765/efm2/'); await tab.waitForTimeout(1200);
  const card = await tab.textContent('a.resume').catch(() => '');
  check('tablet home: continue card', /Continue where you stopped/.test(card) && /question 4 of/.test(card), card.replace(/\s+/g, ' '));
  await tab.click('a.resume'); await tab.waitForTimeout(500);
  const pos = await tab.textContent('.qp-n');
  check('tablet opens question 4', /^4/.test(pos.trim()), pos);
  const tids = await tab.evaluate(() => JSON.parse(localStorage.getItem('efm2-sess')).ids);
  check('same questions in the same order', JSON.stringify(tids) === JSON.stringify(ids));
  // finish on the tablet: jump to the last question and finish
  await tab.click('[data-grid]'); await tab.click(`[data-go="${ids.length - 1}"]`); await tab.waitForTimeout(200);
  await tab.click('.opt >> nth=0'); await tab.click('[data-check]'); await tab.waitForTimeout(100);
  await tab.click('[data-finish]'); await tab.waitForTimeout(1200);
  const note = await tab.textContent('#savest').catch(() => '');
  check('end screen: saved in the account', /Saved in your Google account/.test(note), note);
  const X2 = JSON.parse(STORE.u1.X || 'null');
  check('account has the finished QCM', X2 && X2.done === true);
  // back to the PC: it now shows the finished QCM, not the old one in progress
  await pc.goto('http://localhost:8765/efm2/#/'); await pc.waitForTimeout(300);
  await show(pc); await pc.waitForTimeout(900);
  const card2 = await pc.textContent('a.resume').catch(() => '');
  check('PC home: last QCM after coming back', /Last QCM/.test(card2) && /\/4 points/.test(card2), card2.replace(/\s+/g, ' '));
  await pc.click('a.resume'); await pc.waitForTimeout(400);
  check('PC opens the end screen of that QCM', await pc.isVisible('.endmon'));
  // answers of both devices are in the account
  const J = JSON.parse(STORE.u1.J);
  check('answers of both devices saved', Object.values(J.q).filter(r => r.a).length === 4, Object.values(J.q).filter(r => r.a).length);
  // the Save button: a new QCM on the PC, 2 answers, Save at once (no wait) -> the tablet starts from there
  await pc.goto('http://localhost:8765/efm2/#/s3/bioc/bc/exam/C2'); await pc.waitForTimeout(600);
  await pc.click('[data-go="practice"]'); await pc.waitForTimeout(300);
  const ids2 = await pc.evaluate(() => JSON.parse(localStorage.getItem('efm2-sess')).ids);
  for (let i = 0; i < 2; i++) { await pc.click('.opt >> nth=0'); await pc.click('[data-check]'); await pc.click('[data-next]'); }
  const w0 = SAVES; await pc.click('#savebtn'); await pc.waitForTimeout(400);
  const t = await pc.textContent('#toast').catch(() => '');
  check('Save button: saved at once, says so', SAVES > w0 && /Saved in your Google account/.test(t) && /question 3 of/.test(t), t);
  check('Save button shows Saved', /Saved/.test(await pc.textContent('#savebtn')));
  const X3 = JSON.parse(STORE.u1.X);
  check('account has the QCM of the Save', X3.i === 2 && JSON.stringify(X3.ids) === JSON.stringify(ids2), `question ${X3.i + 1}`);
  await tab.goto('http://localhost:8765/efm2/'); await tab.reload(); await tab.waitForTimeout(1200);   // the tablet opens the site again (fresh load)
  const card3 = await tab.textContent('a.resume').catch(() => '');
  check('tablet starts from the Save', /Continue where you stopped/.test(card3) && /question 3 of/.test(card3), card3.replace(/\s+/g, ' '));
  check('Save button visible on the tablet', await tab.isVisible('#savebtn'));
  console.log(results.every(Boolean) ? 'ALL PASS' : 'SOME FAIL', '| account writes:', SAVES);
  await b.close();
})();
