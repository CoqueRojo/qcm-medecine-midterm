/* EFM2 · "The professor's traps" (#/traps), asked by SAM on 24 Dec 2026.
   For each professor: how the papers are written (counted), the topics that come back (counted), the tricky wordings with the real
   options that carried them, and a series of questions on them. Only real questions of that professor are used as evidence; the
   questions written by AI are only there to practise.
   Data: traps/index.js (what exists, loaded with the site) and traps/<module>.js (loaded with the first page that needs it),
   both written by build/traps/build.js, which refuses an example that is not in the paper.
     part: { k, s: parts of the site, who, note, st: { n, r: [1, 2, 3, 4 right], rep, not, p }, top: topics, tr: traps }
     topic: { t, s, c: chapter, k: times asked, p: papers, w: what to know, q: questions }
     trap: { t, h: how it works, tip, x: [{ q, o: the option, w: the truth, n: 1 if the question asks for the false one }], ai: questions }
   No progress of its own: it reads the answers of the questions (S.q). note() gives the line "The trap" of a correction. */
window.EFM2TRAP = (() => {
  const IX = window.EFM2_TRAP_I || {}, N = 10;
  let X = null;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const many = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`, uniq = a => [...new Set(a)];
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const D = mid => (window.EFM2_TRAP_D || {})[mid];
  // a part of the site (ren) → the professor's part that holds it (dx)
  const partOf = (mid, f) => (IX[mid] || []).find(p => p[0] === f || p[4].includes(f));
  const has = (mid, f) => f ? !!partOf(mid, f) : !!IX[mid];
  const count = (mid, f) => (IX[mid] || []).filter(p => !f || p === partOf(mid, f)).reduce((t, p) => t + p[2], 0);
  const _p = {};
  function need(mid) {
    if (!IX[mid] || D(mid)) return Promise.resolve();
    return _p[mid] = _p[mid] || window.EFM2LOAD.script(`traps/${mid}.js?v=${encodeURIComponent(window.EFM2_V || '')}`).catch(e => { delete _p[mid]; throw e; });
  }
  const warm = mid => { need(mid).catch(() => { }); };

  /* ---------- the questions of a trap ---------- */
  const real = t => uniq(t.x.map(e => e.q)).filter(id => X.q(id)), ai = t => t.ai.filter(id => X.q(id)), every = t => real(t).concat(t.ai);   // every: also the AI ones that are not loaded yet
  const rec = id => X.S().q[id], state = id => { const r = rec(id); return !r || !r.a ? 0 : !r.l ? 1 : 2; };   // 0 never seen, 1 missed last time, 2 right last time
  const rank = ids => mix(ids).sort((a, b) => (state(a) === 2) - (state(b) === 2));
  // a round: the traps take turns; questions never seen or missed come first, real ones before the AI ones
  function round(traps) {
    const L = traps.map(t => { const r = rank(real(t)), a = rank(ai(t)), o = []; for (let i = 0; i < Math.max(r.length, a.length); i++) o.push(...[r[i], a[i]].filter(Boolean)); return o.sort((x, y) => (state(x) === 2) - (state(y) === 2)); });
    const out = []; for (let k = 0; out.length < N && L.some(l => l.length > k); k++) for (const l of mix(L)) if (l[k] && out.length < N && !out.includes(l[k])) out.push(l[k]);
    return traps.length > 1 ? mix(out) : out;
  }
  const done = ids => { const s = ids.map(state); return { n: ids.length, d: s.filter(x => x).length, ok: s.filter(x => x === 2).length }; };

  /* ---------- the line "The trap" in a correction ---------- */
  function note(q, perm) {
    const L = (D(q.mod) || []).flatMap(p => p.tr); if (!L.length) return '';
    const t = L.filter(t => t.x.some(e => e.q === q.id));
    if (t.length) return t.map(t => `<div class="tp-n"><b>The trap: ${X.esc(t.t)}</b>${t.x.filter(e => e.q === q.id).map(e => `<span>${e.n ? 'The question asks for the false one' : 'Option ' + 'ABCDEFGH'[perm.indexOf(e.o)]}: ${X.esc(e.w)}</span>`).join('')}</div>`).join('');
    const a = L.find(t => t.ai.includes(q.id));
    return a ? `<div class="tp-n"><b>The trap: ${X.esc(a.t)}</b><span>${X.esc(a.tip)}</span></div>` : '';
  }

  /* ---------- pages ---------- */
  function view(mid, f) {
    const mods = Object.keys(IX).filter(m => X.DATA[m]);
    if (!mods.length) return X.home();
    if (!mid) return index(mods);
    if (!mods.includes(mid)) { location.replace('#/traps'); return; }
    if (f && !has(mid, f)) { location.replace('#/traps/' + mid); return; }
    if (D(mid)) return page(mid, f);
    const tok = location.hash;
    $('#app').innerHTML = window.EFM2LOAD.html('Opening the traps');
    window.EFM2LOAD.wait(need(mid)).then(() => { if (location.hash === tok) page(mid, f); }, () => {
      if (location.hash !== tok) return;
      $('#app').innerHTML = '<div class="soonbox"><div><b>The page did not load.</b><p>Check your connection.</p><p><button class="btn go" type="button">Try again</button></p></div></div>';
      $('#app .btn').onclick = () => view(mid, f);
    });
  }
  const subName = (mid, p) => p[4].map(k => { const s = X.DATA[mid].subs.find(x => x.id === k); return s ? s.title : ''; }).join(' and ');
  const color = (mid, p) => { const s = p && X.DATA[mid].subs.find(x => x.id === p[4][0]); return X.tc((s || X.modMeta(mid)).color || X.modMeta(mid).color); };

  function index(mods) {
    X.setNav('home'); X.crumbs([X.C_S3, ["The professor's traps", '#/traps']]);
    $('#app').innerHTML = `<header class="phead"><h1>The professor's traps</h1><p>What each professor asks again and again, and the wrong options they like to use. Everything here comes from their real questions.</p></header>
      ${mods.map(m => `<h2 class="sec">${X.esc(X.modMeta(m).title)}</h2><ul class="tp-i">${IX[m].map(p => `<li style="--cc:${color(m, p)}"><a href="#/traps/${m}/${p[0]}"><span><b>${X.esc(p[1])}</b><small>${X.esc(subName(m, p))}</small></span><span class="n">${many(p[2], 'trap')}<small>from ${p[3]} real questions</small></span></a></li>`).join('')}</ul>`).join('')}`;
  }

  // "Usually two right options": said only when the count is clear
  function habit(st) {
    const i = st.r.indexOf(Math.max(...st.r)), w = ['one right option', 'two right options', 'three right options', 'four right options'][i], pc = Math.round(100 * st.r[i] / st.n);
    return pc === 100 ? `Always ${w}` : pc >= 60 ? `Mostly ${w}` : 'The number of right options changes';
  }
  function writes(st) {
    const L = ['1 right', '2 right', '3 right', 'all 4 right'];
    return `<section class="tp-w"><div class="tp-r"><b>${habit(st)}</b><div class="tp-bar" aria-hidden="true">${st.r.map((n, i) => n ? `<i class="r${i + 1}" style="flex:${n}"></i>` : '').join('')}</div><p>${st.r.map((n, i) => n ? `<span><i class="r${i + 1}"></i>${L[i]}: ${n}</span>` : '').join('')}</p></div>
      <div><b>${st.rep ? `${st.rep} of ${st.n} came back` : st.p > 1 ? 'No question came back word for word' : 'Only one paper known'}</b><p>${st.rep ? 'The same question, or almost, in two papers or more.' : st.p > 1 ? 'The topics come back, the sentences change.' : 'Nobody can say yet what comes back.'}</p></div>
      <div><b>${st.not ? `${st.not} of ${st.n} ask for the false one` : 'Never "find the false one"'}</b><p>${st.not ? 'Look for NOT, WRONG or FALSE before you tick.' : 'In the papers we have, you always tick what is true.'}</p></div></section>`;
  }
  function example(e) {
    const q = X.q(e.q); if (!q) return '';
    return `<li><p class="tp-q">${X.esc(q.q)}</p><p class="tp-o"><span class="x" aria-hidden="true">✗</span><span>${X.esc(q.o[e.o])}</span></p><p class="tp-t">${e.n ? '<em>False, so it was the option to tick.</em> ' : ''}${X.esc(e.w)}</p><p class="tp-s">${X.esc(q.src.filter(s => !/mock/i.test(s)).join(', '))}</p></li>`;
  }
  function card(t, i) {
    const d = done(every(t)), [a, ...b] = t.x;
    return `<section class="tp-c"><h3><span class="tp-k" aria-hidden="true">${i + 1}</span>${X.esc(t.t)}</h3><p class="tp-h">${X.esc(t.h)}</p>
      <ul class="tp-x">${example(a)}</ul>${b.length ? `<details><summary>${many(b.length, 'more example')}</summary><ul class="tp-x">${b.map(example).join('')}</ul></details>` : ''}
      <p class="tp-tip"><b>How to avoid it</b> ${X.esc(t.tip)}</p>
      <div class="tp-b"><button class="btn" type="button" data-t="${i}">Practise this trap</button><span>${d.d ? `${d.ok} right out of ${d.n}` : many(d.n, 'question')}</span></div></section>`;
  }
  function page(mid, f) {
    const mm = X.modMeta(mid), P = IX[mid], p = f ? partOf(mid, f) : P[0], x = D(mid).find(o => o.k === p[0]), col = color(mid, p), one = P.length < 2;
    X.setNav('home'); X.crumbs([X.C_S3, [mm.title, '#/s3/' + mid], ["The professor's traps", '#/traps']]);
    const n = Math.min(N, uniq(x.tr.flatMap(every)).length);
    $('#app').innerHTML = `<header class="phead" style="--mc:${col}"><p class="when">${X.esc(mm.title)}${one ? '' : ' · ' + X.esc(subName(mid, p))}</p><h1>The traps of ${X.esc(x.who)}</h1><p>From ${x.st.n} real questions in ${many(x.st.p, 'paper')}: what comes back, and the wrong options to expect.</p>
        <p class="tp-b"><button class="btn go" type="button" data-all>Practise ${n} questions</button><a class="btn" href="#/traps">All the professors</a></p></header>
      ${one ? '' : `<nav class="cf-subs" aria-label="Professors">${P.map(o => `<a href="#/traps/${mid}/${o[0]}"${o === p ? ' class="on" aria-current="true"' : ''} style="--cc:${color(mid, o)}">${X.esc(subName(mid, o))}</a>`).join('')}</nav>`}
      <div class="tp" style="--cc:${col}">
      <p class="tp-note">${X.esc(x.note)}</p>
      <h2 class="sec">How the questions are written</h2>${writes(x.st)}
      <h2 class="sec">The topics that come back</h2>
      <ul class="tp-l">${x.top.map(t => `<li><span class="code">${X.esc(t.c)}</span><span class="t"><a href="${X.subLink(mid, t.s)}/summary/${encodeURIComponent(t.c)}">${X.esc(t.t)}</a><small>${X.esc(t.w)}</small></span><span class="n"><b>${t.k}×</b><small>${many(t.p, 'paper')}</small></span></li>`).join('')}</ul>
      <p class="tp-b"><button class="btn" type="button" data-top>Practise these topics</button><span>${many(uniq(x.top.flatMap(t => t.q)).length, 'real question')}</span></p>
      <h2 class="sec">The traps</h2><div class="tp-g">${x.tr.map(card).join('')}</div></div>`;
    const go = (b, ids, name) => {
      const run = () => X.startSession(mid, ids(), 'practice', `Traps · ${x.who}${name ? ' · ' + name : ''}`, 0, `#/traps/${mid}/${x.k}`);
      b.disabled = true; X.needMod(mid).then(run, () => { b.disabled = false; X.toast('The AI questions did not load: only the real ones are here.'); run(); });
    };
    $('[data-all]').onclick = e => go(e.currentTarget, () => round(x.tr));
    $('[data-top]').onclick = e => go(e.currentTarget, () => rank(uniq(x.top.flatMap(t => t.q))).slice(0, 20), 'topics');
    $$('[data-t]').forEach(b => b.onclick = () => go(b, () => round([x.tr[+b.dataset.t]]), x.tr[+b.dataset.t].t));
  }

  return { init(x) { X = x; }, view, has, count, need, warm, note, _t: { IX, D, round, every, real } };   // _t: for build/tests/traps.js
})();
