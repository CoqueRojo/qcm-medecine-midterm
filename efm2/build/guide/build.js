/* build/guide/<module>.txt + the real questions → guide/data.js   (page #/guide, guide.js)
     node build/guide/build.js          check everything, count again and write
     node build/guide/build.js --todo   print the real questions that have no type yet (after a new paper)
   Nothing is counted by hand: the .txt files only say what each real question is ABOUT. The questions that count for a professor
   are those of build/traps/<module>.txt (@papers), on the chapters of the final. How to add a paper: build/README.md, « Exam guide ». */
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../.."), F = require(path.join(ROOT, "finals.js")), read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const MODS = ["anat3", "vf", "phy2", "sem1", "bioc", "hist"], MOCK = "Evalbox Dec 2026", todo = process.argv[2] === "--todo";
const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext("var EFM2={m:{},add(x){this.m[x.id||x.key]=x},more(m,q){this.m[m].q.push(...q)}}", ctx);
for (const f of [...MODS, "mid25"]) vm.runInContext(read("data/" + f + ".js"), ctx);
for (const f of MODS) vm.runInContext(read("traps/" + f + ".js"), ctx);   // run build/traps/build.js first
const FAM = {}, WORDS = new Set(); { const R = require(path.join(ROOT, "repeats.js")); for (const m in R) if (WORDS.add(m)) for (const f of R[m]) for (const id of f[2]) FAM[id] = f; }   // asked again in other words
const DATA = ctx.EFM2.m, TRAPS = ctx.window.EFM2_TRAP_D, errs = [], bad = m => errs.push(m);
const plain = s => String(s).replace(/<\/?[a-z][^>]*>/gi, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
const paper = s => s.split(" · ")[0], year = p => p === MOCK ? 9999 : /class|quiz|bank|set/i.test(p) && !/20\d\d/.test(p) ? 0 : Math.max(1, ...(p.match(/20\d\d(-\d\d)?/g) || []).map(y => +y.slice(0, 4) + (y.length > 4 ? 1 : 0)));
const mix = l => [1, 2, 3, 4].map(k => l.filter(q => Math.min(4, q.a.length) === k).length);

function parse(mid) {
  const out = {}; let P;
  fs.readFileSync(path.join(__dirname, mid + ".txt"), "utf8").split("\n").forEach((l, i) => {
    const L = l.trim(); let m; if (!L) return;
    if (m = L.match(/^@part (\w+)$/)) out[m[1]] = P = { from: m[1], t: {} };
    else if (m = L.match(/^@from (\w+)$/)) P.from = m[1];
    else if (m = L.match(/^@types (.+)$/)) P.types = m[1].split(" ");
    else if (m = L.match(/^@none (.+)$/)) P.none = m[1];
    else if (m = L.match(/^(\w+): (.+)$/)) { if (!P.types.includes(m[1])) bad(`${mid}.txt:${i + 1} type ${m[1]} is not in @types`); for (const id of m[2].split(/\s+/)) (P.t[id] = P.t[id] || new Set()).add(m[1]); }
    else bad(`${mid}.txt:${i + 1} line not understood: ${L}`);
  });
  return out;
}

const out = {};
for (const mid of MODS) {
  const T = parse(mid); out[mid] = [];
  for (const p of F.CFG[mid]) {
    const G = T[p.id]; if (!G) { bad(`${mid}.txt: no @part ${p.id}`); continue; }
    if (G.none) { out[mid].push({ k: p.id, none: G.none }); continue; }
    const tr = TRAPS[mid].find(x => x.k === G.from); if (!tr) { bad(`${mid} ${p.id}: no part ${G.from} in the traps`); continue; }
    const mine = q => q.src.filter(s => tr.papers.some(x => s.startsWith(x)));
    const L = DATA[mid].q.filter(q => F.isProf(q) && p.subs.includes(q.sub) && q.ch in p.ch && mine(q).length), ids = new Set(L.map(q => q.id));
    for (const q of L) if (!G.t[q.id]) {
      bad(`${mid} ${p.id}: ${q.id} (${q.ch}) has no type`);
      if (todo) console.log(`${mid} ${p.id} [${G.types.join(" ")}] ${q.id} ${q.ch} ${plain(q.q)} :: ${q.o.map((o, i) => (q.a.includes(i) ? "+" : "-") + plain(o)).join(" | ")}`);
    }
    for (const id in G.t) if (!ids.has(id)) bad(`${mid} ${p.id}: ${id} has a type but is not a real question of this part`);
    const ty = l => G.types.map(t => [t, l.filter(q => (G.t[q.id] || new Set()).has(t)).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
    const names = [...new Set(L.flatMap(q => mine(q).map(paper)))].sort((a, b) => year(b) - year(a) || (a < b ? 1 : -1));
    const of = n => L.filter(q => mine(q).some(s => paper(s) === n)), mock = of(MOCK);
    // a question with one right option: is it the longest of the four? (one out of four by chance)
    const one = L.filter(q => q.a.length === 1 && q.o.length === 4), long = one.filter(q => { const n = q.o.map(o => plain(o).length); return n.every((x, i) => i === q.a[0] || x < n[q.a[0]]); });
    out[mid].push({
      k: p.id, who: tr.who, note: tr.note, tl: G.from, n: L.length, r: mix(L), long: [long.length, one.length],
      not: L.filter(q => /\b(NOT|EXCEPT|INCORRECT|FALSE|WRONG|except|incorrect|not (true|correct|a|an|part|one)|false|wrong)\b/.test(plain(q.q)) && !/true or false/i.test(q.q)).length,
      rep: L.filter(q => new Set(mine(q).map(paper)).size > 1 || (FAM[q.id] && FAM[q.id][2].some(id => id !== q.id && L.some(o => o.id === id && !mine(o).every(s => mine(q).map(paper).includes(paper(s))))))).length,
      words: WORDS.has(mid) ? 1 : undefined,   // the questions asked again in other words were looked for (build/repeats)
      pp: names.map(n => [n, of(n).length, mix(of(n))]), ty: ty(L),
      mk: mock.length ? { n: mock.length, r: mix(mock), ty: ty(mock) } : undefined,
      ch: Object.keys(p.ch).map(c => { const l = L.filter(q => q.ch === c), m = mock.filter(q => q.ch === c).length; return [c, l.length, l.reduce((t, q) => t + new Set(mine(q).map(paper)).size, 0), new Set(l.flatMap(q => mine(q).map(paper))).size, m, ty(l)]; }).sort((a, b) => b[2] - a[2]),
      top: tr.top.filter(t => t.c in p.ch && t.k > 1).map(t => [t.t, t.c, t.s, t.k, t.p, t.w])
    });
  }
}
if (errs.length) { console.error(errs.join("\n") + `\n${errs.length} problems, nothing written`); process.exit(1); }
fs.mkdirSync(path.join(ROOT, "guide"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "guide/data.js"), `/* Written by build/guide/build.js from build/guide/*.txt and the real questions: do not edit by hand. */\nwindow.EFM2_GUIDE_D = ${JSON.stringify(out)};\n`);
for (const m in out) for (const p of out[m]) console.log(p.none ? `${m} ${p.k}: no real paper` : `${m} ${p.k}: ${p.n} questions, right ${p.r.join("/")}, not ${p.not}, back ${p.rep}, longest ${p.long.join("/")}, ${p.ty.map(x => x.join(" ")).join(", ")}${p.mk ? ` · mock ${p.mk.n}: ${p.mk.r.join("/")}, ${p.mk.ty.map(x => x.join(" ")).join(", ")}` : ""}`);
