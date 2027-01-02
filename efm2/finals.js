/* EFM2 · "Final exam training" (#/final/<module>), asked by SAM on 21 Dec 2026.
   A final is 50 questions in 60 minutes, split into the parts of the module. This file says what a likely final looks like
   (how many questions from each part and each chapter) and draws one from the question bank. It is used by the site (app.js)
   and by build/finals_build.js, which freezes 4 exams per module in final-sets.js.

   n: the questions of each part, the real ones (SAM, 28 Dec 2026): Anatomy neuro 50 %, ENT 20 %, maxillofacial 8 questions and
      anatomy of the eye 7 · Physiology 26 / 24 / 26 / 24 % · Semiology 26 / 24 / 26 / 24 % · Vital Functions 60 %, First Aid
      40 % · History 64 %, Art 36 % · Biochemistry alone. OLD: the parts of the papers taken before that date
   ch: how many questions a chapter is expected to get in one exam. Balanced (SAM, 25 Dec 2026): about the same for every
       lecture, the halves of a lecture (N2a, N2b ...) sharing its number, a little more where the real papers and the length
       of the lecture say so. Every chapter listed is in every paper; a chapter that is not listed never comes:
   anat3  F1, F2a, F2b, F3a, F3b, O1, O2, O3   not on the final (SAM, 16 Dec 2026; F3a, the external carotid, was put back on
                                               28 Dec as probable, and taken out again by SAM on 31 Dec)
   bioc   C6, C9, C12, C14                      not on the final (SAM, 25 Dec 2026): lipids, electrophoresis, iron, acid-base
   sem1   OLD, RX, CX · phy2 X0 · vf X · fa X1  papers of former profs, not in the course of this year
   r: out of 100 questions of the prof's real papers, how many have 1, 2 and 3 right options
      (hist: the Midterm 2025-26, History only, always 1, and the mock of 2 Jan 2027, 20/20 on Evalbox, counted twice: 15 questions of History, one of them
       with 2 right options, and the first 10 of Art, always 1. Both papers ask the chapters H1 to H5 and, in Art, emotional intelligence (8 of 10) and
       the faces (2 of 10): these chapters have more, the others stay with less)
      (bioc: the two latest papers of the prof only, Final 2025-26 and Midterm 2026-27: 18 with one, 52 with two, none with three.
       The older ones had some with three: they stay in the chapters and in the passes, not in the finals.
       The mock of 1 Jan 2027, 20/20 on Evalbox, counts twice and says the same: 6 with one, 19 with two, none with three)
      (anat3: the mock of Dec 2026, this year's profs, counts more than the old papers: 9 questions of neuro out of 10 with 2)
      (vf: the mock of Dec 2026 counts twice. It had no question with three right options, and nothing on the brain, the heart and the
       lungs: these three chapters stay, with a little less, and endocrine, asked 9 times out of 19, has more)
      (phy2: the mock of Dec 2026 counts twice for Renal and Bioenergetics: the 10 questions with a sure key, none with one right option. Pr Covasa: always one)
      (sem1: the mock of Dec 2026 counts twice, its correction gave 20/20: 9 of the 10 of Pr Zaghba have two right options, 4 are on cough and vomica)
      0 = the prof does not write any: such a question does not come, as long as the chapter has enough others
   cas: questions on a patient case (AI) in one paper, at most, rounded (.4: none in a paper, some in a training on the part
        alone): the real papers have few of them
   one: the two halves of one lecture share one question of a full paper (one of them, by lot); a longer paper has both
   FOCUS: chapters to work on first. Semiology 1 (SAM, 25 Dec 2026, from the class delegate, NOT confirmed by the professor): in
          Endocrine every lecture can come, but mostly thyroid, parathyroid, adrenal and diabetes: 9 questions out of 12, the
          3 other lectures keep one each. The share of Endocrine in the paper does not change
   Real questions first (SAM, 28 Dec 2026): as many real questions of the profs with a sure correction as there are (sure() below),
   then the variants of these questions (build/ai/var, q.v = the real question that is copied), and only then the rest
   After any news on what is examined: change ch, FOCUS and OFF here, then node build/finals_build.js --new <module> */
