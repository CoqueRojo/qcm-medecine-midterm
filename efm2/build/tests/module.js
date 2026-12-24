// The page of a module and of its parts (SAM, 24 Dec 2026): buttons and tiles, no long list.
// Run: python3 -m http.server 8765 from the repo root, then: node module.js [folder for the pictures]  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2];
const STUB = `let cb;window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f({uid:'U1',name:'Test Person',email:'t@x.com'}),10)},signIn(){return Promise.resolve()},signOut(){cb(null);return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let bad = 0; const ok = (c, m, i) => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + m, c || i === undefined ? '' : i); };
const PARTS = { anat3: ['neuro', 'ent', 'mx'], vf: ['vf', 'fa'], phy2: ['ren', 'bio', 'neu', 'mus'], sem1: ['res', 'car', 'end', 'dig'], bioc: ['bc'], hist: ['his', 'art'] };
(async () => {
  const b = await chromium.launch();
  const S = { q: {}, ex: [], pref: {}, sum: { 'sem1-dig-G1': { u: 1 } } };
  const run = async (tag, opt) => {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...opt }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await p.addInitScript(T => { const R = Date.now(), now = Date.now.bind(Date); Date.now = () => T + (now() - R); }, Date.parse('2026-12-24T18:00:00+01:00'));
    await p.addInitScript(s => { if (window !== top) return; if (!localStorage.getItem('efm2-v1')) { localStorage.setItem('efm2-v1', s); localStorage.setItem('efm2-owner', 'U1'); } }, JSON.stringify(S));
    await p.goto(URL + '#/'); await p.waitForTimeout(900);
    const go = async h => { await p.evaluate(x => location.hash = x, h); await p.waitForTimeout(150); await p.waitForSelector('.mp'); };
    const wide = () => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), hrefs = new Set();
    // a button without a name, or whose text is wider than itself
    const cut = () => p.$$eval('.mp a, .mp button', l => l.filter(a => !a.textContent.trim() || a.scrollWidth > a.clientWidth + 1).map(a => a.textContent.trim()));
    const collect = async () => (await p.$$eval('.mp a', l => l.map(a => a.getAttribute('href')))).forEach(h => hrefs.add(h));
    for (const [mid, subs] of Object.entries(PARTS)) {
      if (subs.length > 1) {
        await go('#/s3/' + mid);
        const r = await p.evaluate(() => ({ pts: document.querySelectorAll('.pt').length, doors: document.querySelectorAll('.pt-d a').length, tools: document.querySelectorAll('.tl').length, go: document.querySelector('.mp-go').getAttribute('href') }));
        ok(r.pts === subs.length && r.doors === subs.length * 3 && r.tools >= 3 && r.go === '#/final/' + mid && await wide() <= 0, `${tag} ${mid}: its parts with 3 buttons each, the final, the tools`, JSON.stringify(r));
        const c = await cut(); ok(!c.length, `${tag} ${mid}: no text cut`, c); await collect();
        if (OUT) await p.screenshot({ path: `${OUT}/${tag}-${mid}.png`, fullPage: true });
      }
      for (const s of subs) {
        await go(`#/s3/${mid}/${s}`);
        const n = await p.$$eval('[data-cho]', l => l.length), empty = [];
        for (let i = 0; i < n; i++) {
          await p.evaluate(i => document.querySelectorAll('[data-cho]')[i].click(), i);
          const d = await p.$$eval('#chd a', l => l.map(a => a.getAttribute('href')));
          if (!d.length) empty.push(i); else hrefs.add(d[0]);
        }
        ok(n >= 5 && !empty.length && (await p.$$('.chd')).length === 1 && await wide() <= 0, `${tag} ${mid}/${s}: ${n} chapters, each opens its buttons, one at a time`, empty);
        const c = await cut(); ok(!c.length, `${tag} ${mid}/${s}: no text cut`, c); await collect();
        if (OUT) await p.screenshot({ path: `${OUT}/${tag}-${mid}-${s}.png`, fullPage: true });
      }
    }
    // the main button follows the progress; a chapter opened is found again when coming back
    await go('#/s3/sem1/dig');
    ok(/Continue with G1/.test(await p.textContent('.mp-go')) && /\/exam\/G1$/.test(await p.getAttribute('.mp-go', 'href')), `${tag}: G1 is read, the main button goes to its questions`, await p.textContent('.mp-go'));
    await p.click('[data-cho="G2"]'); await p.focus('[data-cho="G3"]'); await p.keyboard.press('Enter');
    ok(await p.getAttribute('[data-cho="G3"]', 'aria-expanded') === 'true' && await p.evaluate(() => document.activeElement.dataset.cho === 'G3'), `${tag}: a chapter opens with the keyboard and keeps the focus`);
    await p.click('#chd a >> nth=0'); await p.waitForTimeout(700); await p.goBack(); await p.waitForSelector('#chd');
    ok(await p.getAttribute('[data-cho="G3"]', 'aria-expanded') === 'true', `${tag}: coming back finds the same chapter open`);
    await p.click('[data-cho="G3"]'); ok(!(await p.$('#chd')), `${tag}: a second tap closes it`);
    // every button leads to a page, never back to the home page
    if (tag === 'pc') {
      const dead = [];
      for (const h of hrefs) { await p.evaluate(x => location.hash = x, h); await p.waitForTimeout(130); if (await p.$('.hm') || !(await p.textContent('#app')).trim()) dead.push(h); }
      ok(hrefs.size > 150 && !dead.length, `the ${hrefs.size} buttons lead somewhere`, dead);
    }
    ok(!errs.length, `${tag}: no script error`, errs); await ctx.close();
  };
  await Promise.all([run('pc', { viewport: { width: 1280, height: 900 } }), run('ipad', { ...devices['iPad (gen 7)'] }), run('phone', { ...devices['iPhone 13'] }), run('small', { viewport: { width: 320, height: 640 } })]);
  await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
