// The title of each page (SAM, 2 Jan 2027): one photo behind it, a name in the browser tab, and words that can be read on the photo:
// the brightest part of the picture behind each line of text against the colour of that text, on a phone and on a computer.
// Run: python3 -m http.server 8765 from the repo root, then: node titles.js [390 or 1366]   (needs playwright and fonts.googleapis.com)
const { chromium } = require('playwright'), fs = require('fs');
const src = fs.readFileSync(__dirname + '/lines.js', 'utf8'), PAGES = eval(src.match(/const ALL = (\[.*?\]);/s)[1]).filter(h => !/^#\/(videos\/|patient\/)/.test(h)), STUB = eval(src.match(/const STUB = (`.*?`);/s)[1]);
(async () => {
  const b = await chromium.launch(), W = process.argv[2] ? [+process.argv[2]] : [390, 1366], todo = W.flatMap(w => ['light', 'dark'].flatMap(t => PAGES.map(h => [w, t, h]))), bad = []; let n = 0;
  await Promise.all([0, 1, 2, 3].map(async () => {
    const ctx = await b.newContext({ serviceWorkers: 'block' }); await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB })); await ctx.route('**youtube**', r => r.abort());
    const p = await ctx.newPage(), q = await ctx.newPage(); await p.goto('http://localhost:8765/efm2/index.html#/'); await p.waitForTimeout(1200);
    for (let t; t = todo.shift();) {
      const [w, th, h] = t, say = m => bad.push(`${w} ${th} ${h}: ${m}`); n++;
      await p.setViewportSize({ width: w, height: 850 }); await p.evaluate(([x, th]) => { th === 'dark' ? document.documentElement.dataset.theme = 'dark' : delete document.documentElement.dataset.theme; location.hash = x; scrollTo(0, 0); }, [h, th]);
      await p.waitForTimeout(450); await p.waitForFunction(() => !document.querySelector('#app .ld'));
      const r = await p.evaluate(async () => {
        const e = document.querySelector('#app .bn'), i = e && e.querySelector('.bn-i'); if (!i) return null;
        const u = getComputedStyle(i).backgroundImage.slice(5, -2), im = new Image(); im.src = u; await im.decode().catch(() => { });
        const l = [], rg = document.createRange(), o = e.getBoundingClientRect(), tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
        for (let n; n = tw.nextNode();) { const s = getComputedStyle(n.parentElement); if (!n.data.trim() || !n.parentElement.checkVisibility() || n.parentElement.closest('.vh')) continue; rg.selectNodeContents(n); for (const r of rg.getClientRects()) if (r.width > 2) l.push([r.left - o.left, r.top - o.top, r.width, r.height, s.color, n.data.trim().slice(0, 30), parseFloat(s.fontSize)]); }
        return { ok: im.naturalWidth > 0, l, title: document.title, h1: (e.querySelector('h1') || {}).textContent, box: [o.left, o.top + scrollY, o.width, o.height] };
      });
      if (!r) { say('no photo'); continue; }
      if (!r.ok) say('the photo did not load'); if (!r.h1) say('no title'); if (!/\| EFM2$|^EFM2$/.test(r.title)) say('tab: ' + r.title);
      const st = await p.addStyleTag({ content: '.bn,.bn *{color:transparent!important;-webkit-text-fill-color:transparent!important}' });
      const png = (await p.screenshot({ clip: { x: r.box[0], y: r.box[1], width: r.box[2], height: r.box[3] }, fullPage: true })).toString('base64'); await st.evaluate(x => x.remove());
      const low = await q.evaluate(async ([png, l]) => {
        const im = new Image(); im.src = 'data:image/png;base64,' + png; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
        const L = (r, g, b) => [r, g, b].map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
        return l.map(([a, t, w, h, col, s, fs]) => { const d = x.getImageData(Math.max(0, a), Math.max(0, t), Math.max(1, w), Math.max(1, h)).data, v = []; for (let i = 0; i < d.length; i += 16) v.push(L(d[i], d[i + 1], d[i + 2])); v.sort((p, q) => p - q); const m = col.match(/[\d.]+/g).map(Number), f = L(m[0], m[1], m[2]), cr = b => (Math.max(f, b) + .05) / (Math.min(f, b) + .05); return [Math.min(cr(v[Math.floor(v.length * .02)]), cr(v[Math.floor(v.length * .98)])), s, fs]; }).filter(x => x[0] < (x[2] >= 24 ? 3 : 4.5));
      }, [png, r.l]);
      low.forEach(x => say(`"${x[1]}" ${x[0].toFixed(1)}:1`));
    }
  }));
  await b.close(); bad.sort().forEach(x => console.log('FAIL ' + x)); console.log(bad.length ? bad.length + ' FAILED' : `ALL PASS (${n} titles)`); process.exit(bad.length ? 1 : 0);
})();