(() => {
  const CFG = {
    anat3: [
      { id: 'neuro', t: 'Neuroanatomy', by: 'Pr F. Fliyou', subs: ['neuro'], n: 25, r: [25, 60, 15], cas: 1, ch: { N1: 1.5, N2a: 1.5, N2b: 1.5, N2c: 1.5, N3: 2, N4: 2.3, N5: 1.9, N6: 1.8, N7: 1.9, N9: 2, N10a: 1.6, N10b: 1.5, N11: 2.1, N12: 1.9 } },
      { id: 'ent', t: 'ENT', by: 'Pr A. Hajjij', subs: ['ent'], n: 10, r: [20, 55, 25], cas: 1, ch: { E1: 1.25, E2: 1.25, E3: 1.25, E4: 1.25, E5: 1.25, E6: 1.25, E7: 1.25, E8: 1.25 } },
      { id: 'mxf', t: 'Maxillofacial', by: 'Pr Z. Jamil Sohail', subs: ['mx'], n: 8, r: [96, 4, 0], cas: 1.4, ch: { F4: 2.8, F5a: 2.6, F5b: 2.6 } },
      { id: 'eye', t: 'Anatomy of the eye', by: 'Pr Z. Jamil Sohail', subs: ['mx'], n: 7, r: [96, 4, 0], cas: 1.2, ch: { O4: 2.4, O5: 2.3, O6: 2.3 } }],
    vf: [
      { id: 'vf', t: 'Vital Functions', by: 'Pr A. Haoudar', subs: ['vf'], n: 30, r: [6, 68, 26], cas: 1, ch: { A: 3.6, B: 3.4, C: 3.4, E: 4.6, F: 6, G: 4.8, H: 4.2 } },
      { id: 'fa', t: 'First Aid', by: 'Pr A. Haoudar', subs: ['fa'], n: 20, r: [40, 32, 28], cas: 1, ch: { FA1: 3.2, FA2: 2.4, FA3: 2.4, FA4: 2.4, FA5: 2.4, FA6: 2.4, FA7: 2.4, FA8: 2.4 } }],
    phy2: [
      { id: 'ren', t: 'Renal', by: 'Pr A.T. Dinh-Xuan', subs: ['ren'], n: 13, r: [25, 35, 40], cas: .6, ch: { R1: 1.8, R2: 1.6, R3: 1.8, R4a: 1.1, R4b: 1.4, R5a: 1.4, R5b: 1.4, R6: 1.6, RX: .9 } },
      { id: 'bio', t: 'Bioenergetics', by: 'Pr A.T. Dinh-Xuan', subs: ['bio'], n: 12, r: [25, 35, 40], cas: .4, ch: { B1: 2, B2a: 1.8, B2b: 1.6, B3: 1.9, B4: 1.9, B5a: 1.4, B5b: 1.4 } },
      { id: 'neu', t: 'Neurophysiology', by: 'Pr M. Covasa', subs: ['neu'], n: 13, r: [100, 0, 0], cas: .6, ch: { N1a: 1, N1b: .8, N2a: 1.2, N2b: 1.2, N3a: 1.2, N3b: 1, N4: 1.2, N5: 1.2, N6: 1.1, N7: 1, N8: 1.1, N9: 1 } },
      { id: 'mus', t: 'Neuromuscular', by: 'Pr M. Covasa', subs: ['mus'], n: 12, r: [100, 0, 0], cas: .4, ch: { M1: 1.8, M2: 1.8, M3: 2, M4: 1.7, M5: 1.6, M6: 1.2, M7: 1.9 } }],
    sem1: [
      { id: 'res', t: 'Respiratory', by: 'Pr N. Zaghba', subs: ['res'], n: 13, r: [9, 85, 6], cas: 1, ch: { R1a: 2.4, R1b: 1.9, R2a: 1.7, R2b: 1.8, R3a: 2, R3b: 1.7, R3c: 1.5 } },
      { id: 'car', t: 'Cardiovascular', by: 'Pr A.T. Dinh-Xuan', subs: ['car'], n: 12, r: [20, 37, 43], cas: 1, ch: { C1: 2.1, C2: 2.1, C3: 2, C4: 2, C5: 1.9, C6: 1.9 } },
      { id: 'end', t: 'Endocrine', by: 'Pr I. Hristov', subs: ['end'], n: 12, r: [15, 55, 30], cas: 4, one: [['E1a', 'E1b']], ch: { E1a: .5, E1b: .5, E2: 2.4, E3: 2.2, E4a: 1.1, E4b: 1.1, E5: 1, E6a: 1.2, E6b: 1, E7: 1 } },
      { id: 'dig', t: 'Digestive', by: 'Pr Bahlaoui · Pr Khannoussi · Pr Taymi', subs: ['dig'], n: 13, r: [33, 57, 10], cas: 2, ch: { G1: 1, G2: 1.2, G3: 1.1, G4: 1.1, G5: 1.2, G6a: 1, G6b: 1, G7: 1, G8: 1, G9: 1.2, G10: 1.1, G11: 1.1 } }],
    bioc: [
      { id: 'bc', t: 'Clinical Biochemistry', by: 'Pr N. Kamal', subs: ['bc'], n: 50, r: [25, 75, 0], cas: 2, ch: { C1: 5, C2: 5, C3: 5, C4: 5, C5a: 3, C5b: 2, C7: 5, C8: 5, C10: 5, C11: 5, C13: 5 } }],
    hist: [
      { id: 'his', t: 'History of Medicine', by: 'Pr M. Fourtassi', subs: ['his'], n: 32, r: [96, 4, 0], cas: 0, ch: { H0: 1.6, H1: 5, H2: 6.2, H3: 5.4, H4: 4.8, H5: 4, H6: 2.5, H7: 2.5 } },
      { id: 'art', t: 'Art & Medicine', by: 'Pr M. Fourtassi', subs: ['art'], n: 18, r: [100, 0, 0], cas: 0, ch: { A0: 1.8, A1: 4, A2: 2.4, A3: 2.6, A4: 7.2 } }],
  };
  const OFF = { anat3: ['F1', 'F2a', 'F2b', 'F3a', 'F3b', 'O1', 'O2', 'O3'], bioc: ['C6', 'C9', 'C12', 'C14'] };   // told on the page
  const FOCUS = { sem1: { sub: 'end', ch: ['E2', 'E3', 'E4a', 'E4b', 'E6a', 'E6b'], what: 'thyroid, parathyroid, adrenal and diabetes', by: 'the class delegate' } };
  // parts that were cut in two on 28 Dec 2026: the marks, the duels and the exams in progress made before still name them
  const OLD = {
    anat3: { mx: { t: 'Maxillofacial and eye', subs: ['mx'], of: ['mxf', 'eye'] } },
    phy2: { dx: { t: 'Renal and Bioenergetics', subs: ['ren', 'bio'], of: ['ren', 'bio'] }, cov: { t: 'Neurophysiology and Muscle', subs: ['neu', 'mus'], of: ['neu', 'mus'] } },
  };
  const partOf = (mid, id) => (CFG[mid] || []).find(p => p.id === id) || (OLD[mid] || {})[id];
  // the points of a paper part by part, [part, questions, points ...]: a part cut in two since gives each half its share
  const today = (mid, pt) => pt.flatMap(x => {
    const o = (OLD[mid] || {})[x[0]]; if (!o) return [x];
    const l = CFG[mid].filter(p => o.of.includes(p.id)), tot = l.reduce((t, p) => t + p.n, 0);
    return l.map(p => [p.id, ...x.slice(1).map(v => v == null ? v : v * p.n / tot)]);
  });
  const N = 50, MIN = 60;
  const PROF = ['exam', 'class', 'bank', 'set'], isProf = q => PROF.includes(q.cat) && !q.nc;   // nc: nobody knows who wrote it (three neuro tests)

  // a question that may come: 1 to 3 right options, no mock paper, no TD. A prof question marked "check with the prof" stays:
  // most of them come from papers without a key (Midterm 2025-26), and the correction says so
  // nor a paper of a former prof (OTHER), even in a chapter of the exam (SAM, 28 Dec 2026: only what can come this year)
  const usable = q => !OTHER.has(q.id) && !q.ns && (isProf(q) || q.nc || ((q.cat === 'gen' || q.cat === 'cas') && q.ks !== 'warn')) && q.a.length && q.a.length < q.o.length && !(isProf(q) && q.src.length && q.src.every(x => /mock|student/i.test(x)));
  // a real question of this year's prof whose correction is sure: an official key, or an answer that the slides give without any doubt.
  // q.ns: an old real question on a point that is no longer on the slides (question bank 2016-2023): it stays in its chapter, never in an exam
  // DOUBT: the key is discussed, wrong, or beyond the course · OTHER: papers of former profs (q.nc = author not confirmed: not a prof question)
  const DOUBT = new Set(('a3008 a3043 a3070 a3071 a3073 a3240 a3315 a3317 a3320 a3322 a3325 mv01 mv13 mv22 mp09 mp16 vfmid01 vfmid04 vfmid07 vfmt07 vfmt08 vfmt12 vfem12 vfmid10 fa01 fa03 pr18 pr44 pc16 '
    + 'sz14 sc02 sc09 sd17 sd27 sd32 me15 sf24 sf29 bk06 bc25b bk16 bp35 bp37 hm08 '
    + 'bo0123 bo0218 bo0413 bo0722 bo0729 bo1120 bo1227 bo1229 bo1235').split(' '));
  const OTHER = new Set(('se01 se10 se11 se12 se13 se14 se15 se20 se21 se22 se23 se30 se40 se41 se42 se43 se50 se51 sd00 sd01 sd02 sd06 sd07 sd09 sd11 sd12 sd13 sd19 sd20 sd23 sd28 '
    + 'pc22 pc23 pc24 pc25 pc26 pc27').split(' '));
  const sure = q => isProf(q) && usable(q) && !DOUBT.has(q.id);
  // the order of the others: a variant of a real question, a real question that is not sure, any other AI question
  const rank = q => sure(q) ? 1 : q.v ? 60 : isProf(q) || q.nc ? 6 : 1;
  // the questions that come back in other words (repeats.js, build/repeats): [title, papers, ids]. A variant counts with the question it copies
  const REP = (typeof window !== 'undefined' ? window.EFM2_REPEATS : typeof require !== 'undefined' && require('./repeats.js')) || {}, FAM = {};
  for (const m in REP) for (const f of REP[m]) for (const id of f[2]) FAM[id] = f;
  const again = q => FAM[q.v || q.id];
  // how likely a question is to come back: asked in several papers, a real exam, a recent one, an official key
  function likely(q) {
    if (q.cat === 'cas') return 1;
    if (q.cat === 'gen') return /^fin/.test(q.id) ? 1.3 : 1;
    const t = q.src.join(' ');
    let w = { exam: 1, class: .85, bank: .8, set: .8 }[q.cat] || .7;
    w += .6 * Math.min(3, Math.max(q.n || 1, q.src.length, (again(q) || [])[1] || 1) - 1);   // asked several times, also in other words
    if (/2025-26|2026/.test(t)) w += .5; else if (/2025/.test(t)) w += .35; else if (/2024|2023-24/.test(t)) w += .2;
    if (/final|exam jan|exam jun/i.test(t)) w += .15;
    // the key itself is doubtful (not only missing): less often
    if (q.ks === 'warn' && !/no key|has no key/i.test(q.e || '')) w *= .6;
    return q.ks === 'off' ? w + .1 : w;
  }
  const STOP = new Set('the and for are was were that this with from which indicate correct following regarding answer answers propositions proposition statement statements about true false only can all not its their has have been does you your what who how when patient one two'.split(' '));
  // one spelling for both: haemolysis = hemolysis, synthesised = synthesized, oestrogen = estrogen
  const british = w => w.replace(/aem/g, 'em').replace(/^oe/, 'e').replace(/is(e|ed|es|ing|ation)$/, 'iz$1');
  const words = {};
  const toks = q => words[q.id] || (words[q.id] = new Set(((q.q + ' ' + q.a.map(i => q.o[i]).join(' ')).toLowerCase().match(/[a-zà-ÿ0-9β²⁺⁻]{3,}/g) || []).filter(w => !STOP.has(w)).map(w => british(w).replace(/(ies|es|s)$/, ''))));
  // the right options without hyphens, spaces and the usual nouns: "Incudo-malleolar" = "Incudomalleolar joint"
  const rights = {}, key = t => t.toLowerCase().replace(/\b(the|a|an|joints?|nerves?|arter(y|ies)|muscles?|glands?)\b/g, '').replace(/[^a-z0-9α-ω]/g, '');
  const ans = q => rights[q.id] || (rights[q.id] = q.a.map(i => key(q.o[i])).sort().join('|'));
  // the subject alone: "Regarding neuroblastoma:" = "Neuroblastoma:", "Ammonium blood circulating" = "Ammonium circulating in the blood"
  const stems = {}, stem = q => stems[q.id] || (stems[q.id] = [...new Set((q.q.toLowerCase().match(/[a-zà-ÿ0-9β]{2,}/g) || []).map(british)
    .filter(w => !STOP.has(w) && !/^(concerning|hormone|in|of|on|to|an|is|by|at|or|it|as|be)$/.test(w)))].sort().join(' ') || key(q.q));
  // the same question in other words: the same subject, the same right options, or most of the words shared
  function twin(a, b) {
    if (a.ch === b.ch && (a.v === b.id || b.v === a.id)) return true;   // a real question and its variant
    if (again(a) && again(a) === again(b)) return true;   // asked again in other words
    if (!a.case && !b.case && stem(a) === stem(b)) return true;
    if (ans(a) === ans(b) && (a.a.length > 1 || (a.ch === b.ch && !/^\d|^.{0,3}$/.test(ans(a))))) return true;
    const x = toks(a), y = toks(b); if (!x.size || !y.size) return false;
    let k = 0; for (const w of x) if (y.has(w)) k++;
    return k / (x.size + y.size - k) >= .5 || (Math.min(x.size, y.size) >= 5 && k / Math.min(x.size, y.size) >= .8);
  }
  function shuffle(a, rnd) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  /* Whole numbers of questions per chapter that add up to n (cap: questions there are). Asked by SAM on 25 Dec 2026: every
     chapter of the exam is in every paper, so each one first gets the whole part of its expected number, 1 at least; what
     is left goes by lot, one more each, in proportion to the rest. A short paper (a duel) can't hold them all: by lot only */
  function quotas(ch, n, cap, rnd) {
    const keys = shuffle(Object.keys(ch).filter(c => cap[c] > 0), rnd), tot = keys.reduce((t, c) => t + ch[c], 0), out = {}, rest = {};
    let given = 0;
    for (const c of keys) {
      const e = ch[c] * n / tot, k = n < keys.length ? 0 : Math.max(1, Math.floor(e + 1e-9));
      out[c] = Math.min(cap[c], k); given += out[c]; rest[c] = Math.max(0, e - k);
    }
    const left = n - given, sum = keys.reduce((t, c) => t + rest[c], 0);
    if (left > 0 && sum > 0) {
      const u = rnd(); let acc = 0;
      for (const c of keys) { const a = Math.floor(acc + u); acc += rest[c] * left / sum; const k = Math.min(cap[c] - out[c], Math.floor(acc + u + 1e-9) - a); out[c] += k; given += k; }
    }
    while (given > n) { const c = keys.filter(x => out[x]).sort((x, y) => out[y] - ch[y] * n / tot - out[x] + ch[x] * n / tot)[0]; out[c]--; given--; }
    while (given < n) { const c = keys.filter(x => out[x] < cap[x]).sort((x, y) => (out[x] + rnd()) / ch[x] - (out[y] + rnd()) / ch[y])[0]; if (!c) break; out[c]++; given++; }
    return out;
  }

  // the chapters of one paper: when two halves of a lecture have less than 2 questions together, one of them, by lot, takes its place
  function chOf(p, n, rnd) {
    const ch = Object.assign({}, p.ch), tot = Object.values(p.ch).reduce((a, b) => a + b, 0);
    for (const [a, b] of p.one || []) if ((ch[a] + ch[b]) * n / tot < 2 - 1e-9) { const [x, y] = rnd() < .5 ? [a, b] : [b, a]; ch[x] += ch[y]; delete ch[y]; }
    return ch;
  }

  /* One exam. qs: the questions of the module. o: { rnd, part: id of one part only, n, prof: share of prof questions,
     weight(q): how much this question is wanted now (never seen, missed, seen yesterday ...), avoid: Set of ids, top: take the
     likeliest ones first instead of drawing }. The share of the profs counts their sure questions only: see rank().
     Returns { ids, parts: [[part id, number of questions]] }: the parts one after the other, shuffled inside a part. */
  function draw(mid, qs, o = {}) {
    const rnd = o.rnd || Math.random, share = o.prof == null ? .6 : o.prof, avoid = o.avoid || new Set(), wt = o.weight || (() => 1);
    let parts = CFG[mid]; if (!parts) return { ids: [], parts: [] };
    if (o.part) parts = parts.filter(p => p.id === o.part).map(p => Object.assign({}, p, { n: o.n || N }));
    else if (o.n) {   // a shorter paper on the whole module (a duel): each part keeps its share
      let acc = 0, given = 0; const tot = parts.reduce((t, p) => t + p.n, 0);
      parts = parts.map(p => { acc += p.n; const k = Math.round(acc * o.n / tot) - given; given += k; return Object.assign({}, p, { n: k }); });
    }
    const ids = [], split = [], used = [];
    for (const p of parts) {
      const ch = chOf(p, p.n, rnd), at = {}; for (const c in ch) at[c] = [];
      for (const q of qs) if (at[q.ch] && p.subs.includes(q.sub) && usable(q) && !avoid.has(q.id)) at[q.ch].push(q);
      // a number of right options that the prof never uses: out, when the chapter keeps enough other questions
      if (p.r) for (const c in at) { const l = at[c].filter(q => p.r[q.a.length - 1] > 0); if (l.length >= 2 * Math.ceil(ch[c] * p.n / Object.values(ch).reduce((a, b) => a + b, 0))) at[c] = l; }
      const cap = {}; for (const c in at) cap[c] = at[c].length;
      const quota = quotas(ch, p.n, cap, rnd), got = [];
      // like the real papers of the prof: how many patient questions, and how many questions with 1, 2 or 3 right options
      const full = CFG[mid].find(x => x.id === p.id).n, maxCas = Math.round(p.cas * p.n / full), have = [0, 0, 0];
      const room = q => !p.r || have[q.a.length - 1] < p.r[q.a.length - 1] * p.n / 100;
      const strict = p.r && Math.max(...p.r) === 100;   // a prof who always has one right option: look at the whole list
      let cases = 0;
      const score = q => { const w = likely(q) * wt(q) * rank(q); return o.top ? w * (.85 + .3 * rnd()) : Math.pow(rnd(), 1 / Math.max(.01, w)); };
      const take = (c, k) => {
        // the variants not seen lately go before every other AI question
        const tier = q => q.v && wt(q) >= 1 ? 1 : 0;
        const sides = [at[c].filter(sure), at[c].filter(q => !sure(q))].map(l => l.map(q => [tier(q), score(q), q]).sort((a, b) => b[0] - a[0] || b[1] - a[1]).map(x => x[2]));
        for (; k > 0; k--) {
          let s = rnd() < share ? 0 : 1, q = null;
          for (let turn = 0; turn < 2 && !q; turn++, s = 1 - s) while (sides[s].length && !q) {
            // the first one with a wanted number of right options, among the best placed; else simply the first
            const l = sides[s], near = s ? l.filter(tier).length : 0;
            const w = l.slice(0, strict ? l.length : near || Math.max(5, Math.ceil(l.length * (s ? .6 : .25)))).findIndex(room);
            const x = l.splice(Math.max(0, w), 1)[0];
            if (x.cat === 'cas' && (cases >= maxCas || used.filter(y => y.case === x.case).length >= 2)) continue;
            if (used.some(y => (y.sub === x.sub && !(x.case && x.case === y.case)) && twin(x, y))) continue;
            q = x;
          }
          if (!q) return k;
          if (q.cat === 'cas') cases++;
          have[q.a.length - 1]++;
          used.push(q); got.push(q); at[c].splice(at[c].indexOf(q), 1);
        }
        return 0;
      };
      let miss = 0;
      for (const c of shuffle(Object.keys(quota), rnd)) miss += take(c, quota[c]);
      for (const c of shuffle(Object.keys(ch), rnd)) { if (!miss) break; miss = miss - 1 + take(c, 1); }
      for (let g = 0; miss && g < 40; g++) for (const c of shuffle(Object.keys(ch), rnd)) if (miss && !take(c, 1)) miss--;
      // two questions of one patient stay together, in the order of the case
      const units = {}; for (const q of got) (units[q.case || q.id] = units[q.case || q.id] || []).push(q);
      const list = shuffle(Object.values(units), rnd).flatMap(u => u.sort((a, b) => a.id < b.id ? -1 : 1));
      ids.push(...list.map(q => q.id)); split.push([p.id, list.length]);
    }
    return { ids, parts: split };
  }
  const chapters = mid => (CFG[mid] || []).flatMap(p => Object.keys(p.ch));
  const api = { N, MIN, CFG, OFF, FOCUS, partOf, today, usable, isProf, sure, likely, twin, again, draw, chapters, SETS: {} };
  if (typeof window !== 'undefined') window.EFM2_FINALS = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
