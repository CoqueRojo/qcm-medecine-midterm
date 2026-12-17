// The prof's lecture file next to each summary name (SAM, 16 Dec 2026).
// Run: python3 -m http.server 8765 from the repo root, then: node sumsrc.js [shots dir]  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html';
const STUB = `let cb,cur={uid:'U1',name:'Test',email:'t@x.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){cur=null;cb(null);return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
const SHOTS = process.argv[2];
const results = [];
const check = (name, ok, info) => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name, info === undefined ? '' : info); };
async function open(b, opt) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...(opt) }); const p = await ctx.newPage();
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await p.goto(URL + '#/'); await p.waitForTimeout(700);
  return p;
}
(async () => {
  const b = await chromium.launch();
  for (const [dev, opt] of [['PC', { viewport: { width: 1440, height: 900 } }], ['phone', devices['iPhone 13']]]) {
    const p = await open(b, opt);
    const subs = await p.evaluate(() => Object.keys(window.EFM2_SUMS));
    let total = 0, shown = 0, missing = [];
    for (const k of subs) {
      const [mod, sub] = k.split('-');
      await p.evaluate(h => location.hash = h, `#/s3/${mod}/${sub}/summary`); await p.waitForTimeout(250);
      const r = await p.evaluate(k => {
        const src = window.EFM2_SUMSRC, keys = window.EFM2_SUMS[k], txt = document.querySelector('.sumlist').innerText;
        const files = [...new Set(keys.map(c => (src[k + '-' + c] || {}).f))];
        return { n: keys.length, miss: files.filter(f => !f || !txt.includes(f)), wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, rows: document.querySelectorAll('.sumlist small.pdf').length };
      }, k);
      total += r.n; shown += r.rows; missing.push(...r.miss.map(f => k + ': ' + f));
      if (r.wide > 0) check(`${dev}: ${k} list fits the screen`, false, r.wide);
      if (SHOTS && (k === 'anat3-neuro' || k === 'vf-vf' || k === 'sem1-res')) await p.screenshot({ path: `${SHOTS}/${dev}-${k}.png`, fullPage: true });
    }
    check(`${dev}: every lecture file is written in the summary lists`, !missing.length, missing.join(' | '));
    check(`${dev}: a source line under the summaries (${shown} lines, ${total} summaries)`, shown >= 100);
    // chapter page: the file and the note for the 2025-26 neuro lectures
    await p.evaluate(() => location.hash = '#/s3/anat3/neuro/summary/N1'); await p.waitForTimeout(900);
    const s = await p.textContent('.shead .src');
    check(`${dev}: chapter page shows the file and its note`, /Introduction and embryological development/.test(s) && /not on the Drive/.test(s), s);
    check(`${dev}: no script error`, !p.errs.length, p.errs.join(' | '));
    await p.context().close();
  }
  await b.close();
  console.log(results.every(Boolean) ? 'ALL PASS' : 'SOME FAILED'); process.exit(results.every(Boolean) ? 0 : 1);
})();
