#!/usr/bin/env node
/* The 4 fixed "Final exam" papers of each module -> ../final-sets.js
   node build/finals_build.js            write the papers that do not exist yet (the others never change: SAM compares his marks)
   node build/finals_build.js --new anat3 [...]   draw the papers of these modules again
   Exam 1 = the most likely one: the questions the profs repeat most, about 2 out of 3 from the profs when there are enough.
   No question comes in two papers of a module. Rules and weights: ../finals.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), F = require('../finals.js'), OUT = path.join(ROOT, 'final-sets.js');
function bank() {
  const M = {}, E = { add(m) { M[m.id] = m; }, more(id, q) { M[id].q.push(...q); } }, c = { EFM2: E };
  vm.createContext(c);
  for (const mid of Object.keys(F.CFG)) for (const f of [mid, 'ai-' + mid]) vm.runInContext(fs.readFileSync(path.join(ROOT, 'data', f + '.js'), 'utf8'), c);
  return M;
}
// a small random generator with a seed: the same command gives the same papers
function rng(s) { let a = 0; for (const c of s) a = (a * 31 + c.charCodeAt(0)) | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function check(mid, sets, qs) {
  const by = Object.fromEntries(qs.map(q => [q.id, q])), ok = new Set(F.chapters(mid)), seen = new Set(), err = [];
  sets.forEach((s, k) => {
    const qq = s.ids.map(id => by[id]), n = `${mid} exam ${k + 1}`;
    if (qq.some(q => !q)) return err.push(n + ': question missing ' + s.ids.filter(id => !by[id]));
    if (qq.length !== F.N) err.push(`${n}: ${qq.length} questions`);
    if (s.parts.reduce((t, x) => t + x[1], 0) !== qq.length || s.parts.some(([id, c]) => F.CFG[mid].find(p => p.id === id).n !== c)) err.push(n + ': parts ' + JSON.stringify(s.parts));
    qq.forEach(q => { if (!ok.has(q.ch) || !F.usable(q)) err.push(`${n}: ${q.id} must not come`); if (seen.has(q.id)) err.push(`${n}: ${q.id} twice`); seen.add(q.id); });
    qq.forEach((q, i) => qq.slice(0, i).forEach(r => { if (q.sub === r.sub && !(q.case && q.case === r.case) && F.twin(q, r)) err.push(`${n}: ${q.id} = ${r.id}`); }));
  });
  return err;
}
module.exports = { bank, check };
if (require.main === module) {
  const again = process.argv.slice(2).filter(x => x !== '--new'), M = bank();
  let old = {}; if (fs.existsSync(OUT)) { const w = { window: { EFM2_FINALS: { SETS: {} } } }; vm.runInNewContext(fs.readFileSync(OUT, 'utf8'), w); old = w.window.EFM2_FINALS.SETS; }
  const all = {};
  for (const mid of Object.keys(F.CFG)) {
    const qs = M[mid].q;
    let sets = again.includes(mid) ? null : old[mid];
    if (!sets) {
      const avoid = new Set(); sets = [];
      for (let k = 1; k <= 4; k++) {
        const s = F.draw(mid, qs, { rnd: rng(`${mid} ${k} v1`), prof: k === 1 ? .72 : .5, top: k === 1, avoid });
        s.ids.forEach(id => avoid.add(id)); sets.push(s);
      }
    }
    const err = check(mid, sets, qs); if (err.length) { console.error(err.join('\n')); process.exitCode = 1; }
    all[mid] = sets;
    const by = Object.fromEntries(qs.map(q => [q.id, q]));
    console.log(mid, 'bank', qs.filter(q => F.usable(q) && F.chapters(mid).includes(q.ch)).length, sets.map(s => { const q = s.ids.map(i => by[i]); return `${q.length}q (${q.filter(F.isProf).length} prof, ${q.filter(x => x.cat === 'cas').length} cases, ${new Set(q.map(x => x.ch)).size} ch)`; }).join(' · '));
  }
  fs.writeFileSync(OUT, '/* 4 fixed final papers per module (build/finals_build.js; rules in finals.js) */\nObject.assign(window.EFM2_FINALS.SETS,' + JSON.stringify(all) + ');\n');
}
