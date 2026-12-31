/* build/repeats/<module>.txt → repeats.js: the questions that come back in other words.
     node build/repeats/build.js          check everything and write
     node build/repeats/build.js --read   also print each group in full, to compare the answers
   Each group = [title, number of papers, ids]. A paper = one exam, one TD or the set done in class; the mock exams without a known author do not count. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '../..'), F = require('../../finals.js'), READ = process.argv.includes('--read');
const c = { window: {} }; vm.createContext(c);
vm.runInContext('var EFM2={m:{},add(x){this.m[x.id]=x},more(m,q){if(this.m[m])this.m[m].q.push(...q)}}', c);
const out = {}, errs = [];
for (const f of fs.readdirSync(__dirname).filter(f => f.endsWith('.txt'))) {
  const mid = f.slice(0, -4);
  for (const d of [mid, 'td-' + mid, 'mid25']) { const p = path.join(ROOT, 'data', d + '.js'); if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, 'utf8'), c); }
  const Q = Object.fromEntries(c.EFM2.m[mid].q.map(q => [q.id, q])), seen = {}, live = F.chapters(mid); out[mid] = [];
  fs.readFileSync(path.join(__dirname, f), 'utf8').split('\n').forEach((l, i) => {
    if (!l.trim() || l[0] === '#') return;
    const at = `${f}:${i + 1}`, [t, ids] = l.split(' | ').map(x => x.trim()), qs = (ids || '').split(' ').map(id => Q[id] || void errs.push(`${at} ${id} does not exist`)).filter(Boolean);
    if (qs.length < 2) return errs.push(`${at} two questions at least`);
    if (new Set(qs.map(q => q.ch)).size > 1 || !live.includes(qs[0].ch)) errs.push(`${at} one chapter of the final: ${qs.map(q => q.id + ' ' + q.ch).join(', ')}`);
    for (const q of qs) { if (seen[q.id]) errs.push(`${at} ${q.id} is already in "${seen[q.id]}"`); seen[q.id] = t; }
    const papers = new Set(qs.flatMap(q => q.src).map(s => s.split(' · ')[0]).filter(s => !/^Mock/.test(s)));
    out[mid].push([t, papers.size, qs.map(q => q.id)]);
    if (READ) console.log(`\n## ${t} (${qs[0].ch}, ${papers.size})\n` + qs.map(q => `${q.id} ${q.ks} [${q.src.join(' + ')}] ${q.q}\n${q.o.map((o, k) => `     ${q.a.includes(k) ? '+' : '-'} ${o}`).join('\n')}`).join('\n'));
  });
}
if (errs.length) { console.error(errs.join('\n') + `\n${errs.length} problems, nothing written`); process.exit(1); }
fs.writeFileSync(path.join(ROOT, 'repeats.js'), `/* Written by build/repeats/build.js: do not edit by hand. [title, papers, ids] */\n(x => { if (typeof window !== 'undefined') window.EFM2_REPEATS = x; if (typeof module !== 'undefined') module.exports = x; })(${JSON.stringify(out)});\n`);
for (const mid in out) console.log(`${mid}: ${out[mid].length} questions come back, ${out[mid].flatMap(x => x[2]).length} versions; in 3 papers or more: ${out[mid].filter(x => x[1] > 2).length}`);
