/* EFM2 · "The mark I need" (#/need, #/need/<module>), asked by SAM on 2 Jan 2027 in place of the predicted marks: with the marks of
   the midterms, what is needed at the final, how many right answers that makes, and how far a strong part makes up for a weak one.

   The rules (SAM, 16 Dec 2026 and 2 Jan 2027):
   - a submodule mark = 20 % midterm + 80 % final, where the final counts the questions of the submodule only;
   - the module is passed when the average of its submodules is 10 or more;
   - under 7 in one submodule (midterm included) = straight to the resit, whatever the average. 7 itself is enough.
   SUB: the submodules, with their midterms and their parts in the final (finals.js). Anatomy 3 has two midterms that count half each, and one
   mark for everything; Biochemistry one mark; History and Art one mark (SAM: "I think"). Vital Functions (30 questions) and First Aid (20) weigh
   the same, so a right answer counts more in First Aid.
   S.cc = { module: { v: the average of the midterms out of 20, p: [mark of each midterm, or null], t } }: typed by the person, never written in
   the site. v without p: one average typed before 2 Jan 2027. S.pref.goal: the module mark wanted. */
window.EFM2NEED = (() => {
  let X = null;
  const CC = .2, MAX = 20, FLOOR = 7, PASS = 10, GOALS = [10, 12, 14, 16, 18], EPS = 1e-9, $ = s => document.querySelector(s);
  const SUB = {
    anat3: [{ t: 'Anatomy 3', mt: ['Neuroanatomy', 'Maxillofacial'], parts: ['neuro', 'ent', 'mxf', 'eye'] }],
    vf: [{ t: 'Vital Functions', mt: ['Vital Functions'], parts: ['vf'] }, { t: 'First Aid', mt: ['First Aid'], parts: ['fa'] }],
    phy2: [{ t: 'Renal, Bioenergetics', mt: ['Renal, Bioenergetics'], parts: ['ren', 'bio'] }, { t: 'Neuro, Muscle', mt: ['Neuro, Muscle'], parts: ['neu', 'mus'] }],
    sem1: [{ t: 'Cardio, Respiratory', mt: ['Cardio, Respiratory'], parts: ['res', 'car'] }, { t: 'Endocrine, Digestive', mt: ['Endocrine, Digestive'], parts: ['end', 'dig'] }],
    bioc: [{ t: 'Biochemistry', mt: ['Midterm'], parts: ['bc'] }],
    hist: [{ t: 'History and Art', mt: ['Midterm'], parts: ['his', 'art'] }]
  };
  const F = () => window.EFM2_FINALS, N = () => F().N, cfg = mid => F().CFG[mid] || [], MT = mid => SUB[mid].flatMap(g => g.mt), has = mid => !!SUB[mid] && !!F().CFG[mid];

  /* ---------- the sums ---------- */
  // the submodules with their midterm mark m: p = the midterm marks of the module, in the order of SUB
  const groups = (mid, p) => { let i = 0; return SUB[mid].map(g => { const l = p.slice(i, i += g.mt.length), P = g.parts.map(k => cfg(mid).find(x => x.id === k)); return { t: g.t, m: l.reduce((a, b) => a + b, 0) / l.length, P, n: P.reduce((t, x) => t + x.n, 0) }; }); };
  const subMark = (g, q) => CC * g.m + (1 - CC) * MAX * q / g.n;
  const total = (G, qs) => G.reduce((t, g, i) => t + subMark(g, qs[i]), 0) / G.length;
  const floor = g => Math.max(0, Math.ceil((FLOOR - CC * g.m) / (1 - CC) / MAX * g.n - EPS));   // the right answers to have 7 in the submodule
  const under = (G, qs) => G.filter((g, i) => subMark(g, qs[i]) < FLOOR - EPS);                 // the submodules that send to the resit
  const sum = l => l.reduce((a, b) => a + b, 0);
  /* The fewest right answers in each submodule for the module mark wanted, at the closest level from one submodule to the other, never under 7.
     lo, hi: the right answers possible in each one (what the person has set). Null when it cannot be done */
  function solve(G, goal, lo = G.map(() => 0), hi = G.map(g => g.n)) {
    const min = G.map((g, i) => Math.max(lo[i], floor(g))), ok = qs => qs.every((q, i) => q >= min[i] && q <= hi[i]) && total(G, qs) >= goal - EPS;
    if (min.some((m, i) => m > hi[i])) return null;
    let best = null;
    const see = qs => {
      if (!ok(qs) || qs.some((q, i) => ok(qs.map((v, k) => k === i ? v - 1 : v)))) return;     // one less somewhere is still enough: not the fewest
      const c = Math.max(...qs.map((q, i) => q / G[i].n)) - Math.min(...qs.map((q, i) => q / G[i].n)); if (!best || c < best.c - EPS || Math.abs(c - best.c) <= EPS && sum(qs) < sum(best.qs)) best = { qs, c };
    };
    for (let a = min[0]; a <= hi[0]; a++) if (G.length < 2) see([a]); else for (let b = min[1]; b <= hi[1]; b++) see([a, b]);
    return best && best.qs;
  }
  // right answers shared between parts, each by its number of questions. fix = the parts set by the person: { part: right answers }
  function share(parts, want, fix = {}) {
    const out = {}, free = parts.filter(p => fix[p.id] == null); for (const p of parts) if (fix[p.id] != null) out[p.id] = fix[p.id];
    const room = sum(free.map(p => p.n)), give = Math.max(0, Math.min(room, want - sum(Object.values(out)))); let rest = give;
    const l = free.map(p => { const e = room ? give * p.n / room : 0, b = Math.floor(e + EPS); out[p.id] = b; rest -= b; return [e - b, p.id]; }).sort((a, b) => b[0] - a[0]);
    for (const [, id] of l) if (rest > 0) { out[id]++; rest--; }
    return out;
  }
  // the whole plan: { qs: right answers of each submodule, q: of each part, ok }. Not ok: every free part is full and it is still not enough
  function plan(G, goal, fix = {}) {
    const lo = G.map(g => sum(g.P.map(p => fix[p.id] || 0))), hi = G.map(g => sum(g.P.map(p => fix[p.id] == null ? p.n : fix[p.id])));
    const s = solve(G, goal, lo, hi), qs = s || hi; return { qs, q: Object.assign({}, ...G.map((g, i) => share(g.P, qs[i], fix))), ok: !!s };
  }

  /* ---------- the marks of the midterms ---------- */
  // { p: what is typed, m: the marks to count with } when it is complete, { p, lo, hi } when some are missing, { p } when there is nothing
  function cc(mid) {
    const e = (X.S().cc || {})[mid], k = MT(mid).length, ok = v => v != null && v >= 0 && v <= MAX, none = Array(k).fill(null);
    if (!e) return { p: none };
    const p = Array.isArray(e.p) && e.p.length === k ? e.p.map(v => ok(v) ? +v : null) : k === 1 && ok(e.v) ? [+e.v] : null;
    if (!p) return ok(e.v) ? { p: none, m: none.map(() => +e.v), old: true } : { p: none };
    const n = p.filter(v => v != null).length;
    return n === k ? { p, m: p } : n ? { p, lo: p.map(v => v == null ? 0 : v), hi: p.map(v => v == null ? MAX : v) } : { p };
  }
  function put(mid, i, v) {
    const S = X.S(), p = cc(mid).p.slice(); p[i] = v;
    const v0 = p.every(x => x != null) ? p.reduce((a, b) => a + b, 0) / p.length : null;
    (S.cc = S.cc || {})[mid] = { v: v0, p, t: Date.now() }; X.save();
  }
  const goal = () => { const g = (X.S().pref || {}).goal; return GOALS.includes(g) ? g : 10; };
  const setGoal = g => { X.S().pref.goal = g; X.save(); };

  /* ---------- words ---------- */
  const r2 = v => String(Math.floor(v * 100 + 1e-6) / 100), up = v => String(Math.max(0, Math.ceil(v * 10 - EPS) / 10)), many = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const live = () => X.MODS.filter(mm => X.DATA[mm.id] && has(mm.id)), aim = g => g === PASS ? 'to pass' : `for ${g} / 20`;
  const avg = G => sum(G.map(g => g.m)) / G.length, need = (G, goal) => up((goal - CC * avg(G)) / (1 - CC));   // the mark of the final, the same in each submodule
  const and = l => l.join(' and '), best = G => total(G, G.map(g => g.n));

  /* ---------- a mark to type ---------- */
  const field = (mid, i, c) => { const id = `nd-${mid}-${i}`, t = MT(mid)[i]; return `<label class="nd-f"><span>${X.esc(t)}</span><input type="text" inputmode="decimal" maxlength="5" id="${id}" data-nd="${mid}" data-i="${i}" value="${c.p[i] == null ? '' : r2(c.p[i])}" placeholder="–" autocomplete="off" aria-label="${X.esc(X.modMeta(mid).title)}, ${X.esc(t === 'Midterm' ? 'midterm' : t + ', midterm')}, mark out of 20" aria-describedby="nde-${mid}"><small>/ 20</small></label>`; };
  const fields = mid => { const c = cc(mid); return `<div class="nd-fs">${MT(mid).map((t, i) => field(mid, i, c)).join('')}</div><p class="f-er" id="nde-${mid}" role="status"></p>`; };
  function wrong(t) {
    if (t === '') return ''; const v = +t;
    return v > MAX ? `${t} is above 20. Write your mark out of 20, for example 13.5.` : v < 0 ? 'A mark cannot be below 0. Write a number from 0 to 20.' : v >= 0 ? '' : `“${t}” is not a number. Write only the mark, for example 13.5.`;
  }
  function bindFields(done) {
    document.querySelectorAll('[data-nd]').forEach(b => b.oninput = () => {
      const mid = b.dataset.nd, t = b.value.trim().replace(',', '.'), e = wrong(t);
      b.setAttribute('aria-invalid', e ? 'true' : 'false'); document.getElementById('nde-' + mid).textContent = e;
      if (e) return;
      put(mid, +b.dataset.i, t === '' ? null : +t); done(mid);
    });
  }
  const goals = () => `<div class="nd-goal" role="group" aria-labelledby="ndg"><b id="ndg">Module mark I want</b><div class="seg">${GOALS.map(g => `<button type="button" data-goal="${g}"${g === goal() ? ' class="on"' : ''} aria-pressed="${g === goal()}">${g}</button>`).join('')}</div></div>`;
  const bindGoals = done => document.querySelectorAll('[data-goal]').forEach(b => b.onclick = () => {
    setGoal(+b.dataset.goal); document.querySelectorAll('[data-goal]').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); done();
  });

  /* ---------- the six modules, in one table ---------- */
  function cells(mid) {
    const c = cc(mid), g = goal(), n = N(), say = t => `<td role="cell" class="nd-r nd-none" colspan="4">${t}</td>`, cell = (h, t, k = '') => `<td role="cell" class="nd-r${k}"><i>${h}</i>${t}</td>`;
    if (!c.m && !c.lo) return say('Type your midterm mark');
    if (!c.m) { const a = solve(groups(mid, c.hi), g), b = solve(groups(mid, c.lo), g); return say(a ? `<b>${sum(a)} to ${b ? sum(b) : n} right</b>, the other midterm decides` : 'Out of reach: try a lower mark'); }
    const G = groups(mid, c.m), s = solve(G, g); if (!s) return say(`Out of reach: ${n} / ${n} gives ${r2(best(G))}`);
    const q = sum(s);
    return cell('Right answers', `<b>${q}</b><small> / ${n}</small>`, ' nd-big') + cell('Final', `<b>${need(G, g)}</b><small> / 20</small>`) + cell('You can miss', `<b>${n - q}</b>`)
      + (G.length > 1 ? cell('Never below', G.map(x => `<span><b>${floor(x)}</b><small> / ${x.n} ${X.esc(x.t)}</small></span>`).join(''), ' nd-fl') : '<td role="cell" class="nd-r nd-fl nd-nof"><small>one mark only</small></td>');
  }
  const row = mm => `<tr role="row" data-row="${mm.id}"><th role="rowheader" scope="row"><span><a href="#/need/${mm.id}">${X.esc(mm.title)}</a><small>${X.fmtDate(mm.date)}</small></span><a class="btn" href="#/need/${mm.id}" aria-label="${X.esc(mm.title)}, details">Details</a></th><td role="cell" class="nd-in">${fields(mm.id)}</td>${cells(mm.id)}</tr>`;
  const refresh = mid => { const r = document.querySelector(`[data-row="${mid}"]`); r.querySelectorAll('.nd-r').forEach(x => x.remove()); r.insertAdjacentHTML('beforeend', cells(mid)); };
  const how = `<details class="fxhow"><summary>How it is counted</summary>
      <p><b>A submodule mark</b> is 20 % midterm and 80 % final. At the final, only the questions of the submodule count in it.</p>
      <p><b>The module is passed</b> when the average of its submodules is 10 or more.</p>
      <p><b>Under 7 in one submodule</b>, midterm included, is the resit, even with an average above 10. 7 is enough.</p>
      <table><thead><tr><th>Module</th><th>Submodules</th></tr></thead><tbody><tr><td>Semiology 1</td><td>2, 25 questions each</td></tr><tr><td>Physiology 2</td><td>2, 25 questions each</td></tr><tr><td>Vital Functions & First Aid</td><td>2, 30 and 20 questions</td></tr><tr><td>Anatomy 3, Biochemistry, History and Art</td><td>one mark only</td></tr></tbody></table>
      <p><b>Vital Functions and First Aid</b> weigh the same with 30 and 20 questions: one right answer counts more in First Aid.</p>
      <p><b>Right answers are points.</b> Two questions with half a point count as one right answer.</p>
      <p>These rules were given by a student of the class. If the faculty says something else, the faculty is right.</p></details>`;
  function index() {
    X.setNav('tools'); X.crumbs([['The mark I need', '#/need']]);
    $('#app').innerHTML = `<header class="phead"><h1>The mark I need</h1><p>Type your midterm marks: see the right answers you need.</p></header>
      <div class="nd">${goals()}
      <table class="nd-t" role="table"><thead role="rowgroup"><tr role="row">${['Module', 'My midterm', 'Right answers', 'Final', 'You can miss', 'Never below'].map(t => `<th role="columnheader" scope="col">${t}</th>`).join('')}</tr></thead>
      <tbody role="rowgroup">${live().map(row).join('')}</tbody></table>
      <p class="nd-p0"><b>Never below:</b> under 7 / 20 in one submodule is the resit, even with a good average.</p>${how}</div>`;
    bindFields(refresh); bindGoals(() => live().forEach(mm => refresh(mm.id)));
  }

  /* ---------- one module ---------- */
  const U = {};   // what is tried on the page, kept while the site is open: { module: { fix: { part: right answers }, qs: right answers of each submodule } }
  const st = mid => U[mid] = U[mid] || { fix: {}, qs: null };
  // the last whole final exam training, part by part, in right answers out of the real number of questions
  function last(mid) {
    const e = X.S().ex.filter(e => e.mod === mid && e.fx && !String(e.fx).startsWith('p-') && Array.isArray(e.pt)).sort((a, b) => b.t - a.t)[0]; if (!e) return null;
    const pt = F().today(mid, e.pt), o = {}; for (const p of cfg(mid)) { const x = pt.find(y => y[0] === p.id); if (!x || !x[1]) return null; o[p.id] = Math.floor(x[2] / x[1] * p.n + EPS); }
    return o;
  }
  const bar = (q, n, f) => `<span class="nd-m" role="img" aria-label="${q} right out of ${n}${f ? `, never below ${f}` : ''}"><i style="width:${100 * q / n}%"></i>${f ? `<u style="left:${100 * f / n}%"></u>` : ''}</span>`;
  function hero(mid, c) {
    const g = goal(), n = N(), box = (b, t) => `<p class="nd-e"><b>${b}</b><span>${t}</span></p>`;
    if (!c.m) {
      if (!c.lo) return box('Type your midterm mark above.', 'The number of right answers you need shows here.');
      const a = solve(groups(mid, c.hi), g), b = solve(groups(mid, c.lo), g);
      return box(a ? `Between ${sum(a)} and ${b ? sum(b) : n} right answers ${aim(g)}` : `${g} / 20 is out of reach`, 'Type the other midterm mark to have the exact number.');
    }
    const G = groups(mid, c.m), s = solve(G, g), a = sum(c.m) / c.m.length, from = c.old ? `The average you typed before is ${r2(a)}. Type the two marks to be exact.` : c.m.length > 1 ? `Your midterm average is ${r2(a)}.` : '';
    if (!s) return box(`${g} / 20 is out of reach`, `With all ${n} right, the module mark is ${r2(best(G))}. ${from}`);
    const q = sum(s);
    return `<div class="nd-h"><p class="nd-q"><b>${q}</b><span>right answers<br>out of ${n}</span></p><div class="nd-s"><p><b>${need(G, g)} / 20 at the final ${aim(g)}</b></p><p>You can miss ${many(n - q, 'question')}. ${from}</p></div></div>
      ${G.length > 1 ? `<ul class="nd-g">${G.map((x, i) => `<li><p><b>${X.esc(x.t)}</b><span><b>${s[i]}</b> / ${x.n}</span></p>${bar(s[i], x.n, floor(x))}<small>${floor(x) ? `Under ${floor(x)} right answers: the resit` : 'Already above 7 with the midterm'}</small></li>`).join('')}</ul>` : bar(q, n)}`;
  }
  const ladder = (mid, c) => `<table class="nd-t nd-l"><thead><tr><th scope="col">Module mark</th><th scope="col">Final</th><th scope="col">Right</th><th scope="col">Can miss</th></tr></thead><tbody>${GOALS.map(g => {
    const G = groups(mid, c.m), s = solve(G, g), n = N(); return `<tr${g === goal() ? ' class="on"' : ''}><th scope="row">${g} / 20</th>${s ? `<td>${need(G, g)} / 20</td><td><b>${sum(s)}</b> / ${n}</td><td>${n - sum(s)}</td>` : '<td colspan="3">out of reach</td>'}</tr>`; }).join('')}</tbody></table>`;
  // what a result gives: the marks of the submodules, the module, passed or not
  function verdict(G, qs) {
    const t = total(G, qs), u = under(G, qs);
    return { t, ok: !u.length && t >= PASS - EPS, say: u.length && G.length > 1 ? `<b>Resit:</b> ${X.esc(and(u.map(g => g.t)))} ${u.length > 1 ? 'are' : 'is'} under 7.${t >= PASS - EPS ? ` The average of ${r2(t)} does not save it.` : ''}` : t >= PASS - EPS ? `<b>Passed</b> with ${r2(t)} / 20.` : `<b>Not passed:</b> ${r2(t)} / 20, under 10.` };
  }
  const slide = (id, attr, label, q, n, note, f) => `<li><label for="${id}">${X.esc(label)}</label><input type="range" id="${id}" ${attr} min="0" max="${n}" step="1" value="${q}" style="--v:${100 * q / n}%" aria-valuetext="${q} right out of ${n}"><output for="${id}"><b>${q}</b> / ${n}<small>${note}</small></output></li>`;
  const move = (i, q, n, note) => { i.value = q; i.style.setProperty('--v', 100 * q / n + '%'); i.setAttribute('aria-valuetext', `${q} right out of ${n}`); i.nextElementSibling.innerHTML = `<b>${q}</b> / ${n}<small>${note}</small>`; };
  const partNote = (mid, p) => st(mid).fix[p.id] != null ? 'set by you' : '';
  const gHead = (g, q) => { const m = subMark(g, q); return `<b>${X.esc(g.t)}</b><span class="${m < FLOOR - EPS ? 'no' : ''}">${q} / ${g.n}, mark ${r2(m)}${m < FLOOR - EPS ? ', resit' : ''}</span>`; };
  function planSay(mid, G, s) {
    const g = goal(), fix = st(mid).fix, set = Object.keys(fix).length, v = verdict(G, s.qs);
    if (!s.ok) { const u = under(G, s.qs); return u.length && G.length > 1 ? `<b>${X.esc(and(u.map(x => x.t)))} stays under 7: the resit.</b> The other submodule cannot make up for it.` : `<b>Not enough.</b> With everything else right, the module mark stops at ${r2(v.t)}.`; }
    const w = total(G, s.qs); return `<b>${sum(s.qs)} right answers: ${r2(w)} / 20 in the module.</b> ${!set ? 'Every part at the same level.' : w >= g + .5 ? `More than the ${g} you want.` : 'The other parts make up for it.'}`;
  }
  function planHtml(mid, G) {
    if (cfg(mid).length < 2 || !solve(G, goal())) return ''; const s = plan(G, goal(), st(mid).fix);
    return `<section class="nd-c"><h2>Part by part</h2><p class="nd-p">Move a part: the others follow to keep the mark you want.</p>
      ${G.map((g, i) => `<div class="nd-gr">${G.length > 1 ? `<p class="nd-gh" data-g="${i}">${gHead(g, s.qs[i])}</p>` : ''}<ul class="nd-pl">${g.P.map(p => slide('ndp-' + p.id, `data-part="${p.id}"`, p.t, s.q[p.id], p.n, partNote(mid, p))).join('')}</ul></div>`).join('')}
      <p class="nd-say" id="ndps" role="status">${planSay(mid, G, s)}</p>
      <p class="nd-b"><button class="btn" type="button" data-even>Same level everywhere</button>${last(mid) ? '<button class="btn" type="button" data-last>Use my last final exam</button>' : ''}</p></section>`;
  }
  const subNote = (G, i, q) => `${r2(subMark(G[i], q))} / 20`;
  function body(mid) {
    const c = cc(mid), el = $('#ndb'); if (!el) return;
    if (!c.m) { el.innerHTML = `<section class="nd-c nd-top">${hero(mid, c)}</section>`; return; }
    const u = st(mid), G = groups(mid, c.m), qs = u.qs || solve(G, goal()) || G.map(g => g.n);
    el.innerHTML = `<section class="nd-c nd-top">${hero(mid, c)}</section>${planHtml(mid, G)}
      <section class="nd-c"><h2>What my result gives</h2><p class="nd-p">Move to the right answers you had, or think you will have.</p>
        <ul class="nd-pl">${G.map((g, i) => slide('ndt-' + i, `data-try="${i}"`, G.length > 1 ? g.t : 'Right answers', qs[i], g.n, subNote(G, i, qs[i]))).join('')}</ul><p class="nd-say" id="ndts" role="status">${verdict(G, qs).say}</p></section>
      <section class="nd-c"><h2>For each module mark</h2>${ladder(mid, c)}</section>`;
    el.querySelectorAll('[data-try]').forEach(i => i.oninput = () => { const k = +i.dataset.try; u.qs = (u.qs || qs).slice(); u.qs[k] = +i.value; move(i, u.qs[k], G[k].n, subNote(G, k, u.qs[k])); $('#ndts').innerHTML = verdict(G, u.qs).say; });
    const draw = () => { const s = plan(G, goal(), u.fix); cfg(mid).forEach(p => move($('#ndp-' + p.id), s.q[p.id], p.n, partNote(mid, p))); el.querySelectorAll('[data-g]').forEach(h => { const k = +h.dataset.g; h.innerHTML = gHead(G[k], s.qs[k]); }); $('#ndps').innerHTML = planSay(mid, G, s); };
    el.querySelectorAll('[data-part]').forEach(i => i.oninput = () => { u.fix[i.dataset.part] = +i.value; draw(); });
    const on = (s, f) => { const b = el.querySelector(s); if (b) b.onclick = () => { u.fix = f(); draw(); }; };
    on('[data-even]', () => ({})); on('[data-last]', () => last(mid));
  }
  function one(mid) {
    const mm = X.modMeta(mid), dl = X.daysLeft(mm.date);
    X.setNav('tools'); X.crumbs([['The mark I need', '#/need'], [mm.title, '#/need/' + mid]]);
    $('#app').innerHTML = `<header class="phead" style="--mc:${X.tc(mm.color)}"><p class="when">${X.fmtDate(mm.date)}${dl > 0 ? `, ${many(dl, 'day')} left` : ''}</p><h1>${X.esc(mm.title)}, the mark I need</h1><p>${SUB[mid].length > 1 ? 'Average of 10, and 7 at least in each submodule.' : 'One mark for the whole module, 10 to pass.'} <a href="#/need">All the modules</a></p></header>
      <div class="nd"><section class="nd-c nd-set"><div><h2>My midterm</h2>${fields(mid)}</div>${goals()}</section>
      <div id="ndb"></div><p class="nd-b"><a class="btn go" href="#/final/${mid}">Final exam training</a><a class="btn" href="#/guide/${mid}">Exam guide</a></p>${how}</div>`;
    bindFields(() => { st(mid).qs = null; body(mid); }); bindGoals(() => { st(mid).qs = null; body(mid); }); body(mid);
  }
  const view = mid => mid && has(mid) && X.DATA[mid] ? one(mid) : index();

  /* ---------- on the other pages ---------- */
  // the right answers to pass, when the midterm is known
  const pass = mid => { if (!has(mid)) return null; const c = cc(mid), s = c.m && solve(groups(mid, c.m), PASS); return s ? sum(s) : null; };
  // beside the "% done" of a module
  const link = mid => { if (!has(mid)) return ''; const q = pass(mid); return `<a class="ndlk" href="#/need/${mid}">${q == null ? 'The mark I need' : `To pass <b>${q} / ${N()}</b>`}</a>`; };
  // the page of the final exams, and the result of a whole paper: pt = [[part, points], ...]
  function line(mid, pt) {
    if (!has(mid)) return ''; const q = pass(mid), a = (t, b) => `<a class="ndln" href="#/need/${mid}"><span>${t}</span><b>${b}</b></a>`;
    if (q == null) return a('How many right answers do I need?', 'Open'); if (!pt) return a('Right answers to pass the module', `${q} / ${N()}`);
    const G = groups(mid, cc(mid).m), v = verdict(G, G.map(g => sum(g.P.map(p => (pt.find(x => x[0] === p.id) || [0, 0])[1])))), u = under(G, G.map(g => sum(g.P.map(p => (pt.find(x => x[0] === p.id) || [0, 0])[1]))));
    return a(v.ok ? 'With this paper, the module is passed' : u.length && G.length > 1 ? 'With this paper, the resit: under 7 in a submodule' : 'With this paper, the module is not passed', r2(v.t) + ' / 20');
  }
  // the card of the Progress page
  function card() {
    const l = live().filter(mm => X.daysLeft(mm.date) >= 0); if (!l.length) return '';
    const some = l.some(mm => pass(mm.id) != null);
    return `<section class="ndhome" id="ndhome"><div class="ndh-t"><h2>The mark I need</h2><a href="#/need">Open</a></div>${some ? `<ul>${l.map(mm => { const q = pass(mm.id); return `<li><a href="#/need/${mm.id}"><span>${X.esc(mm.short)}</span>${q == null ? '<em>midterm mark to type</em>' : `<span class="nd-m" aria-hidden="true"><i style="width:${100 * q / N()}%"></i></span><b>${q}<small> / ${N()}</small></b>`}</a></li>`; }).join('')}</ul><p class="small">Right answers at the final to pass each module with 10.</p>`
      : '<p class="small">Type your midterm marks to see how many right answers you need at each final.</p>'}</section>`;
  }
  return { init(x) { X = x; try { localStorage.removeItem('efm2-mark'); } catch (e) { } }, view, link, line, card, _t: { SUB, groups, subMark, total, floor, under, solve, share, plan } };
})();
