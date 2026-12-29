// No text cut by its own card or button, at every width (SAM, 27 Dec 2026: "Quick fire" was cut on the module pages).
// Measured with the real font: the letters of a fallback font are narrower and hide the problem.
// Run: python3 -m http.server 8765 from the repo root, then: node cut.js  (needs playwright and fonts.googleapis.com)
const { chromium } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html';
const STUB = `let cb;window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f({uid:'U1',name:'Test Person',email:'t@x.com'}),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
const WIDTHS = [320, 390, 768, 900, 1024, 1120, 1200, 1366, 1920];
const PAGES = ['#/', '#/s3', '#/s3/anat3', '#/s3/vf', '#/s3/phy2', '#/s3/sem1', '#/s3/hist', '#/s3/bioc', '#/s3/phy2/ren', '#/s3/sem1/end', '#/s3/anat3/neuro/exam/N1', '#/s3/phy2/ren/summary/R1', '#/s3/phy2/ren/summary', '#/radar', '#/patient', '#/patient/copd', '#/cal', '#/duel', '#/final', '#/final/sem1', '#/final/anat3', '#/videos/anat3/neuro/N1', '#/quick/phy2/ren', '#/tools', '#/stats'];
let bad = 0; const ok = (c, m, i) => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + m, c || i === undefined ? '' : i); };
// every visible line of text against the boxes that hide what sticks out, against its button and against the screen
const scan = () => {
  const out = [], vw = document.documentElement.clientWidth, rg = document.createRange(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  if (document.documentElement.scrollWidth > vw + 1) out.push('the page is wider than the screen');
  for (let n; n = w.nextNode();) {
    const t = n.data.trim(), el = n.parentElement;
    if (!t || !el || el.closest('script,style,svg,option,.vh,#boot,#side,.sk') || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    rg.selectNodeContents(n); const rs = [...rg.getClientRects()].filter(r => r.width > 1 && r.height > 1); if (!rs.length) continue;
    const L = Math.min(...rs.map(r => r.left)), R = Math.max(...rs.map(r => r.right));
    let scrolls = false, cut = false;
    for (let a = el; a && a !== document.body && !scrolls && !cut; a = a.parentElement) {
      const s = getComputedStyle(a), r = a.getBoundingClientRect();
      if (s.overflowX === 'auto' || s.overflowX === 'scroll') scrolls = true;
      else if (s.textOverflow === 'ellipsis' && s.overflowX !== 'visible' && a.scrollWidth > a.clientWidth + 1) cut = true;
      else if ((s.overflowX !== 'visible' || (s.display !== 'inline' && a.matches('a,button,li'))) && (R > r.right + 1.5 || L < r.left - 1.5)) cut = true;
    }
    if (cut || (!scrolls && (R > vw + 1 || L < -1))) out.push(t.slice(0, 40));
  }
  // the three buttons of a part: one line each
  document.querySelectorAll('.pt-d a').forEach(a => { rg.selectNodeContents(a.lastChild); if (new Set([...rg.getClientRects()].map(r => Math.round(r.top))).size > 1) out.push('two lines: ' + a.textContent); });
  return [...new Set(out)];
};
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1366, height: 850 } });
  await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await ctx.addInitScript(T => { const R = Date.now(), now = Date.now.bind(Date); Date.now = () => T + (now() - R); }, Date.parse('2026-12-27T12:00:00+01:00'));
  const found = {}, todo = PAGES.slice();
  await Promise.all([0, 1, 2].map(async k => {
    const p = await ctx.newPage(); await p.goto(URL + '#/'); await p.waitForTimeout(1200); await p.evaluate(() => document.fonts.ready);
    if (!k) ok(await p.evaluate(() => [...document.fonts].some(f => /Mona/.test(f.family) && f.status === 'loaded')), 'the real font is there');
    for (let h; h = todo.shift();) {
      await p.evaluate(x => location.hash = x, h); await p.waitForTimeout(500); await p.waitForFunction(() => !document.querySelector('#app .ld'));
      for (const w of WIDTHS) { await p.setViewportSize({ width: w, height: 850 }); await p.waitForTimeout(80); const l = await p.evaluate(scan); if (l.length) (found[h] = found[h] || []).push(w + ' px: ' + l.slice(0, 5).join(' | ')); }
    }
  }));
  for (const h of PAGES) ok(!found[h], `${h}: no text cut at ${WIDTHS.length} widths`, found[h]);
  await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
