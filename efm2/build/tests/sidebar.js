// The menu on the left (SAM, 16 Dec 2026): docked on a computer, a drawer on phones and tablets.
// Run: python3 -m http.server 8765 from the repo root, then: node sidebar.js  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html';
const STUB = `let cb,cur={uid:'U1',name:'Test',email:'t@x.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){cur=null;cb(null);return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
const results = [];
const check = (name, ok, info) => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name, info === undefined ? '' : info); };
async function open(b, opt, hash) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...(opt) }); const p = await ctx.newPage();
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await p.goto(URL + (hash || '')); await p.waitForTimeout(700);
  return p;
}
const vis = p => p.evaluate(() => { const s = document.querySelector('#side'), r = s.getBoundingClientRect(); return r.right > 1 && getComputedStyle(s).visibility === 'visible'; });
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const mainLeft = p => p.evaluate(() => document.querySelector('main').getBoundingClientRect().left);
(async () => {
  const b = await chromium.launch();
  // computer
  let p = await open(b, { viewport: { width: 1440, height: 900 } }, '#/');
  check('PC: menu docked on the left', await vis(p));
  check('PC: page starts right of the menu', (await mainLeft(p)) >= 256, await mainLeft(p));
  for (const h of ['#/dates', '#/radar', '#/stats']) check('PC: menu has ' + h, await p.isVisible(`#side a[href="${h}"]`));
  await p.click('#side a[href="#/dates"]'); await p.waitForTimeout(500);
  check('PC: Exam dates page', /Exam dates/.test(await p.textContent('main h1')) && (await p.$$('ol.dates li')).length === 6);
  check('PC: current page marked', (await p.getAttribute('#side a.on', 'href')) === '#/dates');
  await p.evaluate(() => location.hash = '#/s3/anat3/ent/exam/E3'); await p.waitForTimeout(500);
  check('PC: module of the page opens, its link marked', await p.evaluate(() => document.querySelector('details[data-m=anat3]').open) && (await p.getAttribute('#side a.on', 'href')) === '#/s3/anat3/ent/exam');
  await p.click('details[data-m=bioc]>summary'); await p.waitForTimeout(150);
  await p.evaluate(() => location.hash = '#/radar'); await p.waitForTimeout(500);
  check('PC: a module the person opened stays open, the others close', await p.evaluate(() => document.querySelector('details[data-m=bioc]').open && !document.querySelector('details[data-m=anat3]').open));
  await p.click('#sidebtn'); await p.waitForTimeout(300);
  check('PC: menu button hides the menu', !(await vis(p)) && (await mainLeft(p)) < 256);
  await p.reload(); await p.waitForTimeout(700);
  check('PC: hidden menu stays hidden after reload', !(await vis(p)));
  await p.click('#sidebtn'); await p.waitForTimeout(300);
  check('PC: menu button shows it again', await vis(p));
  // a QCM with the course open: the menu leaves room for the slides
  await p.evaluate(() => location.hash = '#/s3/sem1/res/exam'); await p.waitForTimeout(500);
  await p.click('.btn.go'); await p.waitForTimeout(600);
  const navL = await p.evaluate(() => document.querySelector('.nav').getBoundingClientRect().left);
  check('PC QCM: bottom bar starts right of the menu', navL >= 256, navL);
  const cb = await p.$('.cbtn'); if (cb) { await cb.click(); await p.waitForTimeout(600); }
  check('PC QCM + course: menu tucked away', !!cb && !(await vis(p)));
  await p.click('#sidebtn'); await p.waitForTimeout(300);
  check('PC QCM + course: menu button opens it over the page', (await vis(p)) && await p.evaluate(() => document.body.classList.contains('side-open')));
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  check('PC: Escape closes it', !(await vis(p)));
  // summaries have their own blocks named "side": they must stay in the page, not stick over the menu (bug seen by SAM, 16 Dec)
  await p.evaluate(() => location.hash = '#/s3/anat3/ent/summary/E1'); await p.waitForTimeout(700);
  const sb = await p.evaluate(() => { const s = [...document.querySelectorAll('main .side')]; return { n: s.length, fixed: s.filter(x => getComputedStyle(x).position === 'fixed').length }; });
  check('PC: summary blocks stay in the page, menu intact', sb.n > 0 && sb.fixed === 0 && await p.isVisible('#side a[href="#/dates"]'), sb);
  check('PC: no script error', !p.errs.length, p.errs);
  // phones and tablet
  for (const dev of ['iPhone 13', 'iPad (gen 7)', 'Galaxy S8']) {
    p = await open(b, { ...devices[dev] }, '#/s3/anat3/neuro/summary');
    check(dev + ': menu hidden at first', !(await vis(p)));
    await p.click((await p.isVisible('#sidebtn')) ? '#sidebtn' : '#tabmenu'); await p.waitForTimeout(400);
    check(dev + ': menu button opens the drawer', await vis(p));
    await p.click('#side a[href="#/radar"]'); await p.waitForTimeout(600);
    check(dev + ': a tap on a link goes there and closes the drawer', (await p.evaluate(() => location.hash)) === '#/radar' && !(await vis(p)));
    await p.click((await p.isVisible('#sidebtn')) ? '#sidebtn' : '#tabmenu'); await p.waitForTimeout(400);
    await p.mouse.click(devices[dev].viewport.width - 5, 300); await p.waitForTimeout(400);
    check(dev + ': tap beside the drawer closes it', !(await vis(p)));
    const bad = [];
    for (const h of ['#/', '#/dates', '#/radar', '#/stats', '#/s3/sem1/res/summary/R1b']) { await p.evaluate(x => location.hash = x, h); await p.waitForTimeout(450); if ((await wide(p)) > 0) bad.push(h); }
    check(dev + ': nothing wider than the screen', !bad.length, bad);
    check(dev + ': no script error', !p.errs.length, p.errs);
  }
  await b.close();
  console.log(results.every(Boolean) ? 'ALL PASS' : 'SOME FAIL');
  process.exit(results.every(Boolean) ? 0 : 1);
})();
