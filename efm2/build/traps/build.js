/* build/traps/<module>.txt → traps/<module>.js + traps/index.js   (page #/traps, traps.js)
     node build/traps/build.js            check everything and write
     node build/traps/build.js --ai res   show AI questions close to each trap of a part (to choose the "a" lines by hand)
   The format of the sources and the rules: build/README.md, « The professor's traps ». */
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../.."), F = require(path.join(ROOT, "finals.js"));
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const MODS = ["anat3", "vf", "phy2", "sem1", "bioc", "hist"];
const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext("var EFM2={m:{},add(x){this.m[x.id||x.key]=x},more(m,q){this.m[m].q.push(...q)}}", ctx);
for (const f of [...MODS, "mid25", ...MODS.map(m => "ai-" + m)]) vm.runInContext(read("data/" + f + ".js"), ctx);
const DATA = ctx.EFM2.m, REAL = new Set(["exam", "class", "bank", "set"]);
const plain = s => String(s).replace(/<\/?[a-z][^>]*>/gi, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const paper = s => s.split(" · ")[0];
const errs = [], bad = m => { errs.push(m); };

function parse(mid) {
  const f = path.join(__dirname, mid + ".txt"), parts = []; let P, T;
  fs.readFileSync(f, "utf8").split("\n").forEach((l, i) => {
    const at = `${mid}.txt:${i + 1}`, L = l.trim(); if (!L) return;
    let m;
    if (m = L.match(/^@part (\w+)$/)) { parts.push(P = { k: m[1], subs: [m[1]], top: [], tr: [], at }); T = null; }
    else if (m = L.match(/^@(subs|who|papers|note) (.+)$/)) P[m[1]] = m[1] === "subs" ? m[2].split(" ") : m[1] === "papers" ? m[2].split("|") : m[2];
    else if (L[0] === "=") { const [t, ch, ids, ...r] = L.slice(1).split(" | "); if (!r.length) bad(`${at} topic without a line to know`); P.top.push({ t: t.trim(), c: ch, ids: (ids || "").trim().split(/\s+/), w: r.join(" | "), at }); }
    else if (L[0] === "#") P.tr.push(T = { t: L.slice(1).trim(), x: [], ai: [], at });
    else if (L[0] === ">") T.h = L.slice(1).trim();
    else if (L[0] === "!") T.tip = L.slice(1).trim();
    else if (L[0] === "~") { const [c, r] = [L.slice(1, L.indexOf(" : ")).trim(), L.slice(L.indexOf(" : ") + 3)]; T.c = c.split(" "); T.re = new RegExp(r, "i"); }
    else if (m = L.match(/^([xn]) (\w+) "(.+?)" \| (.+)$/)) T.x.push({ n: m[1] === "n", id: m[2], f: m[3], w: m[4], at });
    else if (m = L.match(/^a (.+)$/)) T.ai.push(...m[1].split(" ").map(id => ({ id, at })));
    else bad(`${at} line not understood: ${L}`);
  });
  return parts;
}

const out = {}, IX = {};
for (const mid of MODS) {
  if (!fs.existsSync(path.join(__dirname, mid + ".txt"))) continue;
  const M = DATA[mid], Q = Object.fromEntries(M.q.map(q => [q.id, q]));
  const FIN = F.chapters(mid); out[mid] = []; IX[mid] = [];
  for (const P of parse(mid)) {
    const ok = q => REAL.has(q.cat) && P.subs.includes(q.sub), mine = q => q.src.filter(s => P.papers.some(p => s.startsWith(p)));
    const live = q => q.a.length < q.o.length, off = q => !FIN.includes(q.ch);
    const get = (id, at) => {
      const q = Q[id];
      if (!q) return bad(`${at} ${id} does not exist`);
      if (!ok(q)) return bad(`${at} ${id} is not a real question of this part (${q.cat}, ${q.sub})`);
      if (!mine(q).length) return bad(`${at} ${id} is not from this professor's papers: ${q.src.join("; ")}`);
      if (off(q)) return bad(`${at} ${id} chapter ${q.ch} is not on the final`);
      return q;
    };
    for (const p of P.papers) if (!M.q.some(q => ok(q) && q.src.some(s => s.startsWith(p)))) bad(`${P.at} no question from the paper "${p}"`);
    // how the professor writes: every real question of the papers, on the chapters of the final
    const all = M.q.filter(q => ok(q) && mine(q).length && !off(q)), rep = all.filter(q => new Set(mine(q).map(paper)).size > 1);
    const NOT = /\b(NOT|EXCEPT|INCORRECT|FALSE|WRONG|except|incorrect|not (true|correct|a|an|part|one)|false|wrong)\b/;
    const st = { n: all.length, r: [1, 2, 3, 4].map(k => all.filter(q => (k < 4 ? q.a.length === k : q.a.length > 3)).length), rep: rep.length, not: all.filter(q => NOT.test(plain(q.q))).length, warn: all.filter(q => q.ks === "warn").length, p: [...new Set(all.flatMap(q => mine(q).map(paper)))].length };
    const top = P.top.map(t => {
      const qs = t.ids.map(id => get(id, t.at)).filter(Boolean), chs = t.c.split(" ");
      for (const c of chs) if (!M.chapters.some(x => x[0] === c || x.id === c) && !JSON.stringify(M).includes(`"ch":"${c}"`)) bad(`${t.at} unknown chapter ${c}`);
      if (!qs.some(q => chs.includes(q.ch))) bad(`${t.at} no question of chapter ${t.c}: ${qs.map(q => q.id + " " + q.ch).join(", ")}`);
      const sub = qs[0] && qs.find(q => chs.includes(q.ch)) || qs[0] || {};
      return { t: t.t, s: sub.sub, c: chs[0], n: qs.length, k: qs.reduce((a, q) => a + mine(q).length, 0), p: [...new Set(qs.flatMap(q => mine(q).map(paper)))].length, w: t.w, q: qs.filter(live).map(q => q.id) };
    }).sort((a, b) => b.k - a.k || b.n - a.n);
    const tr = P.tr.map(t => {
      if (!t.h || !t.tip || !t.re) bad(`${t.at} "${t.t}": a > line, a ! line and a ~ line are needed`);
      if (t.x.length < 2) bad(`${t.at} "${t.t}": two examples at least`);
      const x = t.x.map(e => {
        const q = get(e.id, e.at); if (!q) return null;
        if (!live(q)) bad(`${e.at} ${e.id}: the four options are right, this question is not shown on the site`);
        const hit = q.o.map((o, i) => plain(o).toLowerCase().includes(e.f.toLowerCase()) ? i : -1).filter(i => i >= 0);
        const exact = hit.filter(i => plain(q.o[i]).toLowerCase() === e.f.toLowerCase()), i = exact.length === 1 ? exact[0] : hit.length === 1 ? hit[0] : -1;
        if (i < 0) return bad(`${e.at} ${e.id}: "${e.f}" is in ${hit.length} options → ${q.q} :: ${q.o.map((o, k) => (q.a.includes(k) ? "+" : "-") + plain(o)).join(" | ")}`), null;
        if (e.n && !NOT.test(plain(q.q))) bad(`${e.at} ${e.id}: "n" is for a question that asks for the false answer → ${q.q}`);
        if (q.a.includes(i) !== e.n) bad(`${e.at} ${e.id}: "${e.f}" is a ${e.n ? "WRONG" : "RIGHT"} option → ${q.q} :: ${q.o.map((o, k) => (q.a.includes(k) ? "+" : "-") + plain(o)).join(" | ")}`);
        return e.n ? { q: e.id, o: i, w: e.w, n: 1 } : { q: e.id, o: i, w: e.w };
      }).filter(Boolean);
      const ai = t.ai.map(({ id, at }) => {
        const q = Q[id];
        if (!q || !/^(gen|cas)$/.test(q.cat)) return bad(`${at} ${id} is not an AI question`), null;
        if (!P.subs.includes(q.sub) || off(q) || !live(q)) return bad(`${at} ${id} is of another part, off the final or not shown`), null;
        return id;
      }).filter(Boolean);
      return { t: t.t, h: t.h, tip: t.tip, x, ai, re: t.re, c: t.c };
    });
    out[mid].push({ k: P.k, s: P.subs, who: P.who, papers: P.papers, note: P.note, st, top, tr });
    IX[mid].push([P.k, P.who, tr.length, st.n, P.subs]);
  }
}

if (process.argv[2] === "--ai") {
  const w = s => new Set(plain(s).toLowerCase().match(/[a-z0-9₀-₉²⁺⁻]{4,}/g) || []);
  for (const mid of MODS) for (const P of out[mid] || []) if (P.k === process.argv[3]) for (const t of P.tr) {
    const Q = DATA[mid].q, ex = t.x.map(e => Q.find(q => q.id === e.q)), bag = ex.map(q => w(q.q + " " + q.o.join(" ")));
    const c = Q.filter(q => /^(gen|cas)$/.test(q.cat) && P.s.includes(q.sub) && t.c.includes(q.ch) && q.a.length < q.o.length).map(q => {
      const wr = q.o.filter((o, i) => !q.a.includes(i) && t.re.test(plain(o))).length; if (!wr) return null;
      const b = w(q.q + " " + q.o.join(" ")), sim = Math.max(...bag.map(e => [...b].filter(x => e.has(x)).length / Math.sqrt(b.size * e.size)));
      return { q, s: sim + wr * .06 };
    }).filter(Boolean).sort((a, b) => b.s - a.s);
    console.log(`\n### ${t.t}  (${c.length})`);
    for (const { q } of c.slice(0, +process.argv[4] || 8)) console.log(`${q.id} ${q.ch} ${plain(q.q).slice(0, 170)} :: ${q.o.map((o, k) => (q.a.includes(k) ? "+" : "-") + plain(o).slice(0, 75)).join(" | ")}`);
  }
  process.exit();
}
if (errs.length) { console.error(errs.join("\n") + `\n${errs.length} problems, nothing written`); process.exit(1); }
const head = "/* Written by build/traps/build.js from build/traps/*.txt: do not edit by hand. */\n", dir = path.join(ROOT, "traps");
fs.mkdirSync(dir, { recursive: true });
for (const mid in out) {
  for (const P of out[mid]) for (const t of P.tr) { delete t.re; delete t.c; }
  fs.writeFileSync(path.join(dir, mid + ".js"), `${head}(window.EFM2_TRAP_D = window.EFM2_TRAP_D || {}).${mid} = ${JSON.stringify(out[mid])};\n`);
}
fs.writeFileSync(path.join(dir, "index.js"), `${head}window.EFM2_TRAP_I = ${JSON.stringify(IX)};\n`);
for (const mid in out) for (const P of out[mid]) console.log(`${mid} ${P.k}: ${P.st.n} real questions, ${P.top.length} topics, ${P.tr.length} traps, ${P.tr.reduce((a, t) => a + t.x.length, 0)} examples, ${P.tr.reduce((a, t) => a + t.ai.length, 0)} AI questions`);
