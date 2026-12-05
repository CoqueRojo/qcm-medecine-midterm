// Run: serve the repo root on :8765 (python3 -m http.server 8765), then node two-accounts.js. Expect onDeviceAfterB 0 and cloud.B 0.
// Two accounts on one browser with a stubbed Firebase: B must not get A's progress.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext(); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('**/firebase-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js', r => r.fulfill({ contentType: 'text/javascript', body: `
    const DB = JSON.parse(sessionStorage.getItem('fakedb') || '{}'); let cb, cur = JSON.parse(sessionStorage.getItem('fakeuser') || 'null');
    const keep = () => { sessionStorage.setItem('fakedb', JSON.stringify(DB)); sessionStorage.setItem('fakeuser', JSON.stringify(cur)); };
    window.EFM2Account = { init(c, f) { cb = f; setTimeout(() => f(cur), 10); },
      signIn() { cur = { uid: window.NEXT_UID || 'A', name: 'User ' + (window.NEXT_UID || 'A') }; keep(); cb(cur); return Promise.resolve(); },
      signOut() { cur = null; keep(); cb(null); return Promise.resolve(); },
      load(uid) { return Promise.resolve(DB[uid] || null); }, save(uid, d) { DB[uid] = d; keep(); return Promise.resolve(); } };` }));
  await p.goto('http://localhost:8765/efm2/index.html'); await p.waitForTimeout(500);
  await p.click('#gsign'); await p.waitForTimeout(500);
  // A answers one question
  await p.evaluate(() => location.hash = '#/s3/anat3/ent/exam'); await p.waitForTimeout(400);
  await p.click('[data-go="practice"]'); await p.waitForTimeout(300); await p.click('.opt >> nth=0'); await p.click('[data-check]'); await p.waitForTimeout(1800);
  const a = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('efm2-v1')).q).length);
  // sign out (tap avatar twice), B signs in
  await p.click('#me'); await p.click('#me'); await p.waitForTimeout(500);
  await p.evaluate(() => window.NEXT_UID = 'B'); await p.click('#gsign'); await p.waitForTimeout(800);
  const bq = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('efm2-v1') || '{"q":{}}').q).length);
  const db = await p.evaluate(() => { const d = JSON.parse(sessionStorage.getItem('fakedb')); return { A: Object.keys(d.A.S.q).length, B: d.B ? Object.keys(d.B.S.q).length : 0 }; });
  console.log({ answeredByA: a, onDeviceAfterB: bq, cloud: db, errs });
  await b.close();
})();
