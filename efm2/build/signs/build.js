/* build/signs/<module>.txt → signs/<module>.js + signs/index.js   (page #/signs, signs.js: « Key signs »)
     node build/signs/build.js            check everything and write
     node build/signs/build.js --words    also list the words of the "!" lines that the summary of the chapter does not have (read them)
   Format and rules: build/README.md, « Key signs ». */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '../..'), F = require(path.join(ROOT, 'finals.js')), WORDS = process.argv.includes('--words');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), MODS = ['anat3', 'vf', 'phy2', 'sem1', 'bioc', 'hist'];
const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext('var EFM2={m:{},add(x){this.m[x.id]=x},more(m,q){this.m[m].q.push(...q)}}', ctx);
for (const f of [...MODS, 'mid25']) vm.runInContext(read('data/' + f + '.js'), ctx);
const DATA = ctx.EFM2.m, errs = [], bad = m => errs.push(m);
const plain = s => String(s).replace(/<\/?[a-z][^>]*>/gi, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const cap = s => /^(pH|mRNA|tRNA)/.test(s) ? s : s[0].toUpperCase() + s.slice(1);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/* Whose question is it? SAM (25 Dec 2026): only the questions we are SURE the professor wrote. asked.txt says it, question by question:
   3 = sure · 2 = a real recent exam of this course that carries no name · 1 = an older exam or a former professor · 0 = unproven, mock exam,
   student sheet: the question is left out. */
const LV = { sure: 3, recent: 2, older: 1, other: 1, unproven: 0 }, WHO = {};
for (const l of read('build/signs/asked.txt').split('\n')) { const x = /^(\w+) (\w+): (.+)/.exec(l); if (x) for (const id of x[3].split(' ')) WHO[x[1] + ' ' + id] = LV[x[2]]; }
const level = (mid, id, q) => { const v = WHO[mid + ' ' + id]; if (v === undefined) return q ? +(q.cat === 'exam') : v; return v === 1 && q && q.src.every(s => /^Mock|training sheet|bank/i.test(s)) ? 0 : v; };
const sumText = key => { let o; const f = path.join(ROOT, 'sum', key + '.js'); if (!fs.existsSync(f)) return null; vm.runInNewContext(fs.readFileSync(f, 'utf8'), { EFM2: { sum: x => { o = x; } } }); const w = x => x == null ? '' : typeof x === 'object' ? Object.values(x).map(w).join(' ') : String(x); return plain(w(o)).toLowerCase(); };
const num = s => (s.replace(/(\d)[ \u202f](?=\d{3}\b)/g, '$1').match(/\d+(?:[.,]\d+)?/g) || []);
const out = {}, IX = {}, st = {}; let left = 0;
for (const mid of MODS) {
  const f = path.join(__dirname, mid + '.txt'); if (!fs.existsSync(f)) continue;
  const M = DATA[mid], Q = Object.fromEntries(M.q.map(q => [q.id, Object.assign(q, { mod: mid })])), D = out[mid] = {}, FIN = F.chapters(mid), rep = []; IX[mid] = {};
  let key, list, e, txt;
  fs.readFileSync(f, 'utf8').split('\n').forEach((l, i) => {
    const at = `${mid}.txt:${i + 1}`, L = l.trim(), r = L.slice(1).trim(); if (!L || /^# /.test(L)) return;
    if (/^## /.test(L)) { key = L.slice(3).trim(); const [m, s, c] = key.split('-'); txt = sumText(key); if (txt === null || m !== mid) return bad(`${at} no summary ${key}`); if ((D[s] = D[s] || {})[c]) bad(`${at} ${key} twice`); list = D[s][c] = []; list.key = key; return; }
    if (L[0] === '=') { if (list.some(x => x.n === r)) bad(`${at} "${r}" twice in ${key}`); list.push(e = { n: r, k: '', at, txt }); return; }
    if (!e) return bad(`${at} a line before the first "="`);
    if (L === '*') e.z = 1;
    else if (L[0] === '!') e.k = r; else if (L[0] === '-') e.c = r; else if (L[0] === 'x') e.x = r;
    else if (L[0] === '~') e.near = r.split(';').map(x => x.trim());
    else if (L[0] === '?') e.q = r.split(/\s+/);
    else bad(`${at} line not understood: ${L}`);
  });
  const names = new Set(Object.values(D).flatMap(o => Object.values(o)).flat().map(x => x.n));
  for (const [s, o] of Object.entries(D)) for (const [c, l] of Object.entries(o)) {
    if (l.length < 2) bad(`${mid}-${s}-${c}: two signs at least`);
    for (const x of l) {
      if (!x.k) bad(`${x.at} "${x.n}" has no "!" line`);
      if (x.k.length > 150) bad(`${x.at} "${x.n}": the line to learn is too long (${x.k.length})`);
      for (const t of ['k', 'c', 'x']) for (const n of num(x[t] || '')) if (!num(x.txt).includes(n) && !num(x.txt).includes(n.replace('.', ','))) (t === 'k' ? bad : m => WORDS && rep.push(m))(`${x.at} "${x.n}": the number ${n} is not in the summary`);
      // the line to learn must not give the name away in the quiz
      if (!x.z) for (const w of x.n.toLowerCase().match(/[a-z]{5,}/g) || []) if (new RegExp('\\b' + w + '\\b', 'i').test(x.k) && !/^(first|right|heart|nerve|syndrome|disease|early|cough|acute|chronic)$/.test(w)) bad(`${x.at} "${x.n}": the word "${w}" is in the line to learn`);
      for (const n of x.near || []) if (!names.has(n)) bad(`${x.at} "${x.n}": unknown neighbour "${n}"`);
      let a = 0; x.q = (x.q || []).filter(id => { const v = level(mid, id, Q[id]); if (v === undefined) return bad(`${x.at} question ${id} is not in asked.txt`), false; if (!v) left++; a = Math.max(a, v); return v; });
      if (a) x.a = a; 
      if (WORDS) { const miss = [...new Set((x.k + ' ' + (x.x || '')).toLowerCase().match(/[a-z]{5,}/g) || [])].filter(w => !x.txt.includes(w) && !x.txt.includes(w.slice(0, Math.max(4, w.length - 2)))); if (miss.length) rep.push(`${x.at} ${x.n}: ${miss.join(', ')}`); }
      st[mid + '-' + s] = st[mid + '-' + s] || [0, 0, 0, 0]; st[mid + '-' + s][0]++; if (x.a) st[mid + '-' + s][4 - x.a]++;
    }
    (IX[mid][s] = IX[mid][s] || {})[c] = [l.length, l.filter(x => x.a).length];
    o[c] = l.map(x => { const y = { n: esc(x.n), k: cap(esc(x.k)) }; if (x.c) y.c = cap(esc(x.c)); if (x.x) y.x = cap(esc(x.x)); if (x.a) { y.a = x.a; const have = x.q.filter(id => Q[id]); if (have.length) y.q = have; } if (x.near) y.o = x.near.map(esc); if (x.z) y.z = 1; return y; });
  }
  for (const c of FIN) { const s = (M.chapters.find(x => x.id === c) || {}).sub; const has = Object.entries(D[s] || {}).some(([k]) => k === c || k.startsWith(c)); if (!has) bad(`${mid}: no key sign for chapter ${c}, which is on the final`); }
  if (rep.length) console.log(rep.join('\n'));
}
if (errs.length) { console.error(errs.join('\n') + `\n${errs.length} problems, nothing written`); process.exit(1); }
const head = '/* Written by build/signs/build.js from build/signs/*.txt: do not edit by hand. */\n', dir = path.join(ROOT, 'signs');
fs.mkdirSync(dir, { recursive: true });
for (const m in out) fs.writeFileSync(path.join(dir, m + '.js'), `${head}(window.EFM2_SIGN_D = window.EFM2_SIGN_D || {}).${m} = ${JSON.stringify(out[m])};\n`);
fs.writeFileSync(path.join(dir, 'index.js'), `${head}window.EFM2_SIGN_I = ${JSON.stringify(IX)};\n`);
for (const k in st) console.log(`${k}: ${st[k][0]} key signs, ${st[k][1]} asked by the professor for sure, ${st[k][2]} very likely, ${st[k][3]} in an older exam`);
console.log(`${left} questions left out: nobody can prove that a professor wrote them`);
