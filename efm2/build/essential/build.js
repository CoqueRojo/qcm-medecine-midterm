// The lines kept by "Essentials", the short version of every chapter summary (SAM, 25 Dec 2026).
// Sources: build/essential/<module>-<part>.txt, chosen by hand: "## <chapter> title", then one line of the summary per line,
//   "a " = asked in a real paper of the prof, "l " = likely (exam radar, what the prof stressed on the slides).
// Run from anywhere: node build.js         writes essential/<module>.js
//                    node build.js --show N4   prints every line of a chapter, the kept ones marked, to choose again
// It stops when a line is no longer in the summary (it was rewritten) and shows the closest line of today.
// Needs playwright: the summaries are read with the code of the site itself (essential.js).
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), show = process.argv.includes('--show') ? process.argv[process.argv.indexOf('--show') + 1] : '';
const src = {};   // key -> [[mark, text]]
for (const f of fs.readdirSync(__dirname).filter(f => f.endsWith('.txt')).sort()) {
  let k = '';
  for (const l of fs.readFileSync(path.join(__dirname, f), 'utf8').split('\n')) {
    if (l.startsWith('## ')) { k = f.slice(0, -4) + '-' + l.slice(3).split(' ')[0]; if (src[k]) throw Error('twice: ' + k); src[k] = []; }
    else if (/^[al] /.test(l)) src[k].push([l[0], l.slice(2)]);
    else if (l.trim()) throw Error(f + ': a line starts with "a " or "l ": ' + l);
  }
}
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.setContent('<div id="r"></div>'); await p.addScriptTag({ path: path.join(ROOT, 'essential.js') });
  await p.evaluate(() => { window.SUMS = {}; window.EFM2 = { sum: d => { SUMS[[d.mod, d.sub, d.code].join('-')] = d; } }; });
  for (const f of fs.readdirSync(path.join(ROOT, 'sum')).filter(f => f.includes('-'))) await p.addScriptTag({ path: path.join(ROOT, 'sum', f) });
  const all = await p.evaluate(() => {
    const out = {}, r = document.getElementById('r');
    for (const k in SUMS) {
      const d = SUMS[k];
      r.innerHTML = `<div class="secs">${d.secs.map(x => `<section class="sec"><div class="bd">${x.key ? `<p class="key">${x.key}</p>` : ''}<div class="body">${x.body}</div></div></section>`).join('')}</div><div class="boxes"><div class="memo">${d.memo || ''}</div><div class="trap">${d.trap || ''}</div></div>`;
      out[k] = EFM2ESS.units(r).map(u => { const t = EFM2ESS.text(u.el); return [EFM2ESS.code(t), t]; });
    }
    return out;
  });
  // the codes of the sources, by the same function
  const codes = await p.evaluate(s => { const o = {}; for (const k in s) o[k] = s[k].map(([, t]) => EFM2ESS.code(t)); return o; }, src);
  await b.close();
  if (show) {
    for (const k of Object.keys(all).filter(k => k === show || k.endsWith('-' + show))) {
      const m = {}; (src[k] || []).forEach(([a], i) => { m[codes[k][i]] = a; });
      console.log('\n## ' + k); all[k].forEach(([c, t]) => console.log((m[c] || '.') + ' ' + t));
    }
    return;
  }
  const words = t => new Set(t.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []);
  const near = (t, l) => { const w = words(t); return l.map(([, x]) => { const v = words(x); return [[...w].filter(y => v.has(y)).length / Math.max(1, Math.sqrt(w.size * v.size)), x]; }).sort((x, y) => y[0] - x[0])[0]; };
  let bad = 0; const out = {}; let na = 0, nl = 0, tot = 0;
  for (const k in src) {
    if (!all[k]) { console.log('no summary ' + k); bad++; continue; }
    const have = new Set(all[k].map(x => x[0])), g = { a: [], l: [] }, seen = new Set();
    src[k].forEach(([m, t], i) => {
      const c = codes[k][i];
      if (!have.has(c)) { const n = near(t, all[k]); bad++; console.log(`${k}: not in the summary any more\n   ${m} ${t}\n   closest line today: ${n ? n[1] : '-'}`); }
      else if (!seen.has(c)) { seen.add(c); g[m].push(c); }
    });
    if (!seen.size) { console.log(k + ': nothing kept'); bad++; }
    na += g.a.length; nl += g.l.length; tot += all[k].length;
    (out[k.split('-')[0]] = out[k.split('-')[0]] || {})[k] = `a:${g.a.join(' ')} l:${g.l.join(' ')}`;
  }
  if (bad) { console.log(`\n${bad} to correct in build/essential/*.txt: nothing written`); process.exit(1); }
  fs.mkdirSync(path.join(ROOT, 'essential'), { recursive: true });
  for (const m in out) fs.writeFileSync(path.join(ROOT, 'essential', m + '.js'), `/* the lines kept by "Essentials" (build/essential/build.js) */\nObject.assign(window.EFM2_ESS_D=window.EFM2_ESS_D||{},${JSON.stringify(out[m]).replace(/","/g, '",\n"')});\n`);
  console.log(`${Object.keys(src).length} chapters, ${na} asked + ${nl} likely of ${tot} lines (${Math.round(100 * (na + nl) / tot)} %)`);
})();
