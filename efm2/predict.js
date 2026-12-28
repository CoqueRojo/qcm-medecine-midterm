/* EFM2 · the predicted mark of each final (#/mark), asked by SAM on 21 Dec 2026.
   "If the exam was today": what the answers given on the site say about a 50-question final, out of 20.
   Used by app.js; build/tests/predict.js checks it on simulated students, whose real level is known.

   For each part of the final (parts, questions and weight of the chapters: finals.js) two readings are mixed:
   1. The final exam trainings: the points of the part in each paper. A paper weighs as much as its number of questions, half
      as much 5 days later. A fixed paper taken again does not count: its questions are known.
   2. The questions, chapter by chapter. The first answer to a question tells the level on questions never seen; doing the same
      question again until it is right does not. A question already done counts only for the share of the real paper that comes
      back from older papers (REP), and it fades like the memory of the site.
      This reading never weighs more than 80 % of one whole paper, so the trainings lead as soon as there is one.
   A chapter with no answer, not read and not learned counts low: it is what it would give today. */
(() => {
  const F = typeof window !== 'undefined' ? window.EFM2_FINALS : require('./finals.js');
  // the share of a paper already asked in an older one, counted in the latest papers of each prof on the site (21 Dec 2026):
  // neuro 0 of 29 · ENT 4 of 18 · maxillofacial 1 of 14 · VF 0 of 15 · First Aid 4 of 14 · Dinh-Xuan 22 of 31 · Covasa 0 of 18 ·
  // respiratory 5 of 9 · cardio 4 of 9 · endocrine 0 of 2 (new prof) · digestive 0 of 20 · biochemistry 9 of 70 · history: no paper.
  // Small numbers: each one is pulled towards 10 %
  const REP = { neuro: .04, ent: .22, mxf: .08, eye: .08, vf: .05, fa: .22, ren: .6, bio: .6, neu: .05, mus: .05, res: .35, car: .3, end: .08, dig: .05, bc: .13, his: 0, art: 0 };
  const DAY = 864e5, LOW = .2;        // LOW: points per question without knowing the chapter (4 options, 1 to 3 right)
  const half = (t, now, d) => Math.pow(.5, Math.max(0, now - t) / DAY / d);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  /* qs: every question of the module. o: { q: the answers by question id (S.q), ex: the exams taken (S.ex), log: S.log,
     learned(ch): read or ticked as learned, mem(r): 0 to 1, what is left of a right answer, now }
     Returns { ok, mark, lo, hi (out of 20), conf 0 to 2, parts, chs, answers, papers, started } or { ok: false, answers, papers }. */
  function predict(mid, qs, o) {
    const cfg = F.CFG[mid], now = o.now || Date.now(), mem = o.mem || (() => 1), learned = o.learned || (() => false);
    if (!cfg) return { ok: false, answers: 0, papers: 0 };
    const N = cfg.reduce((t, p) => t + p.n, 0), first = {};
    for (const x of o.log || []) if (first[x[1]] == null) first[x[1]] = x[0];
    // 1. every chapter: the first answers, and what is known of the prof questions
    const C = {}; let answers = 0;
    cfg.forEach(p => { for (const c in p.ch) C[c] = { ch: c, part: p, n: 0, w: 0, s: 0, prof: 0, seen: 0, r: [] }; });
    for (const q of qs) {
      const c = C[q.ch]; if (!c || !c.part.subs.includes(q.sub)) continue;
      const prof = F.isProf(q) && F.usable(q), r = o.q[q.id]; if (prof) c.prof++;
      if (!r || !r.a) continue;
      // points of the first answer: fp when half a point, else f (1 right, 0 not); before f existed, the last answer
      const last = r.p != null ? r.p : r.l ? 1 : 0, f = r.fp != null ? r.fp : r.a === 1 ? last : r.f != null ? r.f : last;
      const w = Math.max(.3, half(r.a === 1 ? r.t || now : first[q.id] || r.t || now, now, 14));
      c.n++; answers++; c.w += w; c.s += w * f;
      if (prof) { c.seen++; c.r.push([last, last === 1 ? clamp(mem(r), 0, 1) : 0]); }
    }
    const all = Object.values(C), sum = (l, f) => l.reduce((t, x) => t + f(x), 0);
    const mMod = (sum(all, c => c.s) + 5) / (sum(all, c => c.w) + 10);
    // 2. the papers: a part paper tells about its part only; the first try of a fixed paper only
    const papers = [], took = new Set();
    for (const e of (o.ex || []).slice().sort((a, b) => a.t - b.t)) {
      if (e.mod !== mid || !e.fx || !e.n) continue;
      const k = String(e.fx), kv = k + '|' + (e.fv || ''); if (/^\d+$/.test(k)) { if (took.has(kv)) continue; took.add(kv); }
      const p = e.p != null ? e.p : e.ok, one = k.startsWith('p-') ? k.slice(2) : null;
      papers.push({ t: e.t, one, pt: F.today(mid, Array.isArray(e.pt) ? e.pt : one ? [[one, e.n, p]] : cfg.map(x => [x.id, e.n * x.n / N, p * x.n / N])) });
    }
    // 3. the parts
    let mean = 0, vr = 0, wEx = 0, known = 0, startW = 0, startP = 0;
    const parts = cfg.map(p => {
      const l = all.filter(c => c.part === p), tot = sum(l, c => p.ch[c.ch]), w = sum(l, c => c.w), m = (sum(l, c => c.s) + 6 * mMod) / (w + 6), rep = REP[p.id] || 0;
      let pq = 0, cov = 0;
      for (const c of l) {
        c.share = p.ch[c.ch] / tot; c.done = learned(c.ch); c.started = c.done || c.n > 0;
        const prior = c.done ? m : LOW + (m - LOW) * (.2 + .8 * Math.min(1, c.n / 6));
        const u = (c.s + 5 * prior) / (c.w + 5);
        const know = c.seen ? sum(c.r, ([x, k]) => x === 1 ? u + (1 - u) * k : (u + x) / 2) / c.seen : u, cv = c.prof ? rep * c.seen / c.prof : 0;
        c.p = cv * know + (1 - cv) * u; c.q = c.share * p.n;   // c.q: questions expected in the paper
        pq += c.share * c.p; cov += c.share * cv;
        if (c.started) { known += c.share * p.n / N; startW += c.q; startP += c.q * c.p; }
      }
      let W = Math.min(w, .8 * p.n), s = W * pq, we = 0;
      for (const e of papers) for (const [id, n, pts, nNew, pNew] of e.pt) {
        if (id !== p.id || !n) continue;
        let v = pts / n;
        // a training has more questions already done than the real paper: the new ones and the others are weighed as in the real one
        if (nNew != null) { const a = (pNew + 4 * v) / (nNew + 4), b = (pts - pNew + 4 * v) / (n - nNew + 4); v = cov * b + (1 - cov) * a; }
        const x = n * half(e.t, now, 5); we += x; s += x * v; W += x;
      }
      const v = W ? s / W : pq, share = p.n / N;
      mean += share * v; wEx += Math.min(we, 3 * p.n); vr += share * share * (v * (1 - v) + .02) / (W + 3);
      return { id: p.id, t: p.t, n: p.n, p: v, sub: p.subs[0], has: W > 0 };
    });
    const res = { answers, papers: papers.length, started: all.filter(c => c.started).length, chapters: all.length, parts };
    // too little to say anything: under 25 answers and no training
    if (answers < 25 && !papers.length) return Object.assign(res, { ok: false });
    // 80 % range: the luck of 50 questions, what is not known of the level, and .05 for what no model sees (a harder paper ...)
    const sd = Math.sqrt(.8 * mean * (1 - mean) / N + vr + .0025), r = x => Math.round(clamp(x, 0, 1) * 40) / 2;
    return Object.assign(res, {
      ok: true, raw: mean, mark: r(mean), lo: r(mean - 1.28 * sd), hi: r(mean + 1.28 * sd),
      conf: wEx >= 60 && known >= .8 ? 2 : (wEx >= 25 || answers >= 120) && known >= .55 ? 1 : 0,
      startedMark: startW ? r(startP / startW) : null, known,
      // what a chapter would add to the mark, brought to 85 %
      chs: all.map(c => ({ ch: c.ch, part: c.part.id, sub: c.part.subs, q: c.q, p: c.p, n: c.n, started: c.started, gain: Math.max(0, .85 - c.p) * c.q / N * 20 })).sort((a, b) => b.gain - a.gain),
    });
  }
  // CC 20 %, final 80 % (SAM, 16 Dec 2026)
  const CC = .2, total = (cc, fin) => CC * cc + (1 - CC) * fin, need = (cc, goal) => Math.max(0, Math.ceil(((goal - CC * cc) / (1 - CC)) * 10 - 1e-9) / 10);
  const api = { predict, REP, CC, total, need };
  if (typeof window !== 'undefined') window.EFM2_PREDICT = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
