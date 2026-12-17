// AI questions + clinical cases: sub-module doors, practice and cases pages, a corrected question with reasons and slide.
// Run: python3 -m http.server 8765 from the repo root, then: node ai.js [outdir] [module] [practice sub] [cases sub]  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2] || '/tmp';
const MOD = process.argv[3] || 'sem1', PS = process.argv[4] || 'res', CS = process.argv[5] || 'car';
const STUB = `let cb,cur={uid:'T',name:'Tester',email:'t@example.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
(async () => {
  const b = await chromium.launch();
  for (const [dev, tag] of [['iPhone 13', 'phone'], [null, 'pc']]) {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? { ...devices[dev] } : { viewport: { width: 1280, height: 900 } }) });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    const shot = async (h, n) => { await p.goto(URL + h); await p.waitForTimeout(600); await p.screenshot({ path: `${OUT}/${tag}-${n}.png` }); };
    await shot(`#/s3/${MOD}/${PS}`, 'sub');
    console.log(tag, 'doors:', await p.$$eval('.opt2 b', x => x.map(e => e.textContent)));
    await shot(`#/s3/${MOD}/${PS}/practice`, 'practice');
    console.log(tag, 'practice start:', await p.textContent('[data-go=practice]'));
    await shot(`#/s3/${MOD}/${CS}/cases`, 'cases');
    console.log(tag, 'cases start:', await p.textContent('[data-go=practice]'));
    await p.click('[data-go=practice]'); await p.waitForTimeout(500);
    await p.click('.opt >> nth=0'); await p.waitForTimeout(150);
    const btns = await p.$$eval('button', x => x.map(e => (e.dataset.check != null ? 'CHECK:' : '') + e.textContent.trim()).filter(Boolean));
    const chk = await p.$('[data-check]'); if (chk) await chk.click(); else console.log(tag, 'buttons:', btns);
    await p.waitForTimeout(500);
    await p.screenshot({ path: `${OUT}/${tag}-answer.png`, fullPage: true });
    console.log(tag, 'case box:', !!(await p.$('.case')), 'why rows:', (await p.$$('ul.why li')).length, 'slide pics:', (await p.$$('details.im img')).length);
    if (MOD === 'sem1') { await shot('#/mt/sem1-mt-dec14', 'midterm');
    console.log(tag, 'midterm links:', await p.$$eval('.mtx a', x => x.map(e => e.textContent.trim()))); }
    console.log(tag, 'errors:', errs);
    await ctx.close();
  }
  await b.close();
})();
