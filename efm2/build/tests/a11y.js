// Accessibility: axe-core (WCAG 2 A and AA) on the main pages, and tap targets of at least 44 px on a phone.
// Run: python3 -m http.server 8765 from the repo root, then: node a11y.js  (needs playwright; axe-core: npm i axe-core,
// or AXE=/path/to/axe.min.js). Without axe-core, only the tap targets are checked.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const URL = 'http://localhost:8765/efm2/index.html';
let AXE = process.env.AXE || '';
if (!AXE) { try { AXE = require.resolve('axe-core/axe.min.js'); } catch (e) { for (const p of ['/tmp/axe/node_modules/axe-core/axe.min.js']) if (fs.existsSync(p)) AXE = p; } }
const FAKE = `window.EFM2Account={init(c,onUser){setTimeout(()=>onUser({uid:'u1',name:'Sam',email:'sam@example.com',photo:''}),30)},signIn(){},signOut(){},async load(){return null},async save(){}};`;
const results = []; const check = (n, ok, i) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n, i === undefined ? '' : i); };
const PAGES = ['#/', '#/s3', '#/s3/sem1', '#/s3/sem1/res', '#/s3/sem1/res/exam', '#/s3/sem1/res/summary', '#/s3/sem1/res/summary/R1a', '#/radar', '#/stats', '#/dates', '#/tools', '#/cards', '#/s3/bioc/bc/td', '#/mt/anat3-final-mx', '#/fav', '#/sheet/bioc', '#/sheet/phy2', '#/s3/bioc/bc/summary/C2', '#/s3/hist', '#/s3/hist/art', '#/s3/hist/art/summary/A1'];
(async () => {
  const b = await chromium.launch();
  if (!AXE) console.log('(axe-core not found: tap targets only)');
  for (const dev of ['iPhone 13', 'Desktop Chrome']) {
    for (const theme of ['light', 'dark']) {
      if (process.argv[2] && process.argv[2].toLowerCase() !== (dev[0] + theme[0]).toLowerCase()) continue;   // Il, Id, Dl or Dd: one of the four, to run them at the same time
      const ctx = await b.newContext({ ...devices[dev], serviceWorkers: 'block' });
      await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={projectId:"x"};' }));
      await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
      await ctx.route('**fonts.g**', r => r.abort()); await ctx.route('**youtube**', r => r.abort());
      await ctx.addInitScript(t => localStorage.setItem('efm2-theme', t), theme);
      const p = await ctx.newPage();
      await p.goto(URL + '#/'); await p.waitForTimeout(1500);
      // a question, checked, and an exam result
      const pages = PAGES.slice();
      for (const h of pages.concat(['Q', 'R', 'L'])) {
        if (h === 'Q') { await p.evaluate(() => location.hash = '#/s3/sem1/res/exam'); await p.waitForTimeout(500); await p.click('[data-go="practice"]'); await p.waitForTimeout(500); await p.click('.opt >> nth=0'); await p.click('[data-check]'); await p.waitForTimeout(300); }
        else if (h === 'R') { await p.evaluate(() => location.hash = '#/s3/sem1/res/exam'); await p.waitForTimeout(500); await p.click('details#fbox summary'); await p.click('label:has([data-ev="0"])'); await p.waitForTimeout(250); if (!(await p.isVisible('#exn'))) await p.click('details#fbox summary'); await p.selectOption('#exn', '10'); await p.click('[data-go="exam"]'); await p.waitForTimeout(400); await p.click('.opt >> nth=0'); for (let i = 0; i < 2; i++) { await p.click('[data-submit]'); await p.waitForTimeout(150); } await p.waitForTimeout(400); }
        else if (h === 'L') { await p.evaluate(() => location.hash = '#/mock/anat3'); await p.waitForTimeout(700); await p.click('[data-exam]'); await p.waitForTimeout(300); await p.click('#evgo'); await p.waitForTimeout(300); await p.click('.opt >> nth=0'); await p.click('[data-grid]'); await p.waitForTimeout(300); }
        else { await p.evaluate(x => location.hash = x, h); await p.waitForTimeout(h.includes('summary/') ? 1600 : 700); }
        const name = `${dev} ${theme} ${h === 'Q' ? 'question' : h === 'R' ? 'exam result' : h === 'L' ? 'exam in one list' : h}`;
        if (AXE) {
          // the steps of a summary appear one after the other when scrolled into view: show them all first
          await p.evaluate(() => document.querySelectorAll('.chain').forEach(c => c.classList.add('go'))); await p.waitForTimeout(400);   // nothing fades in any more (v7.css)
          await p.addScriptTag({ path: AXE });
          const r = await p.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] }, resultTypes: ['violations'] })).violations.map(v => ({ id: v.id, n: v.nodes.length, ex: v.nodes.slice(0, 3).map(x => x.target.join(' ') + (x.any[0] && x.any[0].data && x.any[0].data.contrastRatio ? ' ' + x.any[0].data.contrastRatio : '')) })));
          check(name + ': axe WCAG A/AA', !r.length, r.map(v => `${v.id} ×${v.n} ${v.ex.join(' | ')}`).join(' ; '));
        }
        if (dev === 'iPhone 13' && theme === 'light') {
          // every visible tap target in the page (not the menu, not inline links inside a paragraph of text)
          const small = await p.evaluate(() => [...document.querySelectorAll('#app a[href], #app button, #app [role=checkbox], #app summary, #app select, #app input, .top button, .top a')].filter(e => {
            const r = e.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden') return false;
            if (e.closest('p, li .t, .where, .story, .body, .fx, .lead, .small, .em-note, svg, .ot')) return false;   // a link in running text
            if (e.tagName === 'INPUT' && e.closest('label')) return false;
            if (e.type === 'range') return false;   // a slider: the whole track is the target   // the whole label is the target
            if (e.closest('.sk')) return false;   // the bars of the Progress chart: each chapter is also a row of its module page
            return r.height < 44 - .5 || r.width < 24;
          }).map(e => (e.className || e.tagName).toString().split(' ')[0] + ':' + (e.textContent || '').trim().slice(0, 24) + ' ' + Math.round(e.getBoundingClientRect().height)));
          check(name + ': tap targets of 44 px', !small.length, [...new Set(small)].slice(0, 12).join(' | '));
        }
      }
      await ctx.close();
    }
  }
  await b.close();
  console.log(results.every(Boolean) ? 'ALL PASS' : 'SOME FAIL'); process.exit(results.every(Boolean) ? 0 : 1);
})();
