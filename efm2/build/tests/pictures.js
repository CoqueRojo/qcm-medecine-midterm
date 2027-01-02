// The pictures behind the cards (SAM, 2 Jan 2027: "the interface stays the same, add pictures, contrast, gradients"): every chapter of a
// course has its picture, every picture loads, the words on it can be read (the brightest 2 % of the picture behind them), nothing is wider than the page.
// Run: python3 -m http.server 8765 from the repo root, then: node pictures.js   (needs playwright and fonts.googleapis.com)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const STUB = eval(fs.readFileSync(__dirname + '/lines.js', 'utf8').match(/const STUB = (`.*?`);/s)[1]), ROOT = path.join(__dirname, '..', '..');
const PARTS = ['anat3/neuro', 'anat3/ent', 'anat3/mx', 'vf/vf', 'vf/fa', 'phy2/bio', 'phy2/mus', 'phy2/neu', 'phy2/ren', 'sem1/res', 'sem1/car', 'sem1/end', 'sem1/dig', 'bioc/bc', 'hist/his', 'hist/art'];
const PAGES = ['#/', '#/s3', '#/s3/anat3', '#/s3/vf', '#/s3/phy2', '#/s3/sem1', '#/s3/hist', '#/mock', '#/tools', '#/guide', '#/need', '#/final/anat3', '#/final/bioc', '#/quick/vf', '#/mix/sem1', '#/s3/vf/vf/summary', '#/s3/anat3/mx/exam', ...PARTS.map(p => '#/s3/' + p), 'Q'];
(async () => {
  const bad = [], b = await chromium.launch(); let n = 0;
  for (const f of fs.readdirSync(path.join(ROOT, 'sum')).filter(f => /^\w+-\w+-\w+\.js$/.test(f))) for (const x of ['.webp', '.s.webp']) { n++; if (!fs.existsSync(path.join(ROOT, 'img/ch', f.replace('.js', x)))) bad.push('no picture: ' + f.replace('.js', x) + ' (build/heads/chapters.py)'); }
  const todo = [[1366, 850], [390, 844]].flatMap(v => ['light', 'dark'].flatMap(t => PAGES.map(h => [v, t, h])));
  await Promise.all([0, 1, 2, 3].map(async () => {
    const ctx = await b.newContext({ serviceWorkers: 'block' }); await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB })); await ctx.route('**youtube**', r => r.abort());
    const p = await ctx.newPage(), q = await ctx.newPage(); p.on('pageerror', e => bad.push('script error: ' + e.message)); p.on('response', r => { if (r.status() === 404) bad.push('404 ' + r.url()); });
    await p.goto('http://localhost:8765/efm2/index.html#/'); await p.waitForTimeout(1200);
    for (let t; t = todo.shift();) {
      const [v, th, h] = t, say = m => bad.push(`${v[0]} ${th} ${h}: ${m}`);
      await p.setViewportSize({ width: v[0], height: v[1] });
      await p.evaluate(([x, th]) => { th === 'dark' ? document.documentElement.dataset.theme = 'dark' : delete document.documentElement.dataset.theme; location.hash = x; scrollTo(0, 0); }, [h === 'Q' ? '#/s3/anat3/ent/exam' : h, th]);
      await p.waitForTimeout(600); if (h === 'Q') { await p.click('[data-go=practice]'); await p.waitForTimeout(500); }
      await p.waitForLoadState('networkidle').catch(() => { });
      const r = await p.evaluate(() => {
        const l = [], rg = document.createRange();
        for (const e of document.querySelectorAll('.pho')) { const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
          for (let n; n = tw.nextNode();) { const s = getComputedStyle(n.parentElement), g = n.parentElement.closest('svg'); if (!n.data.trim() || g || !n.parentElement.checkVisibility() || n.parentElement.closest('.vh')) continue; rg.selectNodeContents(n); for (const r of rg.getClientRects()) if (r.width > 2) l.push([r.left, r.top + scrollY, r.width, r.height, s.color, n.data.trim().slice(0, 30), parseFloat(s.fontSize)]); } }
        return { l, n: document.querySelectorAll('.pho').length, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, plain: [...document.querySelectorAll('.chg [data-cho]:not(.pho)')].map(x => x.dataset.cho) };
      });
      n += r.n; if (!r.n) say('no picture'); if (r.over > 0) say(r.over + ' px wider than the page'); if (r.plain.length) say('chapters without a picture: ' + r.plain.join(' '));
      const st = await p.addStyleTag({ content: '.pho,.pho *{color:transparent!important;-webkit-text-fill-color:transparent!important}.tabbar,.top{visibility:hidden}' });
      const png = (await p.screenshot({ fullPage: true })).toString('base64'); await st.evaluate(x => x.remove());
      const low = await q.evaluate(async ([png, l]) => {
        const im = new Image(); im.src = 'data:image/png;base64,' + png; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
        const L = (r, g, b) => [r, g, b].map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
        return l.map(([a, t, w, h, col, s, fs]) => { const d = x.getImageData(Math.max(0, a), Math.max(0, t), Math.max(1, w), Math.max(1, h)).data, v = []; for (let i = 0; i < d.length; i += 16) v.push(L(d[i], d[i + 1], d[i + 2])); v.sort((p, q) => p - q); const m = col.match(/[\d.]+/g).map(Number), f = L(m[0], m[1], m[2]), cr = b => (Math.max(f, b) + .05) / (Math.min(f, b) + .05); return [Math.min(cr(v[Math.floor(v.length * .02)]), cr(v[Math.floor(v.length * .98)])), s, fs]; }).filter(x => x[0] < (x[2] >= 24 ? 3 : 4.5));
      }, [png, r.l]);
      low.forEach(x => say(`"${x[1]}" ${x[0].toFixed(1)}:1`));
    }
  }));
  await b.close(); [...new Set(bad)].sort().forEach(x => console.log('FAIL ' + x)); console.log(bad.length ? new Set(bad).size + ' FAILED' : `ALL PASS (${n} pictures)`); process.exit(bad.length ? 1 : 0);
})();
