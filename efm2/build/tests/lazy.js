// Loading by module and the formulas sheet (lot 3, Dec 2026): the home page does not load the AI questions, clinical cases
// and TD (about 1 MB); a module loads its own when opened, a QCM of AI questions comes back after a reload, a starred AI
// question shows in My favourites; #/sheet/<module> shows the values to remember, the others folded, and can be printed.
// Run: python3 -m http.server 8765 from the repo root, then: node lazy.js [outdir]  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2] || '/tmp';
const STUB = `let cb,cur={uid:'T',name:'Tester',email:'t@example.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  for (const [dev, tag] of [['iPhone 13', 'phone'], ['iPad (gen 7)', 'ipad'], [null, 'pc']]) {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? { ...devices[dev] } : { viewport: { width: 1280, height: 900 } }) });
    await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    const p = await ctx.newPage(); const errs = [], got = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('request', r => { const m = /data\/((?:ai|td)-[a-z0-9]+)\.js/.exec(r.url()); if (m) got.push(m[1]); });
    await p.goto(URL + '#/'); await p.waitForTimeout(1000);
    ok(!got.length, `${tag} home: no AI / case / TD file loaded`);
    const menu = async m => { if (tag !== 'pc') { if (!(await p.isVisible('#side'))) await p.click((await p.isVisible('#sidebtn')) ? '#sidebtn' : '#sidebtn'); await p.waitForTimeout(300); } await p.click(`#side [data-fly="${m}"]`); await p.waitForTimeout(300); };
    const side0 = await p.$$eval('.lnav a[href$="/practice"]', l => l.length);
    await p.goto(URL + '#/s3/sem1/res/practice'); await p.waitForTimeout(1200);
    ok(got.join() === 'ai-sem1', `${tag} opening Semiology AI questions loads ai-sem1 only (${got.join()})`);
    ok(/AI questions/.test(await p.textContent('#app')) && await p.$('[data-go="practice"]'), `${tag} the AI questions page is drawn`);
    await menu('sem1');
    const side1 = await p.$$eval('.lnav a[href^="#/s3/sem1/"][href$="/practice"]', l => l.length);
    ok(side1 > 0, `${tag} the menu shows the AI questions of Semiology once loaded (${side0} → ${side1})`);
    if (tag === 'pc') await p.click('#side [data-fly="sem1"]'); else if (await p.evaluate(() => document.body.classList.contains('side-open'))) await p.click('#sidex'); else await p.keyboard.press('Escape');
    await p.waitForTimeout(350);
    // an AI QCM comes back after a reload
    await p.click('[data-go="practice"]'); await p.waitForTimeout(500);
    const id = await p.evaluate(() => JSON.parse(localStorage.getItem('efm2-sess')).ids[0]);
    await p.click('[data-star]'); await p.waitForTimeout(150);
    got.length = 0; await p.reload(); await p.waitForTimeout(1500);
    ok(/^#\/q/.test(await p.evaluate(() => location.hash)) && await p.$('.opt') && got.includes('ai-sem1'), `${tag} after a reload the AI QCM opens again (${id})`);
    // the menu: opening another module loads its files
    if (tag === 'pc') {
      got.length = 0; await p.click('#side [data-fly="bioc"]'); await p.waitForTimeout(1200);
      ok(got.sort().join() === 'ai-bioc,td-bioc' && await p.$('.lnav a[href="#/s3/bioc/bc/td"]'), `pc opening Biochemistry in the menu loads its files and shows TD cases (${got.join()})`);
    }
    // My favourites with a starred AI question, on a fresh page
    got.length = 0; await p.goto(URL + '#/'); await p.reload(); await p.waitForTimeout(900);
    ok(!got.length, `${tag} home again: nothing extra`);
    await p.goto(URL + '#/fav'); await p.waitForTimeout(1500);
    ok((await p.textContent('.favq')).includes('1 starred') && got.includes('ai-sem1'), `${tag} My favourites loads the AI files to show the starred AI question`);
    // values to remember: the few key ones as cards, every other one folded below, nothing lost
    for (const mid of ['bioc', 'phy2']) {
      await p.goto(URL + '#/sheet/' + mid); await p.waitForTimeout(700);
      const s = await p.evaluate(mid => { const c = EFM2_SHEETS[mid].filter(c => !(EFM2_FINALS.OFF[mid] || []).includes(c.ch)), it = c.flatMap(c => c.items);
        return { want: it.filter(x => !x.k).length, key: it.filter(x => x.k).length, wch: c.filter(c => c.items.some(x => !x.k)).length, n: document.querySelectorAll('.shall .sh-t tr, .shall .sh-f').length, k: document.querySelectorAll('.kv').length,
          why: [...document.querySelectorAll('.kv small')].every(x => x.textContent.trim()), ch: document.querySelectorAll('.sh-ch').length, shut: !document.querySelector('.shall').open, link: [...document.querySelectorAll('.sh-ch h3 a, .kv a')].every(a => /\/summary\//.test(a.getAttribute('href'))), pr: !!document.querySelector('#shprint'), wide: document.documentElement.scrollWidth - innerWidth }; }, mid);
      ok(s.k === s.key && s.k >= 10 && s.k <= 20 && s.why && s.n === s.want && s.ch === s.wch && s.shut && s.link && s.pr && s.wide <= 0, `${tag} sheet ${mid}: ${s.k} values to remember with their reason, ${s.n} others folded, linked to the summaries, print button`);
      await p.screenshot({ path: `${OUT}/values-${tag}-${mid}.png`, fullPage: true });
    }
    // the same values at the top of the chapter summary; none for a chapter that is not on the final
    await p.goto(URL + '#/s3/bioc/bc/summary/C8'); await p.waitForSelector('#s'); await p.waitForTimeout(500);
    ok((await p.$$('#s .kvbox .kv')).length === 4, `${tag} summary C8: its 4 values`);
    await (await p.$('.kvbox')).scrollIntoViewIfNeeded(); await p.waitForTimeout(200); await p.screenshot({ path: `${OUT}/values-${tag}-C8.png` });
    await p.goto(URL + '#/s3/bioc/bc/summary/C9'); await p.waitForTimeout(900); ok(await p.$('#s') && !(await p.$('.kvbox')), `${tag} summary C9 (not on the final): no box`);
    await p.goto(URL + '#/sheet/phy2'); await p.waitForTimeout(500);
    if (tag === 'pc') {
      await p.emulateMedia({ media: 'print' });
      const hid = await p.evaluate(() => ['.top', '.lnav', '#shprint'].map(x => { const e = document.querySelector(x); return !e || getComputedStyle(e).display === 'none' || getComputedStyle(e.closest('.shp') || e).display === 'none'; }));
      ok(hid.every(Boolean), 'pc print: header, menu and button hidden');
      await p.pdf({ path: `${OUT}/sheet-phy2.pdf`, format: 'A4' }); await p.emulateMedia({ media: 'screen' });
      await p.goto(URL + '#/s3/bioc/bc'); await p.waitForTimeout(700);
      ok(await p.$('a.tl[href="#/sheet/bioc"]'), 'pc the Biochemistry page links to its sheet');
    }
    await p.screenshot({ path: `${OUT}/lazy-${tag}-sheet.png` });
    ok(!errs.length, `${tag} no page error ${errs.join(' | ')}`);
    await ctx.close();
  }
  await b.close();
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
