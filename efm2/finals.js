/* EFM2 · "Final exam training" (#/final/<module>), asked by SAM on 21 Dec 2026.
   A final is 50 questions in 60 minutes, split into the parts of the module. This file says what a likely final looks like
   (how many questions from each part and each chapter) and draws one from the question bank. It is used by the site (app.js)
   and by build/finals_build.js, which freezes 4 exams per module in final-sets.js.

   ch: how many questions a chapter is expected to get in one exam. From the real papers (Finals 2023 to 2026, midterms),
       the number of lectures of the chapter and what the profs insist on. A chapter that is not listed never comes:
   anat3  F1, F2a, F2b, F3a, F3b, O1, O2, O3   not on the final (list given by SAM, 16 Dec 2026)
   bioc   C6, C9, C12, C14                      not on the final (SAM, 25 Dec 2026): lipids, electrophoresis, iron, acid-base
   sem1   OLD, RX, CX · phy2 X0 · vf X · fa X1  papers of former profs, not in the course of this year */
(() => {
  const CFG = {
    anat3: [
      { id: 'neuro', t: 'Neuroanatomy', by: 'Pr F. Fliyou', subs: ['neuro'], n: 17, ch: { N1: 1, N2a: 1, N2b: .8, N2c: .8, N3: 1.8, N4: 2.2, N5: 1.3, N6: 1, N7: 1.3, N9: 1.5, N10a: 1, N10b: .8, N11: 1.3, N12: 1.2 } },
      { id: 'ent', t: 'ENT', by: 'Pr A. Hajjij', subs: ['ent'], n: 16, ch: { E1: 3.2, E2: .9, E3: 2.8, E4: 1.8, E5: 2.9, E6: 1.5, E7: 1.5, E8: 1.4 } },
      { id: 'mx', t: 'Maxillofacial', by: 'Pr Z. Jamil Sohail', subs: ['mx'], n: 17, ch: { F4: 3, F5a: 2.6, F5b: 2.6, O4: 3.4, O5: 2.8, O6: 2.6 } }],
    vf: [
      { id: 'vf', t: 'Vital Functions', by: 'Pr A. Haoudar', subs: ['vf'], n: 25, ch: { A: 4.4, B: 4, C: 4, E: 3.6, F: 2.6, G: 3.4, H: 3 } },
      { id: 'fa', t: 'First Aid', by: 'Pr A. Haoudar', subs: ['fa'], n: 25, ch: { FA1: 5, FA2: 3.5, FA3: 3, FA4: 2.5, FA5: 3.2, FA6: 3.3, FA7: 2.2, FA8: 2.3 } }],
    phy2: [
      { id: 'dx', t: 'Renal and Bioenergetics', by: 'Pr A.T. Dinh-Xuan', subs: ['ren', 'bio'], n: 25, ch: { R1: 2.3, R2: 1, R3: 2.4, R4a: .9, R4b: 1.8, R5a: 1.4, R5b: 1.4, R6: 1.2, RX: .6, B1: 2, B2a: 2.3, B2b: 1.8, B3: 1.7, B4: 1.7, B5a: 1.2, B5b: 1.3 } },
      { id: 'cov', t: 'Neurophysiology and Muscle', by: 'Pr M. Covasa', subs: ['neu', 'mus'], n: 25, ch: { N1a: 1.4, N1b: .9, N2a: 2.1, N2b: 2, N3a: 2, N3b: 1.2, N4: 1.6, N5: 1.4, N6: 1.2, N7: 1.1, N8: 1.2, N9: .9, M1: 1.6, M2: 1.4, M3: 1.6, M4: 1.2, M5: 1.2, M6: 1 } }],
    sem1: [
      { id: 'res', t: 'Respiratory', by: 'Pr N. Zaghba', subs: ['res'], n: 12, ch: { R1a: 2.2, R1b: 2.1, R2a: 1.6, R2b: 1.5, R3a: 2, R3b: 1.4, R3c: 1.2 } },
      { id: 'car', t: 'Cardiovascular', by: 'Pr A.T. Dinh-Xuan', subs: ['car'], n: 13, ch: { C1: 2.6, C2: 2.8, C3: 2.4, C4: 1.9, C5: 1.5, C6: 1.8 } },
      { id: 'end', t: 'Endocrine', by: 'Pr I. Hristov', subs: ['end'], n: 12, ch: { E1a: 1.1, E1b: 1.4, E2: 2, E3: 1.2, E4a: 1.2, E4b: 1.1, E5: .9, E6a: 1.4, E6b: 1, E7: .7 } },
      { id: 'dig', t: 'Digestive', by: 'Pr Bahlaoui · Pr Khannoussi · Pr Taymi', subs: ['dig'], n: 13, ch: { G1: .9, G2: 1.3, G3: 1, G4: 1.3, G5: 1.3, G6a: .8, G6b: .8, G7: 1, G8: .8, G9: 1.6, G10: 1.1, G11: 1.1 } }],
    bioc: [
      { id: 'bc', t: 'Clinical Biochemistry', by: 'Pr N. Kamal', subs: ['bc'], n: 50, ch: { C1: 5, C2: 5.1, C3: 4.7, C4: 4.1, C5a: 4.1, C5b: 2.6, C7: 5.4, C8: 5.3, C10: 4.7, C11: 5.3, C13: 3.7 } }],
    hist: [
      { id: 'his', t: 'History of Medicine', by: 'Pr M. Fourtassi', subs: ['his'], n: 25, ch: { H0: 1.5, H1: 3.4, H2: 3.4, H3: 3.4, H4: 3.4, H5: 3.6, H6: 2.8, H7: 3.5 } },
      { id: 'art', t: 'Art & Medicine', by: 'Pr M. Fourtassi', subs: ['art'], n: 25, ch: { A0: 3, A1: 5.5, A2: 4.5, A3: 4.5, A4: 7.5 } }],
  };
  const OFF = { anat3: ['F1', 'F2a', 'F2b', 'F3a', 'F3b', 'O1', 'O2', 'O3'], bioc: ['C6', 'C9', 'C12', 'C14'] };   // told on the page
  const N = 50, MIN = 60;
  const PROF = ['exam', 'class', 'bank', 'set'], isProf = q => PROF.includes(q.cat) && !q.im;   // im: Immunology module, other profs

  // a question that may come: 1 to 3 right options, no mock paper, no TD. A prof question marked "check with the prof" stays:
  // most of them come from papers without a key (Midterm 2025-26), and the correction says so
  const usable = q => (isProf(q) || ((q.cat === 'gen' || q.cat === 'cas') && q.ks !== 'warn')) && q.a.length && q.a.length < q.o.length && !(isProf(q) && q.src.length && q.src.every(x => /mock|student/i.test(x)));
  // how likely a question is to come back: asked in several papers, a real exam, a recent one, an official key
  function likely(q) {
    if (q.cat === 'cas') return 1;
    if (q.cat === 'gen') return /^fin/.test(q.id) ? 1.15 : 1;
    const t = q.src.join(' ');
    let w = { exam: 1, class: .85, bank: .8, set: .8 }[q.cat] || .7;
    w += .6 * Math.min(3, Math.max(q.n || 1, q.src.length) - 1);   // asked several times
    if (/2025-26|2026/.test(t)) w += .5; else if (/2025/.test(t)) w += .35; else if (/2024|2023-24/.test(t)) w += .2;
    if (/final|exam jan|exam jun/i.test(t)) w += .15;
    // the key itself is doubtful (not only missing): less often
    if (q.ks === 'warn' && !/no key|has no key/i.test(q.e || '')) w *= .6;
    return q.ks === 'off' ? w + .1 : w;
  }
  const STOP = new Set('the and for are was were that this with from which indicate correct following regarding answer answers propositions proposition statement statements about true false only can all not its their has have been does you your what who how when patient one two'.split(' '));
  const words = {};
  const toks = q => words[q.id] || (words[q.id] = new Set(((q.q + ' ' + q.a.map(i => q.o[i]).join(' ')).toLowerCase().match(/[a-zà-ÿ0-9β²⁺⁻]{3,}/g) || []).filter(w => !STOP.has(w)).map(w => w.replace(/(ies|es|s)$/, ''))));
  // the right options without hyphens, spaces and the usual nouns: "Incudo-malleolar" = "Incudomalleolar joint"
  const rights = {}, key = t => t.toLowerCase().replace(/\b(the|a|an|joints?|nerves?|arter(y|ies)|muscles?|glands?)\b/g, '').replace(/[^a-z0-9α-ω]/g, '');
  const ans = q => rights[q.id] || (rights[q.id] = q.a.map(i => key(q.o[i])).sort().join('|'));
  // the same question in other words: the same stem, the same right options, or most of the words shared
  function twin(a, b) {
    if (!a.case && !b.case && key(a.q) === key(b.q)) return true;
    if (a.a.length > 1 && ans(a) === ans(b)) return true;
    const x = toks(a), y = toks(b); if (!x.size || !y.size) return false;
    let k = 0; for (const w of x) if (y.has(w)) k++;
    return k / (x.size + y.size - k) >= .5 || (Math.min(x.size, y.size) >= 5 && k / Math.min(x.size, y.size) >= .8);
  }
  function shuffle(a, rnd) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  // whole numbers of questions per chapter that add up to n, on average the expected numbers (cap: questions there are)
  function quotas(ch, n, cap, rnd) {
    const keys = shuffle(Object.keys(ch).filter(c => cap[c] > 0), rnd), tot = keys.reduce((t, c) => t + ch[c], 0), out = {};
    let u = rnd(), acc = 0, given = 0;
    for (const c of keys) { const a = Math.floor(acc + u); acc += ch[c] * n / tot; const k = Math.min(cap[c], Math.floor(acc + u + 1e-9) - a); out[c] = k; given += k; }
    while (given > n) { const c = keys.filter(x => out[x]).sort((x, y) => out[y] - out[x])[0]; out[c]--; given--; }
    while (given < n) { const c = keys.filter(x => out[x] < cap[x]).sort((x, y) => (out[x] + rnd()) / ch[x] - (out[y] + rnd()) / ch[y])[0]; if (!c) break; out[c]++; given++; }
    return out;
  }

  /* One exam. qs: the questions of the module. o: { rnd, part: id of one part only, n, prof: share of prof questions,
     weight(q): how much this question is wanted now (never seen, missed, seen yesterday ...), avoid: Set of ids, top: take the
     likeliest ones first instead of drawing }.
     Returns { ids, parts: [[part id, number of questions]] }: the parts one after the other, shuffled inside a part. */
  function draw(mid, qs, o = {}) {
    const rnd = o.rnd || Math.random, share = o.prof == null ? .5 : o.prof, avoid = o.avoid || new Set(), wt = o.weight || (() => 1);
    let parts = CFG[mid]; if (!parts) return { ids: [], parts: [] };
    if (o.part) parts = parts.filter(p => p.id === o.part).map(p => Object.assign({}, p, { n: o.n || N }));
    else if (o.n) {   // a shorter paper on the whole module (a duel): each part keeps its share
      let acc = 0, given = 0; const tot = parts.reduce((t, p) => t + p.n, 0);
      parts = parts.map(p => { acc += p.n; const k = Math.round(acc * o.n / tot) - given; given += k; return Object.assign({}, p, { n: k }); });
    }
    const ids = [], split = [], used = [];
    let cases = 0; const maxCas = Math.round(.16 * parts.reduce((t, p) => t + p.n, 0));
    for (const p of parts) {
      const at = {}; for (const c in p.ch) at[c] = [];
      for (const q of qs) if (at[q.ch] && p.subs.includes(q.sub) && usable(q) && !avoid.has(q.id)) at[q.ch].push(q);
      const cap = {}; for (const c in at) cap[c] = at[c].length;
      const quota = quotas(p.ch, p.n, cap, rnd), got = [];
      const score = q => { const w = likely(q) * wt(q); return o.top ? w * (.85 + .3 * rnd()) : Math.pow(rnd(), 1 / Math.max(.01, w)); };
      const take = (c, k) => {
        const sides = [at[c].filter(isProf), at[c].filter(q => !isProf(q))].map(l => l.map(q => [score(q), q]).sort((a, b) => b[0] - a[0]).map(x => x[1]));
        for (; k > 0; k--) {
          let s = rnd() < share ? 0 : 1, q = null;
          for (let turn = 0; turn < 2 && !q; turn++, s = 1 - s) while (sides[s].length && !q) {
            const x = sides[s].shift();
            if (x.cat === 'cas' && (cases >= maxCas || used.filter(y => y.case === x.case).length >= 2)) continue;
            if (used.some(y => (y.sub === x.sub && !(x.case && x.case === y.case)) && twin(x, y))) continue;
            q = x;
          }
          if (!q) return k;
          if (q.cat === 'cas') cases++;
          used.push(q); got.push(q); at[c].splice(at[c].indexOf(q), 1);
        }
        return 0;
      };
      let miss = 0;
      for (const c of shuffle(Object.keys(quota), rnd)) miss += take(c, quota[c]);
      for (const c of shuffle(Object.keys(p.ch), rnd)) { if (!miss) break; miss = miss - 1 + take(c, 1); }
      for (let g = 0; miss && g < 40; g++) for (const c of shuffle(Object.keys(p.ch), rnd)) if (miss && !take(c, 1)) miss--;
      // two questions of one patient stay together, in the order of the case
      const units = {}; for (const q of got) (units[q.case || q.id] = units[q.case || q.id] || []).push(q);
      const list = shuffle(Object.values(units), rnd).flatMap(u => u.sort((a, b) => a.id < b.id ? -1 : 1));
      ids.push(...list.map(q => q.id)); split.push([p.id, list.length]);
    }
    return { ids, parts: split };
  }
  const chapters = mid => (CFG[mid] || []).flatMap(p => Object.keys(p.ch));
  const api = { N, MIN, CFG, OFF, usable, isProf, likely, twin, draw, chapters, SETS: {} };
  if (typeof window !== 'undefined') window.EFM2_FINALS = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
