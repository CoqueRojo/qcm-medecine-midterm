// The tools in front of everybody (SAM, 25 Dec 2026): the row of the home page, the page #/tools, the Tools button of phones, "New".
// Run: python3 -m http.server 8765 from the repo root, then: node tools.js  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html';
const STUB = `let cb;window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f({uid:'U1',name:'Test Person',email:'t@x.com'}),10)},signIn(){return Promise.resolve()},signOut(){cb(null);return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let bad = 0; const ok = (c, m, i) => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + m, c || i === undefined ? '' : i); };
async function open(b, opt, when) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...opt }), p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  p.on('response', r => { if (r.status() >= 400 && r.url().includes('/efm2/')) p.errs.push(r.status() + ' ' + r.url()); });
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await p.addInitScript(T => { const R = Date.now(), now = Date.now.bind(Date); Date.now = () => T + (now() - R); }, Date.parse(when));
  await p.goto(URL + '#/'); await p.waitForSelector('.tl-row'); await p.waitForTimeout(400); return p;
}
const go = async (p, h) => { if (await p.$('#tour')) { await p.keyboard.press('Escape'); await p.waitForTimeout(200); }   // the tour opened by its own link
  await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(400); };
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const news = p => p.$$eval('.tl-row a', l => l.filter(a => a.querySelector('.tl-n')).map(a => a.getAttribute('href')));
(async () => {
  const b = await chromium.launch(), T = '2026-12-25T10:00:00+01:00';
  // on a phone the mock exam comes before the tools (SAM, 28 Dec 2026): the row starts on the first screen
  for (const [tag, opt, bottom] of [['computer', { viewport: { width: 1280, height: 800 } }, 800], ['small computer', { viewport: { width: 1024, height: 768 } }, 768], ['iPad', { viewport: { width: 820, height: 1180 } }, 1180], ['phone', devices['iPhone 13'], 690], ['small phone', { ...devices['iPhone 13'], viewport: { width: 320, height: 568 } }, 0]]) {
    const p = await open(b, opt, T);
    const d = await p.evaluate(() => ({ n: document.querySelectorAll('.tl-row a').length, y: Math.max(...[...document.querySelectorAll('.tl-row a')].map(a => a.getBoundingClientRect().bottom)), cut: [...document.querySelectorAll('.tl-row b')].filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent) }));
    ok(d.n === 10 && (!bottom || d.y <= bottom), `${tag}: the row of ten tools is on the first screen`, JSON.stringify(d));
    ok(!d.cut.length && await wide(p) === 0, `${tag}: no name cut, the page does not slide sideways`, d.cut);
    await p.click('.tl-dock header a'); await p.waitForTimeout(400);
    const v = await p.evaluate(() => ({ n: document.querySelectorAll('.tl-t').length, say: [...document.querySelectorAll('.tl-t')].filter(a => a.querySelector('.tl-m svg') && a.querySelector('.tl-w>span')).length, news: document.querySelectorAll('.tl-new li').length }));
    ok(v.n === 20 && v.say === 20 && v.news >= 5 && await wide(p) === 0, `${tag}: #/tools shows the 20 tools, each with its picture and its sentence, and what is new`, JSON.stringify(v));
    if (/phone/.test(tag)) {
      ok(await p.getAttribute('#tabbar [data-tab="tools"]', 'aria-current') === 'page', `${tag}: Tools is a button of the bar below`);
      await go(p, '#/'); await p.click('#tabbar [data-tab="tools"]'); await p.waitForTimeout(300); ok(await p.isVisible('.tlp'), `${tag}: it opens the page`);
      await p.click('#sidebtn'); await p.waitForTimeout(300); ok(await p.isVisible('#side [data-fly="set"]'), `${tag}: the menu, with the settings, opens from the top bar`);
    }
    ok(!p.errs.length, `${tag}: no error`, p.errs); await p.context().close();
  }
  const p = await open(b, { viewport: { width: 1280, height: 800 } }, T);
  const n0 = await news(p); ok(n0.join() === '#/videos,#/signs,#/quick,#/weak', 'New: the tools of the last 3 days', n0);
  // every address of the row, the page and the news opens a page, not the home page
  const links = await p.evaluate(() => [...document.querySelectorAll('.tl-row a')].map(a => a.getAttribute('href'))); await go(p, '#/tools');
  const more = await p.$$eval('.tlp a', l => l.map(a => a.getAttribute('href'))), dead = [];
  for (const h of new Set(links.concat(more))) { await go(p, h); if (await p.$('.hm') && !await p.$('#tour')) dead.push(h); }
  ok(!dead.length, 'every link opens its page', dead);
  await go(p, '#/'); ok(!(await news(p)).length, 'New goes away once the tool was opened', await news(p));
  ok(!/online|everyone/i.test(await p.textContent('.tl-dock') + (await go(p, '#/tools'), await p.textContent('.tlp'))), 'the pages of the owner are not shown');
  ok(!p.errs.length, 'no error', p.errs);
  const q = await open(b, { viewport: { width: 1280, height: 800 } }, '2026-12-29T10:00:00+01:00'); ok(!(await news(q)).length, 'New goes away by itself after a few days');
  // "What's new" on the home page (SAM, 28 Dec 2026)
  for (const [tag, opt, n] of [['computer', { viewport: { width: 1280, height: 800 } }, 4], ['iPad', { viewport: { width: 820, height: 1180 } }, 3], ['phone', devices['iPhone 13'], 3]]) {
    const w = await open(b, opt, '2026-12-30T20:00:00+01:00');
    const v = await w.evaluate(() => ({ shown: [...document.querySelectorAll('.tl-hn li')].filter(x => x.offsetHeight).length, low: [...document.querySelectorAll('.tl-hn li a')].filter(x => x.offsetHeight && x.offsetHeight < 44).length, first: document.querySelector('.tl-hn time').textContent, long: EFM2TOOLS._t.NEWS.filter(x => x[3] && x[3].length > 55).map(x => x[3]), after: !!(document.querySelector('.tl-row').compareDocumentPosition(document.querySelector('.tl-hn')) & 4) }));
    ok(v.shown === n && !v.low && !v.long.length && v.first === 'Today' && v.after && await wide(w) === 0, `${tag}: what is new, ${n} short lines under the tools`, JSON.stringify(v));
    const dead = []; for (const h of await w.$$eval('.tl-hn li a', l => l.map(a => a.getAttribute('href')))) { await go(w, h); if (await w.$('.hm') && !await w.$('#tour')) dead.push(h); }
    ok(!dead.length, `${tag}: each line opens its page`, dead);
    await go(w, '#/'); await w.click('.tl-hn header a'); await w.waitForTimeout(500);
    const y = await w.evaluate(() => document.querySelector('.tl-new h2').getBoundingClientRect().top); ok(y > 50 && y < 220, `${tag}: "See everything new" opens the whole list, at the right place`, y);
    ok(!w.errs.length, `${tag}: no error`, w.errs); await w.context().close();
  }
  const z = await open(b, { viewport: { width: 1280, height: 800 } }, '2027-02-20T10:00:00+01:00'); ok(!(await z.$('.tl-hn')), 'nothing new for a week: the section goes away');
  await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
