/* EFM2 · the home page (SAM, 22 Dec 2026): no list of questions to do each day. What to do now, the six exams on one line,
   and the module picked opens in place, down to its chapters. Each module's icon fills up with colour as the person advances.
   app.js gives its helpers with init() and draws the page with view(). */
window.EFM2HOME = (() => {
  let X = null;
  const ic = k => window.EFM2IC(k), U = { mod: null, sub: {}, ch: {}, day: null };   // what is open, kept while the site is open
  const $ = s => document.querySelector(s);

  /* ---------- how far: a chapter = half its course (summary read, or 1st pass ticked in the calendar), half its prof questions ----------
     A chapter with only one of the two counts on that one. The chapters that are not on the exam are left out. */
  function advance(mid) {
    const M = X.DATA[mid], st = (X.S().cal && X.S().cal.st) || {}, learned = X.learned(mid), skip = X.NOPLAN[mid] || [], out = { subs: {}, ch: {}, n: 0, done: 0, p: 0 };
    for (const c of M.chapters) {
      if (skip.includes(c.id) || X.notFin(mid, c.id) || X.offPart(mid).includes(c.id) || st[`L|${mid}|${c.id}`] === 2 || st[`L|${mid}|${X.chBase(c.id)}`] === 2) continue;
      const z = X.chState(mid, c.sub, c.id), parts = [], seen = learned(c.id);
      if (z.sums.length || seen) parts.push(seen ? 1 : z.read / z.sums.length);
      if (z.st.n) parts.push(z.st.ans / z.st.n);
      if (!parts.length) continue;
      const p = parts.reduce((a, b) => a + b, 0) / parts.length, r = { c, z, seen, p, weak: z.st.ans >= 3 && z.st.pts / z.st.ans < .5 };
      out.ch[c.id] = r;
      const s = out.subs[c.sub] = out.subs[c.sub] || { n: 0, done: 0, p: 0, l: [] };
      s.n++; s.p += p; s.l.push(r); out.n++; out.p += p; if (p > .99) { s.done++; out.done++; }
    }
    for (const s of Object.values(out.subs)) s.p = s.n ? s.p / s.n : 0;
    out.p = out.n ? out.p / out.n : 0;
    return out;
  }
  // 99 % is not finished, and one answer is not nothing
  const pc = p => p <= 0 ? 0 : p > .99 ? 100 : Math.min(99, Math.max(1, Math.round(100 * p)));

  // the icon of a module as a vessel: its colour rises with the progress
  const vessel = (k, p) => `<span class="ves" style="--p:${pc(p)}%"><span class="ves-e">${ic(k)}</span><span class="ves-f">${ic(k)}</span></span>`;

  const greet = () => { const h = +X.casa({ hour: '2-digit', hour12: false }, Date.now()); return h < 5 ? 'Hello' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };
  const when = dl => dl > 1 ? dl + ' days' : dl === 1 ? 'tomorrow' : dl === 0 ? 'today' : 'done';
  const gap = mm => X.daysLeft(mm.date);

  function view() {
    const u = X.user(), first = u && u.name ? u.name.split(' ')[0] : '', live = X.MODS.filter(mm => X.DATA[mm.id]), nx = live.find(mm => Date.now() < Date.parse(mm.date));
    if (!U.mod || !X.DATA[U.mod]) U.mod = (nx || live[0]).id;
    U.A = {}; live.forEach(mm => { U.A[mm.id] = advance(mm.id); });
    const g = nx ? gap(nx) : -1;
    $('#app').innerHTML = `<div class="hm">
      <header class="hm-h plate" style="--mc:${(nx || live[0]).color}"><div><h1>${greet()}${first ? ', ' + X.esc(first) : ''}</h1>
        <p>${nx ? (g > 1 ? `${g} days before ${X.esc(nx.title)}` : `${X.esc(nx.title)} is ${g === 1 ? 'tomorrow' : 'today'}, at 11:00`) : 'Every exam is over'}</p></div>
        <div class="hm-q" role="search"><label for="hmq">${ic('search')}<span class="vh">Find a chapter or a page</span></label><input id="hmq" type="search" placeholder="Find a chapter" autocomplete="off" spellcheck="false" aria-controls="hmr"><div class="hm-r" id="hmr" hidden></div></div>
        ${nx ? `<a class="hm-x" href="#/s3/${nx.id}"><b>${pc(U.A[nx.id].p)}%</b> of ${X.esc(nx.title)} done</a>${window.EFM2TRACE.html(nx.id, U.A[nx.id].p)}` : ''}</header>
      <div class="hm-now">${X.mock()}${X.resume()}${X.calNext()}${X.weak()}</div>
      ${X.dock()}
      ${X.news()}
      <div class="hm-path" role="tablist" aria-label="Modules, in exam order">${live.map(mm => tab(mm)).join('')}</div>
      <section class="hm-stage" id="hmstage" role="tabpanel" tabindex="-1"></section>
      ${progress(live)}</div>`;
    stage();
    bind(live);
    X.markFresh();
  }
  function tab(mm) {
    const on = U.mod === mm.id, a = U.A[mm.id], g = gap(mm);
    return `<button type="button" role="tab" id="hmt-${mm.id}" data-hm="${mm.id}" aria-selected="${on}" aria-controls="hmstage" tabindex="${on ? 0 : -1}" class="${g < 0 ? 'past' : ''}" style="--mc:${X.tc(mm.color)};--stage:${mm.color}" aria-label="${X.esc(mm.title)}, ${X.fmtDM(mm.date)}, ${pc(a.p)}% done">
      ${vessel(mm.id, a.p)}<b>${X.esc(NAMES[mm.id] || mm.short)}</b><small>${X.fmtDM(mm.date)}</small></button>`;
  }
  const NAMES = { anat3: 'Anatomy', vf: 'Vital', phy2: 'Physio', sem1: 'Semio', bioc: 'Biochem', hist: 'History' };

  /* ---------- the module picked ---------- */
  function stage(dir) {
    const el = $('#hmstage'); if (!el) return;
    const mid = U.mod, mm = X.modMeta(mid), M = X.DATA[mid], a = U.A[mid], g = gap(mm), mk = X.markOf(mid);
    const subs = M.subs.filter(s => a.subs[s.id]);
    if (U.sub[mid] === undefined) { const f = subs.find(s => a.subs[s.id].p < .99) || subs[0]; U.sub[mid] = f ? f.id : ''; }
    el.style.setProperty('--mc', mm.color); el.setAttribute('aria-labelledby', 'hmt-' + mid);
    el.innerHTML = `<div class="st-in${dir ? ' go-' + dir : ''}">
      <div class="st-l">${vessel(mid, a.p)}<div class="st-t"><h2><a href="#/s3/${mid}">${X.esc(mm.title)}</a></h2>
          <p>${X.fmtDate(mm.date)}, ${when(g)}</p>
          <p class="st-p"><b>${pc(a.p)}%</b> done${mk ? `<a href="#/mark/${mid}">Predicted mark <b>${mk} / 20</b></a>` : ''}</p></div>
        <nav class="st-a" aria-label="${X.esc(mm.title)}: train">${X.tools(mid).map(([h, k, t]) => `<a href="${h}">${ic(k)}<span>${X.esc(t)}</span></a>`).join('')}</nav></div>
      <div class="st-s">${subs.map(s => part(mid, s, a.subs[s.id], subs.length === 1)).join('')}</div></div>`;
    // the row of tools scrolls sideways on phones: a slide there does not change the module
    el.querySelector('.st-a').addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
    el.querySelectorAll('[data-hs]').forEach(b => b.onclick = () => { U.sub[mid] = U.sub[mid] === b.dataset.hs ? '' : b.dataset.hs; stage(); focus(`[data-hs="${b.dataset.hs}"]`); });
    el.querySelectorAll('[data-hc]').forEach(b => b.onclick = () => { U.ch[mid + b.dataset.s] = b.dataset.hc; stage(); focus(`[data-hc="${b.dataset.hc}"]`); });
  }
  const focus = s => { const b = $('#hmstage ' + s); if (b) b.focus({ preventScroll: true }); };
  function part(mid, s, a, only) {
    const open = only || U.sub[mid] === s.id;
    return `<div class="hp${open ? ' open' : ''}">${only ? '' : `<button type="button" class="hp-h" data-hs="${s.id}" aria-expanded="${open}">${ic('s-' + s.id)}<b>${X.esc(s.title)}</b>
      <span class="hp-b" aria-hidden="true"><i style="width:${pc(a.p)}%"></i></span><em>${pc(a.p)}%</em></button>`}${open ? chapters(mid, s, a) : ''}</div>`;
  }
  // the doors of a chapter, here and on the page of its part: [address, icon, name, count]
  function doorsOf(mid, sid, c, z) {
    const M = X.DATA[mid], base = X.subLink(mid, sid), id = encodeURIComponent(c.id);
    const nAi = (M.gq || []).filter(q => q.ch === c.id && q.sub === sid).length, nCase = new Set((M.cq || []).filter(q => q.ch === c.id && q.sub === sid).map(q => q.case)).size;
    const doors = [], v = X.clip(mid, sid, c.id);
    if (v) doors.push([v[0], 'play', 'Video', v[1] + ' min', 'vd']);
    if (z.sums.length) doors.push([base + '/summary/' + encodeURIComponent(z.sums[0]), 'book', 'Course', z.all ? 'read' : '']);
    if (nAi || z.st.n || !X.extraOk(mid)) doors.push([X.passLink(mid, sid, [c.id]), 'pass', 'New questions', '', 'ps-lk']);
    if (z.st.n) doors.push([base + '/exam/' + id, 'prof', 'Prof questions', z.st.ans + '/' + z.st.n]);
    if (nAi || !X.extraOk(mid)) doors.push([base + '/practice/' + id, 'ai', 'AI questions', nAi || '']);
    const nQ = z.sums.reduce((t, x) => t + X.quick(mid, sid + '-' + x), 0);
    if (nQ) doors.push([`#/quick/${mid}/${sid}${z.sums.length === 1 ? '-' + encodeURIComponent(z.sums[0]) : ''}`, 'quick', 'Quick fire', z.sums.length === 1 ? nQ : '']);
    if (nCase) doors.push([base + '/cases/' + id, 'cases', 'Clinical cases', nCase]);
    return doors;
  }
  const doorsHtml = l => l.map(([h, i, t, n, k]) => `<a href="${h}"${k ? ` class="${k}"` : ''}>${ic(i)}<span>${t}</span>${n !== '' ? `<small>${n}</small>` : ''}</a>`).join('');
  // the chapters as chips; the one picked shows its doors. At first: the first chapter not finished
  function chapters(mid, s, a) {
    const k = mid + s.id, cur = a.l.find(r => r.c.id === U.ch[k]) || a.l.find(r => r.p < .99) || a.l[0], c = cur.c, z = cur.z;
    const doors = doorsOf(mid, s.id, c, z);
    return `<div class="hp-c"><div class="hcs" role="group" aria-label="${X.esc(s.title)}: chapters">${a.l.map(r => { const w = pc(r.p);
      return `<button type="button" class="hc${w === 100 ? ' ok' : ''}${r.weak ? ' weak' : ''}" data-hc="${X.esc(r.c.id)}" data-s="${s.id}" aria-pressed="${r === cur}" title="${X.esc(r.c.t)}" aria-label="${X.esc(r.c.id + ' ' + r.c.t)}, ${w}% done${r.weak ? ', under half the points' : ''}">${X.esc(r.c.id)}<i style="width:${w}%"></i></button>`; }).join('')}</div>
      <div class="hd"><p><b>${X.esc(c.t)}</b>${X.finB(mid, c.id)}${cur.weak ? '<span class="hd-w">Under half the points: do it again</span>' : ''}</p>
        <div class="hd-d">${doorsHtml(doors)}</div></div></div>`;
  }

  /* ---------- my progress ---------- */
  function progress(live) {
    const A = live.map(mm => U.A[mm.id]), n = A.reduce((t, a) => t + a.n, 0), dn = A.reduce((t, a) => t + a.done, 0), all = n ? A.reduce((t, a) => t + a.p * a.n, 0) / n : 0;
    // questions a day: the counter of the day, or the answer log for the days before the counter existed
    const dq = X.qByDay(), T = X.timeByDay(), log = {}; for (const [t] of X.answerLog()) { const d = X.dayKey(t); log[d] = (log[d] || 0) + 1; }
    const q = d => Math.max(dq[d] || 0, log[d] || 0), sec = d => Object.values(T[d] || {}).reduce((a, v) => a + v, 0);
    const today = X.dayKey(Date.now()), days = []; for (let k = 13, d = today; k >= 0; k--) { days.unshift(d); d = X.prevDay(d); }
    let row = 0, d = q(today) ? today : X.prevDay(today); while (q(d)) { row++; d = X.prevDay(d); }
    const w = days.slice(-7), top = Math.max(10, ...days.map(q)), wq = w.reduce((t, x) => t + q(x), 0), ws = w.reduce((t, x) => t + sec(x), 0);
    const day = x => X.fmtDay(Date.parse(x + 'T12:00:00Z')) + ' ' + X.fmtDM(Date.parse(x + 'T12:00:00Z'));
    const say = x => `<b>${x === today ? 'Today' : day(x)}</b> ${q(x) ? `${q(x)} question${q(x) > 1 ? 's' : ''}` : 'no question'}${sec(x) >= 60 ? ', ' + X.hm(sec(x)) : ''}`;
    U.say = say;
    const pick = days.includes(U.day) ? U.day : today;
    return `<section class="hm-pr"><header><h2>My progress</h2><a href="#/stats">See everything</a></header>
      <div class="pr-g"><div class="pr-all"><p><b>${pc(all)}%</b> of the semester done</p>
          <span class="pr-b" role="img" aria-label="${live.map((mm, i) => `${mm.short} ${pc(A[i].p)}%`).join(', ')}">${live.map((mm, i) => `<span style="--mc:${X.tc(mm.color)};flex:${A[i].n} 1 0"><i style="width:${pc(A[i].p)}%"></i></span>`).join('')}</span>
          <p class="small">${dn} of ${n} chapters finished. A chapter is finished when its course is read and its prof questions are done.</p></div>
        <div class="pr-d"><p id="hmsay" aria-live="polite">${say(pick)}</p><div class="pr-c" role="group" aria-label="Questions a day, the last 14 days">${days.map(x => `<button type="button" data-hd="${x}" aria-pressed="${x === pick}" aria-label="${day(x)}: ${q(x)} questions"><i style="height:${q(x) ? Math.max(6, Math.round(100 * q(x) / top)) : 0}%"></i></button>`).join('')}</div>
          <p class="small pr-x"><span>${day(days[0])}</span><span>today</span></p></div>
        <dl class="pr-k"><div><dt>days in a row</dt><dd>${row}</dd></div><div><dt>questions in 7 days</dt><dd>${wq}</dd></div><div><dt>of work in 7 days</dt><dd>${X.hm(ws)}</dd></div></dl></div></section>`;
  }

  /* ---------- taps, keys, swipes, search ---------- */
  function pick(mid, move) {
    const l = [...document.querySelectorAll('[data-hm]')], ids = l.map(b => b.dataset.hm), from = ids.indexOf(U.mod), to = ids.indexOf(mid); if (to < 0 || to === from) return;
    U.mod = mid;
    l.forEach((b, i) => { b.setAttribute('aria-selected', String(i === to)); b.tabIndex = i === to ? 0 : -1; });
    if (move) l[to].focus({ preventScroll: true });
    stage(to > from ? 'r' : 'l');
  }
  function bind(live) {
    const ids = live.map(mm => mm.id), step = n => ids[Math.min(ids.length - 1, Math.max(0, ids.indexOf(U.mod) + n))];
    document.querySelectorAll('[data-hm]').forEach(b => {
      b.onclick = () => pick(b.dataset.hm);
      b.onkeydown = e => { const t = { ArrowRight: step(1), ArrowLeft: step(-1), Home: ids[0], End: ids[ids.length - 1] }[e.key]; if (t) { e.preventDefault(); pick(t, true); } };
    });
    X.swipe($('#hmstage'), dx => pick(step(dx < 0 ? 1 : -1)));
    document.querySelectorAll('[data-hd]').forEach(b => {
      const f = () => { U.day = b.dataset.hd; $('#hmsay').innerHTML = U.say(U.day); document.querySelectorAll('[data-hd]').forEach(y => y.setAttribute('aria-pressed', String(y === b))); };
      b.onclick = f; b.onmouseenter = f;
    });
    document.querySelectorAll('[data-treatnow]').forEach(b => b.onclick = X.treatNow);
    search();
  }
  const plain = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function search() {
    const q = $('#hmq'), r = $('#hmr'); let idx = null;
    const index = () => {
      const l = X.pages().map(([h, k, t]) => ({ h, i: k, t, s: '', k: plain(t) }));
      for (const mm of X.MODS) { const M = X.DATA[mm.id]; if (!M) continue;
        l.push({ h: '#/s3/' + mm.id, i: mm.id, t: mm.title, s: 'Module', k: plain(mm.title), c: mm.color });
        for (const s of M.subs) { if (M.subs.length > 1) l.push({ h: X.subLink(mm.id, s.id), i: 's-' + s.id, t: s.title, s: mm.short, k: plain(s.title), c: s.color });
          for (const c of M.chapters.filter(c => c.sub === s.id)) { const u = X.chSums(mm.id, s.id, c.id); l.push({ h: X.subLink(mm.id, s.id) + (u.length ? '/summary/' + encodeURIComponent(u[0]) : '/exam/' + encodeURIComponent(c.id)), code: c.id, t: c.t, s: s.title, k: plain(c.id + ' ' + c.t + ' ' + s.title), c: s.color }); } } }
      return l;
    };
    const draw = () => {
      const w = plain(q.value).split(/\s+/).filter(Boolean); if (!w.length) { r.hidden = true; r.innerHTML = ''; return; }
      idx = idx || index();
      // a word at the start of the code or the title counts more than one in the middle
      const hit = idx.filter(x => w.every(y => x.k.includes(y))).map(x => [w.reduce((t, y) => t + (x.k.startsWith(y) ? 0 : x.k.includes(' ' + y) ? 1 : 2), 0), x]).sort((a, b) => a[0] - b[0]).slice(0, 8);
      r.innerHTML = hit.length ? hit.map(([, x]) => `<a href="${x.h}"${x.c ? ` style="--cc:${X.tc(x.c)}"` : ''}>${x.code ? `<span class="code">${X.esc(x.code)}</span>` : `<span class="hi">${ic(x.i)}</span>`}<span>${X.esc(x.t)}</span><small>${X.esc(x.s)}</small></a>`).join('') : '<p>No chapter with these words. Try one word, or a code like N4.</p>';
      r.hidden = false;
    };
    q.oninput = draw; q.onfocus = draw;
    const box = q.closest('.hm-q'); box.onkeydown = e => {
      const l = [...r.querySelectorAll('a')], i = l.indexOf(document.activeElement);
      if (e.key === 'Escape') { r.hidden = true; q.focus(); }
      else if (e.key === 'ArrowDown' && l.length) { e.preventDefault(); l[Math.min(l.length - 1, i + 1)].focus(); }
      else if (e.key === 'ArrowUp' && i >= 0) { e.preventDefault(); i ? l[i - 1].focus() : q.focus(); }
      else if (e.key === 'Enter' && document.activeElement === q && l.length) location.hash = l[0].getAttribute('href');
    };
    box.addEventListener('focusout', () => setTimeout(() => { if (!box.contains(document.activeElement)) r.hidden = true; }, 120));
  }
  // the marks were worked out again after the page was drawn
  function marks() { if ($('#hmstage')) { const a = document.activeElement; if (!a || !a.closest('#hmstage')) stage(); } }
  return { init(x) { X = x; }, view, marks, advance, pc, ic, vessel, doorsOf, doorsHtml };
})();
