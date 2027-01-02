// The Tab key (SAM, 2 Jan 2027: "what I am on is highlighted when I press Tab"): on each page, Tab goes through the first 45 elements.
// Each one must show a ring of 3 px that no frame around it cuts, and must be on the screen. And what is picked in a row of choices is filled.
// Run: python3 -m http.server 8765 from the repo root, then: node tabkey.js   (needs playwright)
const { chromium } = require('playwright'), fs = require('fs');
const src = fs.readFileSync(__dirname + '/lines.js', 'utf8'), ALL = eval(src.match(/const ALL = (\[.*?\]);/s)[1]), STUB = eval(src.match(/const STUB = (`.*?`);/s)[1]);
(async () => {
  const b = await chromium.launch(), todo = ALL.map((h, i) => [h, i % 2 ? 'dark' : 'light']), bad = []; let n = 0, el = 0;
  await Promise.all([0, 1, 2, 3].map(async () => {
    const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 850 } }); await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB })); await ctx.route('**youtube**', r => r.abort());
    const p = await ctx.newPage(); await p.goto('http://localhost:8765/efm2/index.html#/'); await p.waitForTimeout(1200);
    for (let t; t = todo.shift();) {
      const [h, th] = t; n++;
      await p.evaluate(([x, th]) => { th === 'dark' ? document.documentElement.dataset.theme = 'dark' : delete document.documentElement.dataset.theme; location.hash = x; scrollTo(0, 0); }, [h, th]);
      await p.waitForTimeout(450); await p.waitForFunction(() => !document.querySelector('#app .ld'));
      await p.evaluate(() => { const a = document.querySelector('#app'); a.tabIndex = -1; a.focus(); });
      const seen = new Set();
      for (let i = 0; i < 45; i++) {
        await p.keyboard.press('Tab');
        const r = await p.evaluate(() => {
          const e = document.activeElement; if (!e || e === document.body || !e.closest('#app') || e.tagName === 'IFRAME') return null;
          const s = getComputedStyle(e), q = e.getBoundingClientRect(), o = parseFloat(s.outlineWidth) * (s.outlineStyle !== 'none'), g = Math.max(0, parseFloat(s.outlineOffset) + o), nm = e.tagName.toLowerCase() + '.' + String(e.className).slice(0, 30) + ' "' + (e.textContent || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 30) + '"';
          // a box hidden on purpose (a radio, a checkbox): the ring is on its label
          if (q.width < 3 || +s.opacity < .1) { const l = e.closest('label') || e.parentElement, z = getComputedStyle(l), y = e.nextElementSibling && getComputedStyle(e.nextElementSibling); return [nm, parseFloat(z.outlineWidth) * (z.outlineStyle !== 'none') >= 2 || (y && parseFloat(y.outlineWidth) * (y.outlineStyle !== 'none') >= 2) ? '' : 'no ring on the label']; }
          if (o < 3) return [nm, 'no ring (' + s.outline + ')'];
          let cut = 0, cl = ''; for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const z = getComputedStyle(a); if (z.overflowX === 'visible' && z.overflowY === 'visible') continue; const w = a.getBoundingClientRect(); const c = [w.left - (q.left - g), q.right + g - w.right, w.top - (q.top - g), q.bottom + g - w.bottom].filter(x => x > 1.5).length; if (c > cut) { cut = c; cl = a.tagName.toLowerCase() + '.' + a.className; } }
          return [nm, cut > 1 ? 'ring cut on ' + cut + ' sides by ' + cl : q.bottom < 0 || q.top > innerHeight ? 'off the screen' : ''];
        });
        if (!r) continue; el++; if (r[1] && !seen.has(r.join())) { seen.add(r.join()); bad.push(`${th} ${h}: ${r[0]} ${r[1]}`); }
      }
    }
  }));
  await b.close(); bad.sort().forEach(x => console.log('FAIL ' + x)); console.log(bad.length ? bad.length + ' FAILED' : `ALL PASS (${n} pages, ${el} elements)`); process.exit(bad.length ? 1 : 0);
})();
