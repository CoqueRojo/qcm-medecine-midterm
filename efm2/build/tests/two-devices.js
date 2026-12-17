// two devices, one Google account: answers on one must show on the other
const { chromium } = require('playwright');
const STORE = {};
const FAKE = `window.EFM2Account={init(c,onUser){setTimeout(()=>onUser({uid:'u1',name:'Sam',email:'sam@example.com',photo:''}),30)},signIn(){},signOut(){},
 async load(uid){return await window.__load(uid)},
 async save(uid,d){const nested=(x,inArr)=>Array.isArray(x)?(inArr||x.some(y=>nested(y,true))):(x&&typeof x==='object'?Object.values(x).some(y=>nested(y,false)):false);
   if(nested(d,false)) throw new Error('Nested arrays are not supported'); await window.__save(uid,JSON.parse(JSON.stringify(d)))}};`;
async function device(b, name) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...({ viewport: { width: 1100, height: 800 } }) });
  await ctx.exposeFunction('__load', uid => STORE[uid] || null);
  await ctx.exposeFunction('__save', (uid, d) => { STORE[uid] = d; });
  await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={projectId:"x"};' }));
  await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
  await ctx.route('**fonts.g**', r => r.abort());
  const p = await ctx.newPage(); p.on('pageerror', e => console.log(name, 'ERR', e.message)); p.on('console', m => m.type() === 'warning' && console.log(name, 'WARN', m.text()));
  return p;
}
const answered = p => p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('efm2-v1') || '{"q":{}}').q).filter(r => r.a).length);
(async () => {
  const b = await chromium.launch();
  const pc = await device(b, 'PC'), tab = await device(b, 'TAB');
  // PC answers 3 questions
  await pc.goto('http://localhost:8765/efm2/#/s3/bioc/bc/exam/C1'); await pc.waitForTimeout(900);
  await pc.click('[data-go="practice"]'); await pc.waitForTimeout(400);
  for (let i = 0; i < 3; i++) { await pc.click('.opt >> nth=0'); await pc.click('[data-check]'); await pc.waitForTimeout(100); await pc.click('[data-next]'); await pc.waitForTimeout(100); }
  await pc.waitForTimeout(2500);
  console.log('PC answered', await answered(pc), '| account has', STORE.u1 ? Object.keys(JSON.parse(STORE.u1.J || '{"q":{}}').q).length + ' (format ' + (STORE.u1.J ? 'J' : 'S') + ')' : 'nothing');
  // tablet opens: must see the 3
  await tab.goto('http://localhost:8765/efm2/#/s3/bioc/bc/exam/C2'); await tab.waitForTimeout(1200);
  console.log('TABLET sees', await answered(tab));
  await tab.click('[data-go="practice"]'); await tab.waitForTimeout(400);
  for (let i = 0; i < 2; i++) { await tab.click('.opt >> nth=0'); await tab.click('[data-check]'); await tab.waitForTimeout(100); await tab.click('[data-next]'); await tab.waitForTimeout(100); }
  await tab.waitForTimeout(2500);
  console.log('TABLET answered total', await answered(tab));
  // PC tab comes back to the front
  await pc.goto('http://localhost:8765/efm2/#/stats'); await pc.waitForTimeout(300);
  await pc.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await pc.waitForTimeout(800);
  console.log('PC after coming back', await answered(pc));
  await b.close();
})();
