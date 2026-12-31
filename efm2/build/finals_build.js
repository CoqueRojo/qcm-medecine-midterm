#!/usr/bin/env node
/* The 4 fixed "Final exam" papers of each module -> ../final-sets.js
   node build/finals_build.js            write the papers that do not exist yet (the others never change: SAM compares his marks)
   node build/finals_build.js --new anat3 [...]   draw the papers of these modules again
   node build/finals_build.js --swap vf H 3   a chapter added late: 3 questions of each fixed paper give their place to 3 of chapter H, the rest stays
   node build/finals_build.js --out bioc     a chapter taken off the exam: only its questions leave the fixed papers, others take their places.
                                         Same command after AI questions were dropped: only they are replaced
   Exam 1 = the most likely one: the questions the profs repeat most. In the 4 papers, real questions with a sure correction first,
   then the variants of these questions (SAM, 28 Dec 2026).
   Every chapter of the exam is in every paper, in the numbers of finals.js (check() below). "at" = the day the papers of a
   module were drawn again: the site then counts them as new papers, and keeps the marks of the old ones apart.
   No question comes in two papers of a module. Rules and weights: ../finals.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), F = require('../finals.js'), OUT = path.join(ROOT, 'final-sets.js');
function bank() {
  const M = {}, E = { add(m) { M[m.id] = m; }, more(id, q) { M[id].q.push(...q); } }, c = { EFM2: E };
  vm.createContext(c);
  for (const f of [...Object.keys(F.CFG).flatMap(mid => [mid, "ai-" + mid]), "mid25"]) vm.runInContext(fs.readFileSync(path.join(ROOT, "data", f + ".js"), "utf8"), c);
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
    for (const p of F.CFG[mid]) {   // balanced: as many questions per chapter as finals.js says, rounded, and never 0
      const tot = Object.values(p.ch).reduce((a, b) => a + b, 0);
      const pair = (p.one || []).filter(l => l.reduce((t, c) => t + p.ch[c], 0) * p.n / tot < 2 - 1e-9);   // two halves of a lecture for one place
      for (const l of [...pair, ...Object.keys(p.ch).filter(c => !pair.flat().includes(c)).map(c => [c])]) {
        const c = l.join('/'), e = l.reduce((t, c) => t + p.ch[c], 0) * p.n / tot, x = qq.filter(q => l.includes(q.ch) && p.subs.includes(q.sub)).length;
        if (x < Math.max(1, Math.floor(e + 1e-9)) || x > Math.max(1, Math.ceil(e - 1e-9))) err.push(`${n}: ${x} questions of ${c}, expected about ${e.toFixed(1)}`); }
    }
    qq.forEach((q, i) => qq.slice(0, i).forEach(r => { if (q.sub === r.sub && !(q.case && q.case === r.case) && F.twin(q, r)) err.push(`${n}: ${q.id} = ${r.id}`); }));
  });
  return err;
}
// a new chapter in the papers that exist: the questions leave from the chapters that are the most above their weight (AI questions
// first, never one half of a clinical case), and the new ones take their places
function swap(mid, sets, qs, ch, n) {
  const by = Object.fromEntries(qs.map(q => [q.id, q])), part = F.CFG[mid].find(p => ch in p.ch), used = new Set(sets.flatMap(s => s.ids));
  const fresh = qs.filter(q => q.ch === ch && F.usable(q) && !q.case && !used.has(q.id)).sort((a, b) => /^fin/.test(b.id) - /^fin/.test(a.id));
  sets.forEach((s, k) => {
    const rnd = rng(`${mid} ${k + 1} ${ch} swap`);
    for (let i = s.ids.filter(id => by[id].ch === ch).length; i < n; i++) {
      const inP = s.ids.map(id => by[id]).filter(q => q.ch in part.ch && q.ch !== ch), cnt = {}; inP.forEach(q => { cnt[q.ch] = (cnt[q.ch] || 0) + 1; });
      const out = inP.filter(q => !q.case).map(q => [cnt[q.ch] - part.ch[q.ch] - (F.isProf(q) ? 1 : 0) + rnd() * .5, q]).sort((a, b) => b[0] - a[0])[0][1];
      const x = fresh.findIndex(q => !s.ids.some(id => id !== out.id && by[id].sub === q.sub && F.twin(by[id], q)));
      s.ids[s.ids.indexOf(out.id)] = fresh.splice(x, 1)[0].id;
    }
  });
}
// a chapter off the exam: each of its questions gives its place to one of the chapter that is the most under its weight,
// of the same kind (prof or AI) when there is one, the likeliest first
function out(mid, sets, qs) {
  const by = Object.fromEntries(qs.map(q => [q.id, q])), ok = new Set(F.chapters(mid)), used = new Set(sets.flatMap(s => s.ids));
  sets.forEach((s, k) => {
    let n = 0;
    const partAt = i => { let at = 0; const x = s.parts.find(([, c]) => (at += c) > i); return F.CFG[mid].find(p => p.id === x[0]); };
    for (const id of s.ids.slice()) {
      // an AI question taken off the site (DROP in build/ai): its id says its chapter
      const gone = by[id] ? null : (id.match(new RegExp(`^(?:ai|fin|pas|var)${mid}(\\w+)-`)) || [])[1];
      const old = by[id] || { ch: gone, sub: (qs.find(q => q.ch === gone) || {}).sub, cat: 'gen' }; if (by[id] && ok.has(old.ch) && F.usable(old)) continue;
      const part = partAt(s.ids.indexOf(id)), rest = s.ids.filter(x => x !== id).map(x => by[x]), cnt = {}; rest.forEach(q => { cnt[q.ch] = (cnt[q.ch] || 0) + 1; });
      const can = qs.filter(q => q.ch in part.ch && part.subs.includes(q.sub) && F.usable(q) && !q.case && !used.has(q.id) && !rest.some(r => r.sub === q.sub && F.twin(r, q)));
      const score = q => 3 * (part.ch[q.ch] - (cnt[q.ch] || 0)) + (F.isProf(q) === F.isProf(old) ? 6 : 0) + (q.v ? 5 : 0) + F.likely(q);   // a close copy of a real question before another AI question
      const x = can.sort((a, b) => score(b) - score(a))[0];
      s.ids[s.ids.indexOf(id)] = x.id; used.add(x.id); n++;
    }
    console.log(`${mid} exam ${k + 1}: ${n} questions replaced`);
  });
}
// the version of a paper: the day, and a letter when it was already drawn that day (2026-12-25, 2026-12-25b ...)
function stamp(prev) {
  const day = new Date().toISOString().slice(0, 10), was = (prev || {}).at || '';
  return was.startsWith(day) ? day + String.fromCharCode((was.charCodeAt(10) || 97) + 1) : day;
}
module.exports = { bank, check };
if (require.main === module) {
  const sw = process.argv.indexOf('--swap'), SWAP = sw > 0 ? { mid: process.argv[sw + 1], ch: process.argv[sw + 2], n: +process.argv[sw + 3] } : null;
  const ow = process.argv.indexOf('--out'), OUTM = ow > 0 ? process.argv[ow + 1] : '';
  const again = SWAP || OUTM ? [] : process.argv.slice(2).filter(x => x !== '--new'), M = bank();
  let old = {}; if (fs.existsSync(OUT)) { const w = { window: { EFM2_FINALS: { SETS: {} } } }; vm.runInNewContext(fs.readFileSync(OUT, 'utf8'), w); old = w.window.EFM2_FINALS.SETS; }
  const all = {};
  for (const mid of Object.keys(F.CFG)) {
    const qs = M[mid].q;
    let sets = again.includes(mid) ? null : old[mid];
    if (!sets) {
      const avoid = new Set(); sets = [];
      for (let k = 1; k <= 4; k++) {
        const s = F.draw(mid, qs, { rnd: rng(`${mid} ${k} v3`), prof: k === 1 ? .85 : .7, top: k === 1, avoid });
        s.ids.forEach(id => avoid.add(id)); if (again.includes(mid)) s.at = stamp((old[mid] || [])[k - 1]); sets.push(s);
      }
    }
    if (SWAP && SWAP.mid === mid) swap(mid, sets, qs, SWAP.ch, SWAP.n);
    if (OUTM === mid) out(mid, sets, qs);
    const err = check(mid, sets, qs); if (err.length) { console.error(err.join('\n')); process.exitCode = 1; }
    all[mid] = sets;
    const by = Object.fromEntries(qs.map(q => [q.id, q]));
    console.log(mid, 'bank', qs.filter(q => F.usable(q) && F.chapters(mid).includes(q.ch)).length, sets.map(s => { const q = s.ids.map(i => by[i]); return `${q.length}q (${q.filter(F.sure).length} sure prof, ${q.filter(x => x.v).length} variants, ${q.filter(x => x.cat === 'cas').length} cases, ${new Set(q.map(x => x.ch)).size} ch)`; }).join(' · '));
  }
  fs.writeFileSync(OUT, '/* 4 fixed final papers per module (build/finals_build.js; rules in finals.js) */\nObject.assign(window.EFM2_FINALS.SETS,' + JSON.stringify(all) + ');\n');
}
