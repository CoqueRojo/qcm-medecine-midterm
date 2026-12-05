/* EFM2 QCM — S3 UM6SS. One page app: modules → chapters → questions, progress saved in the browser. */
const EFM2 = (() => {
  const MODS = [
    { id: 'anat3', title: 'Anatomy 3', short: 'Anatomy 3', date: '2027-01-04T11:00:00+01:00', subs: 'Neuroanatomy · ENT · Maxillofacial', color: '#3557a6' },
    { id: 'vf', title: 'Vital Functions & First Aid', short: 'Vital F. & FA', date: '2027-01-06T11:00:00+01:00', subs: 'Neural · CV · Respiratory · Digestive · Endocrine · Renal · First Aid', color: '#2d6a3e' },
    { id: 'phy2', title: 'Physiology 2', short: 'Physiology 2', date: '2027-01-08T11:00:00+01:00', subs: 'Bioenergetics · Renal · Muscle · Neurophysiology', color: '#6e4a2e' },
    { id: 'sem1', title: 'Semiology 1', short: 'Semiology 1', date: '2027-01-12T11:00:00+01:00', subs: 'Respiratory · Cardiovascular · Endocrine · Digestive', color: '#a3245c' },
    { id: 'bioc', title: 'Clinical Biochemistry', short: 'Biochemistry', date: '2027-01-15T11:00:00+01:00', subs: 'Pre-analytical · Hormones · Organs · Minerals and electrolytes', color: '#7b2d8e' },
    { id: 'hist', title: 'History and Art of Medicine', short: 'History', date: '2027-01-18T11:00:00+01:00', subs: 'No content yet', color: '#5f6b73' },
  ];
  const CAT = { exam: 'Real exams', class: 'Prof class tests & quizzes', bank: "Prof's training bank", other: 'Mock exams & student banks', gen: 'Written from the slides' };
  const KS = { off: ['off', 'Official key'], sl: ['sl', 'No official key · answer checked on the slides'], warn: ['warn', '⚠ Uncertain · check with the prof'], gen: ['gen', 'Practice question · answer from the slides'] };
  const LET = 'ABCDEFGH';
  const DATA = {}, QBY = {};
  const KEY = 'efm2-v1', SKEY = 'efm2-sess';
  let S = { q: {}, ex: [], pref: {} };
  let SESS = null;
  const CFG = window.EFM2_FIREBASE || null;
  let USER = null, SEEN = false;

  /* ---------- storage ---------- */
  function load() {
    try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.q) S = Object.assign({ q: {}, ex: [], pref: {} }, d); } catch (e) { }
    try { SESS = JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch (e) { SESS = null; }
  }
  let _st, _ac;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
    if (syncId()) { clearTimeout(_st); _st = setTimeout(() => pushCloud(true), 1500); }
    if (USER && USER.uid) { clearTimeout(_ac); _ac = setTimeout(pushAccount, 1200); }
  }
  function saveSess() { try { localStorage.setItem(SKEY, JSON.stringify(SESS)); } catch (e) { } }

  /* ---------- helpers ---------- */
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const daysLeft = d => Math.ceil((new Date(d) - Date.now()) / 864e5);
  const fmtDate = d => new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Africa/Casablanca' });
  const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
  function stemHtml(t) { return esc(t).replace(/\b(EXCEPT|FALSE|TRUE|CORRECT|INCORRECT|NOT|WRONG)\b/g, '<span class="x">$1</span>'); }
  function tokens(t, perm) {
    return esc(t).replace(/\{\{([A-H])\}\}/g, (m, L) => { const o = LET.indexOf(L); const d = perm ? perm.indexOf(o) : o; return '<b>' + (d >= 0 ? LET[d] : L) + '</b>'; });
  }
  function sub(m, id) { return m.subs.find(s => s.id === id) || {}; }
  function chapter(m, id) { return m.chapters.find(c => c.id === id) || { id, t: id }; }
  function qStats(list) {
    let ans = 0, ok = 0, bad = 0;
    for (const q of list) { const r = S.q[q.id]; if (r && r.a) { ans++; if (r.l) ok++; else bad++; } }
    return { n: list.length, ans, ok, bad };
  }
  function bar(st, thin) {
    return `<div class="bar${thin ? ' thin' : ''}"><i class="g" style="width:${st.n ? 100 * st.ok / st.n : 0}%"></i><i class="r" style="width:${st.n ? 100 * st.bad / st.n : 0}%"></i></div>`;
  }
  function setNav(k) { document.querySelectorAll('.top nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === k)); }

  /* ---------- data ---------- */
  function add(m) {
    DATA[m.id] = m;
    for (const q of m.q) { q.mod = m.id; QBY[q.id] = q; }
    // practice questions written from the slides live apart from the prof questions
    m.gq = m.q.filter(q => q.cat === 'gen'); m.q = m.q.filter(q => q.cat !== 'gen');
  }
  function prefs(mid) {
    const d = { sub: 'all', cats: ['exam', 'class', 'bank'], ks: ['off', 'sl', 'warn'], which: 'all', order: 'course', chs: null, n: 40, min: 60, hint: true };
    S.pref[mid] = Object.assign(d, S.pref[mid] || {});
    return S.pref[mid];
  }
  function gprefs(mid) {
    const k = mid + ':gen', d = { sub: 'all', cats: ['gen'], ks: ['gen'], which: 'all', order: 'course', chs: null, n: 40, min: 60, hint: true };
    S.pref[k] = Object.assign(d, S.pref[k] || {});
    return S.pref[k];
  }
  function filtered(m, p, ignoreChs) {
    return m.q.filter(q => {
      if (p.sub !== 'all' && q.sub !== p.sub) return false;
      if (!p.cats.includes(q.cat)) return false;
      if (!p.ks.includes(q.ks)) return false;
      if (!ignoreChs && p.chs && !p.chs.includes(q.ch)) return false;
      const r = S.q[q.id];
      if (p.which === 'new' && r && r.a) return false;
      if (p.which === 'bad' && !(r && r.a && !r.l)) return false;
      if (p.which === 'star' && !(r && r.s)) return false;
      return true;
    });
  }

  /* ---------- views: account, home, semester, module, sub-module ---------- */
  const IC = {
    book: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 12c-4-3-10-4-17-3v27c7-1 13 0 17 3 4-3 10-4 17-3V9c-7-1-13 0-17 3z"/><path d="M24 12v27"/><path d="M11 17c3-.4 6 0 9 1.2M11 23c3-.4 6 0 9 1.2M28 18.2c3-1.2 6-1.6 9-1.2M28 24.2c3-1.2 6-1.6 9-1.2"/></svg>',
    quiz: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="8" y="7" width="32" height="34" rx="4"/><path d="M14 17l3 3 6-6M27 17h7M14 30h9M27 30h7"/><rect x="14" y="26" width="7" height="7" rx="1.5"/></svg>',
    exam: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 6h18l8 8v28H12z"/><path d="M30 6v8h8M18 22h14M18 29h14M18 36h8"/></svg>',
    spark: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 6v8M24 34v8M6 24h8M34 24h8M11 11l6 6M31 31l6 6M37 11l-6 6M17 31l-6 6"/><circle cx="24" cy="24" r="5"/></svg>',
    out: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/></svg>',
  };
  const fmtDay = d => new Date(d).toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'Africa/Casablanca' });
  const fmtDM = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Casablanca' });
  function crumbs(list) {
    const el = $('#crumbs'); if (!el) return;
    el.innerHTML = list.map((c, k) => k === list.length - 1 ? `<span aria-current="page">${esc(c[0])}</span>` : `<a href="${c[1]}">${esc(c[0])}</a>`).join('<i aria-hidden="true">/</i>');
  }
  const C_S3 = ['Semester 3', '#/s3'];
  const cMod = mm => [mm.title, '#/s3/' + mm.id];
  function modMeta(id) { return MODS.find(x => x.id === id) || {}; }
  function subsOf(mid) { const m = DATA[mid]; return m ? m.subs : []; }
  function subLink(mid, sid) { return `#/s3/${mid}/${sid}`; }

  /* the exam period drawn as a monitor trace: one heartbeat per exam, placed on its date */
  function ecgStrip(anim) {
    const t0 = new Date('2027-01-02T00:00:00+01:00').getTime(), t1 = new Date('2027-01-20T00:00:00+01:00').getTime();
    const W = 760, Y = 92, X = d => 20 + (W - 40) * (new Date(d).getTime() - t0) / (t1 - t0);
    let path = `M0 ${Y}`, lab = '', ticks = '';
    for (let t = t0; t <= t1; t += 864e5) { const x = 20 + (W - 40) * (t - t0) / (t1 - t0); ticks += `<line x1="${x.toFixed(1)}" y1="${Y + 24}" x2="${x.toFixed(1)}" y2="${Y + 29}"/>`; }
    const nx = MODS.find(m => daysLeft(m.date) >= 0);
    MODS.forEach(m => {
      const x = X(m.date);
      path += ` L${(x - 26).toFixed(1)} ${Y} q5 -9 10 0 L${(x - 5).toFixed(1)} ${Y} l3 6 l5 -64 l5 74 l4 -16 L${(x + 14).toFixed(1)} ${Y} q7 -14 14 0`;
      const on = nx && nx.id === m.id;
      lab += `<g class="beat${on ? ' on' : ''}${daysLeft(m.date) < 0 ? ' past' : ''}"><text x="${x.toFixed(1)}" y="${Y - 76}" text-anchor="middle" class="nm">${esc(m.short)}</text>
        <text x="${x.toFixed(1)}" y="${Y + 46}" text-anchor="middle" class="dt">${fmtDay(m.date)} ${fmtDM(m.date)}</text>${on ? `<circle cx="${(x + 3).toFixed(1)}" cy="${Y - 58}" r="4"/>` : ''}</g>`;
    });
    path += ` L${W} ${Y}`;
    return `<div class="strip"><svg viewBox="0 0 ${W} 150" role="img" aria-label="Exam calendar, January 2027"><g class="grid">${ticks}</g><path class="trace${anim ? ' draw' : ''}" d="${path}" pathLength="1"/>${lab}</svg></div>`;
  }
  function monitor(anim, user) {
    const nx = MODS.find(m => daysLeft(m.date) >= 0);
    const first = user && user.name ? user.name.split(' ')[0] : '';
    return `<section class="monitor">
      <div class="mon-top"><div><p class="mon-k">UM6SS Faculty of Medicine, Semester 3, 2026-27</p>
        <h1>${first ? 'Hello ' + esc(first) + '.' : 'EFM2 revision'}</h1>
        <p class="mon-sub">Your course summaries and the profs' exam questions, for the January 2027 exams.</p></div>
        ${nx ? `<div class="vital"><span class="v-n">${daysLeft(nx.date)}</span><span class="v-l">days to<br>${esc(nx.title)}</span></div>` : ''}</div>
      ${ecgStrip(anim)}
    </section>`;
  }

  function loginView(err) {
    document.body.classList.add('gate');
    crumbs([]);
    const live = !!CFG;
    $('#app').innerHTML = `<div class="login">${monitor(true)}
      <section class="signin">
        <h2>Sign in to start revising</h2>
        <p>Use your Gmail account. Your progress is saved with it, so you find it again on your phone and on your computer.</p>
        <button class="gbtn" id="gsign"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.9 6.2C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.2z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.8l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg>Continue with Google</button>
        ${err ? `<p class="err">${esc(err)}</p>` : ''}
        ${live ? '' : `<p class="note">Preview: Google sign-in is not switched on yet. The button lets you in without an account, and your progress stays on this device.</p>`}
        <ul class="what"><li>${IC.book}<span><b>Course summaries</b> chapter by chapter, with the source lecture of each one</span></li>
          <li>${IC.exam}<span><b>The profs' exam questions</b>: ${Object.values(DATA).reduce((n, m) => n + m.q.length, 0)} questions, 4 options each, like this year's papers</span></li>
          <li>${IC.quiz}<span><b>Practice questions</b> written from each course</span></li></ul>
      </section></div>`;
    $('#gsign').onclick = async () => {
      if (!live) { try { localStorage.setItem('efm2-guest', '1'); } catch (e) { } USER = { guest: true, name: '' }; return enter(); }
      const b = $('#gsign'); b.disabled = true;
      try { await window.EFM2Account.signIn(); } catch (e) { loginView('Sign-in did not work (' + ((e && e.code) || 'network') + '). Try again.'); }
      if (b) b.disabled = false;
    };
  }

  function home() {
    setNav('home'); crumbs([]);
    let h = `<section class="hello"><img class="logo" src="img/um6ss.png" alt="UM6SS, Mohammed VI University of Sciences and Health" width="515" height="156">
      <p class="hello-t"><b>Faculty of Medicine</b><span>Semester 3 · EFM2 · 2026-27</span></p></section>`;
    h += monitor(!SEEN, USER);
    SEEN = true;
    if (SESS && !SESS.done && DATA[SESS.mod]) {
      h += `<a class="resume" href="#/q"><span><b>Continue where you stopped</b><span>${esc(SESS.title)}, question ${SESS.i + 1} of ${SESS.ids.length}</span></span><span class="go">Continue</span></a>`;
    }
    h += board();
    $('#app').innerHTML = h;
  }

  // every chapter of every module as a square: filled by the share of its prof questions done, ticked when its summary is read
  function chState(mid, sid, cid) {
    const m = DATA[mid], qs = m.q.filter(q => q.ch === cid && q.cat !== 'other'), st = qStats(qs);
    const sums = chSums(mid, sid, cid), read = sums.filter(k => ((S.sum || {})[mid + '-' + sid + '-' + k] || {}).u).length;
    return { st, sums, read, all: sums.length && read === sums.length };
  }
  function board() {
    const allQ = Object.values(DATA).flatMap(m => m.q.filter(q => q.cat !== 'other')), tot = qStats(allQ);
    let nCh = 0, nRead = 0;
    let rows = '';
    for (const mm of MODS) {
      const m = DATA[mm.id], dl = daysLeft(mm.date), dt = new Date(mm.date);
      const day = dt.toLocaleDateString('en-GB', { day: 'numeric', timeZone: 'Africa/Casablanca' });
      const date = `<span class="md-d">${day}</span><span class="md-w">${fmtDay(mm.date)} Jan</span><span class="md-l">${dl > 0 ? dl + ' days' : dl === 0 ? 'today' : 'done'}</span>`;
      if (!m) { rows += `<div class="mrow off" style="--mc:${mm.color}"><div class="mdate">${date}</div><div class="mbody"><b class="mt">${esc(mm.title)}</b><span class="ms">No content yet</span></div></div>`; continue; }
      const mq = qStats(m.q.filter(q => q.cat !== 'other'));
      let subs = '';
      for (const s of m.subs) {
        const chs = m.chapters.filter(c => c.sub === s.id);
        const cells = chs.map(c => {
          const x = chState(mm.id, s.id, c.id); nCh++; if (x.all) nRead++;
          const done = x.st.n ? Math.round(100 * x.st.ans / x.st.n) : 0, ok = x.st.ans ? pct(x.st.ok, x.st.ans) : null;
          const href = x.sums.length ? subLink(mm.id, s.id) + '/summary/' + encodeURIComponent(x.sums[0]) : x.st.n ? subLink(mm.id, s.id) + '/exam/' + encodeURIComponent(c.id) : subLink(mm.id, s.id);
          const tip = `${c.id} · ${c.t} — ${x.st.n ? `${x.st.ans} of ${x.st.n} questions done${ok != null ? ', ' + ok + '% right' : ''}` : 'no prof question'}${x.sums.length ? (x.all ? ' · summary read' : ' · summary to read') : ''}`;
          return `<a class="cell${x.all ? ' read' : ''}${ok != null && ok < 50 ? ' weak' : ''}" href="${href}" style="--f:${done}%" title="${esc(tip)}" aria-label="${esc(tip)}"><span>${esc(c.id)}</span></a>`;
        }).join('');
        subs += `<div class="srow"><a class="sn" href="${subLink(mm.id, s.id)}" style="--sc:${s.color}">${esc(s.title)}</a><div class="cells" style="--sc:${s.color}">${cells}</div></div>`;
      }
      rows += `<div class="mrow" style="--mc:${mm.color}"><a class="mdate" href="#/s3/${mm.id}">${date}</a><div class="mbody">
        <div class="mhead"><a class="mt" href="#/s3/${mm.id}">${esc(m.title)}</a><span class="ms">${mq.ans} of ${mq.n} exam questions${mq.ans ? ', ' + pct(mq.ok, mq.ans) + '% right' : ''}</span></div>${subs}</div></div>`;
    }
    return `<section class="board"><div class="board-h"><div><h2>Every chapter, at a glance</h2>
        <p>${tot.ans} of ${tot.n} exam questions done${tot.ans ? ', ' + pct(tot.ok, tot.ans) + '% right' : ''} · ${nRead} of ${nCh} summaries read</p></div>
        <p class="key"><span><i class="cell k0"></i>not started</span><span><i class="cell k1"></i>questions done (fills up)</span><span><i class="cell read k2"></i>summary read</span><span><i class="cell weak k3"></i>under 50% right</span></p></div>
      ${rows}<p class="small bfoot">Tap a square: it opens the chapter's summary, or its exam questions when there is no summary yet.</p></section>`;
  }

  function semView() {
    setNav('home'); crumbs([C_S3]);
    let h = `<header class="phead"><h1>Semester 3</h1><p>Modules in exam order. Every exam is at 11:00.</p></header><ol class="mods">`;
    for (const mm of MODS) {
      const m = DATA[mm.id], dl = daysLeft(mm.date);
      const inner = `<span class="d"><b>${new Date(mm.date).toLocaleDateString('en-GB', { day: 'numeric', timeZone: 'Africa/Casablanca' })}</b>${fmtDay(mm.date)} Jan</span>
        <span class="b"><b class="t">${esc(mm.title)}</b><span class="s">${m ? m.subs.map(s => esc(s.title)).join(', ') : 'No content yet'}</span>
        ${m ? bar(qStats(m.q), true) : ''}</span><span class="r">${dl >= 0 ? dl + ' days' : 'done'}</span>`;
      h += m ? `<li><a class="mod" href="#/s3/${mm.id}" style="--mc:${mm.color}">${inner}</a></li>` : `<li><div class="mod off" style="--mc:${mm.color}">${inner}</div></li>`;
    }
    $('#app').innerHTML = h + '</ol>';
  }

  function modHub(mid) {
    const m = DATA[mid], mm = modMeta(mid); if (!m) return semView();
    if (m.subs.length === 1) { location.replace(subLink(mid, m.subs[0].id)); return; }
    setNav('home'); crumbs([C_S3, [mm.title, '#/s3/' + mid]]);
    let h = `<header class="phead" style="--mc:${mm.color}"><p class="when">${fmtDate(mm.date)}, 11:00 · ${Math.max(0, daysLeft(mm.date))} days left</p><h1>${esc(m.title)}</h1><p>Pick a part of the module.</p></header><div class="subs">`;
    for (const s of m.subs) {
      const qs = m.q.filter(q => q.sub === s.id && q.cat !== 'other'), st = qStats(qs), nch = m.chapters.filter(c => c.sub === s.id).length;
      h += `<a class="subt" href="${subLink(mid, s.id)}" style="--sc:${s.color}"><b class="t">${esc(s.title)}</b><span class="p">${esc(s.prof)}</span>
        <span class="nums"><span><b>${nch}</b> chapters</span><span><b>${qs.length}</b> exam questions</span></span>${bar(st, true)}
        <span class="small">${st.ans ? `${st.ans} done, ${pct(st.ok, st.ans)}% right` : 'Not started'}</span></a>`;
    }
    $('#app').innerHTML = h + '</div>';
  }

  function subView(mid, sid) {
    const m = DATA[mid], mm = modMeta(mid); if (!m) return semView();
    const s = m.subs.find(x => x.id === sid); if (!s) return modHub(mid);
    setNav('home');
    crumbs(m.subs.length > 1 ? [C_S3, cMod(mm), [s.title, subLink(mid, sid)]] : [C_S3, [s.title, subLink(mid, sid)]]);
    const chs = m.chapters.filter(c => c.sub === sid), qs = m.q.filter(q => q.sub === sid && q.cat !== 'other'), st = qStats(qs);
    const nOther = m.q.filter(q => q.sub === sid && q.cat === 'other').length, gq = m.gq.filter(q => q.sub === sid);
    const base = subLink(mid, sid);
    let h = `<header class="phead sub" style="--mc:${s.color}"><p class="when">${esc(mm.title)} · exam ${fmtDate(mm.date)}</p><h1>${esc(s.title)}</h1><p>${esc(s.prof)}, ${chs.length} chapters</p></header>
      <div class="doors" style="--sc:${s.color}">
        <a class="door" href="${base}/summary">${IC.book}<b>Course summary</b><span>Read the course chapter by chapter, with drawings and the source lecture.</span>${chs.some(c => chReady(mid, sid, c.id)) ? `<em class="soon ok">${chs.filter(c => chReady(mid, sid, c.id)).length} of ${chs.length} ready</em>` : '<em class="soon">Being written</em>'}
          <span class="pills">${chs.map(c => `<i class="${chReady(mid, sid, c.id) ? 'ok' : ''}" title="${esc(c.t)}">${esc(c.id)}</i>`).join('')}</span></a>
        <div class="door q">${IC.quiz}<b>Questions</b><span>Test yourself, then see why each answer is right.</span>
          <a class="opt2" href="${base}/exam"><span><b>Prof exam questions</b><span>${qs.length} questions from past papers and class tests${nOther ? `, plus ${nOther} from mock exams and student banks` : ''}</span></span>${bar(st, true)}</a>
          ${gq.length ? `<a class="opt2" href="${base}/practice"><span><b>Practice questions from the course</b><span>${gq.length} questions written from the slides, apart from the real exam questions</span></span>${bar(qStats(gq), true)}</a>` : `<a class="opt2" href="${base}/practice"><span><b>Practice questions from the course</b><span>Written from the slides, chapter by chapter</span></span><em class="soon">Coming</em></a>`}</div>
      </div>
      <h2 class="sec">Chapters</h2><p class="lead">Tap a chapter to do its exam questions.</p><ul class="chl">`;
    for (const c of chs) {
      let cq = qs.filter(q => q.ch === c.id); const oq = m.q.filter(q => q.ch === c.id && q.cat === 'other');
      const onlyOther = !cq.length && oq.length; if (onlyOther) cq = oq;
      const cs = qStats(cq);
      const row = `<span class="code">${esc(c.id)}</span><span class="t">${esc(c.t)}</span><span class="n">${cq.length ? cq.length + (onlyOther ? ' mock question' : ' exam question') + (cq.length > 1 ? 's' : '') + (cs.ans ? ', ' + pct(cs.ok, cs.ans) + '% right' : '') : 'no exam question yet'}</span>`;
      h += cq.length ? `<li style="--cc:${s.color}"><a href="${base}/exam/${encodeURIComponent(c.id)}">${row}</a></li>` : `<li class="off" style="--cc:${s.color}"><div>${row}</div></li>`;
    }
    $('#app').innerHTML = h + '</ul>';
  }

  /* ---------- course slides: the lecture decks, one image per slide (slides/decks.js) ---------- */
  const DECKS = window.EFM2_DECKS || {};
  // the decks of a site chapter (its own key, or the keys of its parts E1, E2 ...)
  function chDecks(mid, sid, ch) {
    const parts = SUMPARTS[mid + '-' + sid] || {};
    const keys = [mid + '-' + sid + '-' + ch].concat(Object.keys(parts).filter(k => parts[k][0] === ch).map(k => mid + '-' + sid + '-' + k));
    return Object.entries(DECKS).filter(([id, x]) => x.c.some(c => keys.includes(c))).map(([id, x]) => Object.assign({ id }, x))
      .sort((a, b) => a.f.localeCompare(b.f, 'en', { numeric: true }));
  }
  // "slide 23" in a note: where to open the deck
  function slideRef(q) {
    const t = [q.e, q.ref].concat(((q.img || {}).sls || []).map(x => x.cap)).join(' ');
    const m = /\bslides?\s*(\d{1,3})/i.exec(t || ''); return m ? +m[1] : 0;
  }
  const driveView = id => 'https://drive.google.com/file/d/' + id + '/view';
  const driveGet = id => 'https://drive.google.com/uc?export=download&id=' + id;
  // a slide-by-slide viewer: el gets the viewer; st = {k: deck index, i: slide} is kept by the caller
  function slideViewer(el, decks, st, onMove) {
    if (!decks.length) { el.innerHTML = '<p class="small">No slides for this chapter yet.</p>'; return; }
    st.k = Math.min(st.k || 0, decks.length - 1);
    const draw = () => {
      const d = decks[st.k]; st.i = Math.max(1, Math.min(d.n, st.i || 1));
      el.innerHTML = `<div class="sv">
        <div class="sv-top">${decks.length > 1 ? `<select class="sv-pick" aria-label="Lecture">${decks.map((x, k) => `<option value="${k}" ${k === st.k ? 'selected' : ''}>${esc(x.f.replace(/\.(pdf|pptx)$/i, ''))}</option>`).join('')}</select>` : `<b class="sv-f">${esc(d.f.replace(/\.(pdf|pptx)$/i, ''))}</b>`}
          <span class="sp"></span><a class="sv-l" href="${driveView(d.id)}" target="_blank" rel="noopener">Open on Drive</a><a class="sv-l" href="${driveGet(d.id)}" target="_blank" rel="noopener">Download</a></div>
        <div class="sv-stage"><button class="sv-b" data-sv="-1" aria-label="Previous slide" ${st.i > 1 ? '' : 'disabled'}>‹</button>
          <img src="slides/${d.d}/${st.i}.webp" alt="Slide ${st.i} of ${esc(d.f)}"><button class="sv-b" data-sv="1" aria-label="Next slide" ${st.i < d.n ? '' : 'disabled'}>›</button></div>
        <div class="sv-bar"><input type="range" min="1" max="${d.n}" value="${st.i}" aria-label="Go to slide"><span class="sv-n">Slide <b>${st.i}</b> / ${d.n}</span></div></div>`;
      if (st.i < d.n) { const im = new Image(); im.src = `slides/${d.d}/${st.i + 1}.webp`; }
      el.querySelectorAll('[data-sv]').forEach(b => b.onclick = () => go(st.i + +b.dataset.sv));
      const r = el.querySelector('input[type=range]');
      r.oninput = () => { el.querySelector('.sv-n b').textContent = r.value; };
      r.onchange = () => go(+r.value);
      const pk = el.querySelector('.sv-pick'); if (pk) pk.onchange = () => { st.k = +pk.value; st.i = 1; draw(); onMove && onMove(); };
      const stage = el.querySelector('.sv-stage'); let x0 = null;
      stage.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
      stage.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(st.i + (dx < 0 ? 1 : -1)); x0 = null; });
    };
    const go = i => { st.i = i; draw(); onMove && onMove(); };
    el.tabIndex = 0;
    el.onkeydown = e => { if (e.key === 'ArrowRight') { go(st.i + 1); e.preventDefault(); } else if (e.key === 'ArrowLeft') { go(st.i - 1); e.preventDefault(); } };
    draw();
  }
  // the course next to the questions: a panel that stays open from one question to the next
  let PANEL = null;
  function coursePanel(q, open) {
    const m = DATA[q.mod], decks = chDecks(q.mod, q.sub, q.ch);
    let a = document.getElementById('course');
    if (!open || !decks.length) { if (a) a.remove(); document.body.classList.remove('with-course'); return; }
    if (!a) { a = document.createElement('aside'); a.id = 'course'; a.className = 'course'; document.body.appendChild(a); }
    document.body.classList.add('with-course');
    const key = q.mod + '-' + q.sub + '-' + q.ch;
    if (!PANEL || PANEL.key !== key) {
      const ref = slideRef(q);
      PANEL = { key, st: { k: 0, i: ref || 1 } };
      a.innerHTML = `<div class="course-h"><b>Course · ${esc(chapter(m, q.ch).id)} ${esc(chapter(m, q.ch).t)}</b><span class="sp"></span><button class="btn ghost" data-close="1" aria-label="Close the course">✕</button></div><div class="course-b"></div>`;
      a.querySelector('[data-close]').onclick = () => { SESS.course = false; saveSess(); coursePanel(q, false); const b = $('[data-course]'); if (b) b.classList.remove('on'); };
      slideViewer(a.querySelector('.course-b'), decks, PANEL.st);
    }
  }
  function gotoSlide(n) { if (!PANEL) return; PANEL.st.i = n; const b = document.querySelector('#course .course-b'); if (b) { const q = QBY[SESS.ids[SESS.i]]; slideViewer(b, chDecks(q.mod, q.sub, q.ch), PANEL.st); } }

  /* ---------- course summaries ---------- */
  const SUMS = window.EFM2_SUMS || {};             // chapters that have an interactive summary (sum/ready.js)
  const SUMDATA = {};
  const SUMPARTS = window.EFM2_SUMPARTS || {};     // a site chapter split in parts: code -> [chapter, title]
  function hasSum(mid, sid, code) { return (SUMS[mid + '-' + sid] || []).includes(code); }
  function sumCh(mid, sid, code) { const p = (SUMPARTS[mid + '-' + sid] || {})[code]; return p ? p[0] : code; }
  // the summaries of one site chapter: the chapter itself, or its parts in their natural order
  function chSums(mid, sid, cid) { return (SUMS[mid + '-' + sid] || []).filter(k => sumCh(mid, sid, k) === cid).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })); }
  function chReady(mid, sid, cid) { return chSums(mid, sid, cid).length > 0; }
  // every summary unit of a sub-module, in reading order; chapters without a summary yet are kept as a placeholder
  function sumUnits(mid, sid, chs) { const out = []; chs.forEach(c => { const l = chSums(mid, sid, c.id); if (!l.length) out.push({ id: c.id, t: c.t, ok: false }); l.forEach(k => out.push({ id: k, t: k === c.id ? c.t : SUMPARTS[mid + '-' + sid][k][1], ok: true })); }); return out; }
  function sumAdd(d) { SUMDATA[d.mod + '-' + d.sub + '-' + d.code] = d; }
  function loadSum(mid, sid, code) {
    const k = mid + '-' + sid + '-' + code;
    if (SUMDATA[k]) return Promise.resolve(SUMDATA[k]);
    return loadScript('sum/' + k + '.js').then(() => SUMDATA[k]);
  }
  function sumIndex(mid, sid) {
    const m = DATA[mid], mm = modMeta(mid); if (!m) return semView();
    const s = m.subs.find(x => x.id === sid) || m.subs[0];
    setNav('home');
    const pre = m.subs.length > 1 ? [C_S3, cMod(mm), [s.title, subLink(mid, s.id)]] : [C_S3, [s.title, subLink(mid, s.id)]];
    crumbs(pre.concat([['Summary', subLink(mid, s.id) + '/summary']]));
    const chs = m.chapters.filter(c => c.sub === s.id), done = chs.filter(c => chReady(mid, s.id, c.id)).length;
    let h = `<header class="phead sub" style="--mc:${s.color}"><p class="when">${esc(mm.title)} · exam ${fmtDate(mm.date)}</p><h1>Course summary</h1><p>${esc(s.title)}, ${esc(s.prof)}. ${done ? `${done} of ${chs.length} chapters ready.` : 'Being written.'}</p></header><ul class="chl sumlist">`;
    const mark = k => { const st = (S.sum || {})[mid + '-' + s.id + '-' + k] || {}; return st.r ? 'recalled ✓' : st.u ? 'understood ✓' : 'read it'; };
    for (const c of chs) {
      const l = chSums(mid, s.id, c.id), parts = l.length && !(l.length === 1 && l[0] === c.id);
      const ok = l.length > 0, href = k => `${subLink(mid, s.id)}/summary/${encodeURIComponent(k)}`;
      const row = `<span class="code">${esc(c.id)}</span><span class="t">${esc(c.t)}</span><span class="n">${!ok ? 'soon' : parts ? l.length + ' parts' : mark(c.id)}</span>`;
      h += ok ? `<li style="--cc:${s.color}"${parts ? ' class="haspt"' : ''}><a href="${href(l[0])}">${row}</a></li>` : `<li class="off" style="--cc:${s.color}"><div>${row}</div></li>`;
      if (parts) l.forEach(k => { h += `<li class="pt" style="--cc:${s.color}"><a href="${href(k)}"><span class="code">${esc(k)}</span><span class="t">${esc(SUMPARTS[mid + '-' + s.id][k][1])}</span><span class="n">${mark(k)}</span></a></li>`; });
    }
    $('#app').innerHTML = h + '</ul>';
  }
  function sumView(mid, sid, code) {
    const m = DATA[mid], mm = modMeta(mid); if (!m) return semView();
    const s = m.subs.find(x => x.id === sid); if (!s || !hasSum(mid, sid, code)) return sumIndex(mid, sid);
    setNav('home');
    const base = subLink(mid, sid);
    const pre = m.subs.length > 1 ? [C_S3, cMod(mm), [s.title, base]] : [C_S3, [s.title, base]];
    crumbs(pre.concat([['Summary', base + '/summary'], [code, '#']]));
    $('#app').innerHTML = '<div class="splash"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M2 18h7l2-3 3 9 3-17 3 11h10"/></svg></div>';
    loadSum(mid, sid, code).then(d => d ? renderSum(m, s, d, base) : sumIndex(mid, sid)).catch(() => { $('#app').innerHTML = '<div class="soonbox"><div><b>This chapter did not load.</b><p>Check your connection, then reload the page.</p></div></div>'; });
  }
  function renderSum(m, s, d, base) {
    const key = d.mod + '-' + d.sub + '-' + d.code;
    const cid = d.ch || d.code;                     // the site chapter (a part like E3 belongs to chapter E)
    const cq = m.q.filter(q => q.ch === cid && q.cat !== 'other'), cs = qStats(cq);
    const units = sumUnits(d.mod, d.sub, m.chapters.filter(c => c.sub === s.id)), i = units.findIndex(c => c.id === d.code), nx = units[i + 1];
    S.sum = S.sum || {}; const st = S.sum[key] || {};
    const tag = t => Array.isArray(t) ? `<span class="tg ${esc(t[0])}">${t[1]}</span>` : t;
    const cards = d.cards || [], radar = d.radar || [], slides = d.slides || [];
    // past papers that asked this chapter, counted from the question bank
    const papers = {};
    cq.forEach(q => (q.src || []).forEach(x => String(x).split(',').forEach(p => { p = p.split('·')[0].trim(); if (p) papers[p] = (papers[p] || 0) + 1; })));
    const plist = Object.entries(papers).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const rmax = Math.max(1, ...radar.map(r => r.n || 0));
    const rsorted = radar.map((r, k) => Object.assign({ k }, r)).sort((a, b) => (b.n || 0) - (a.n || 0) || a.k - b.k);
    const own = Object.entries(DECKS).filter(([id, x]) => x.c.includes(key)).map(([id, x]) => Object.assign({ id }, x));
    const sdecks = own.length ? own : chDecks(d.mod, d.sub, cid);
    const parts = [['u', 'Understand'], ['v', 'Slides'], ['x', 'Exam radar'], ['s', 'Summary'], ['c', 'Flashcards'], ['t', 'Test']].filter(x => x[0] !== 'v' || sdecks.length);
    let h = `<article class="sum" style="--ac:${s.color}">
      <header class="shead"><span class="badge">${esc(d.code)}</span><div><h1>${d.title}</h1>
        <p class="src">Source: <a href="${esc(d.src.url)}" target="_blank" rel="noopener">${esc(d.src.file)}</a>${d.src.slides ? `, ${d.src.slides} slides` : ''}</p>
        ${d.sub_t ? `<p class="subt">${d.sub_t}</p>` : ''}
        <p class="tags">${(d.tags || []).map(tag).join('')}</p></div></header>
      <nav class="snav" aria-label="Parts of the chapter">${parts.map(([id, t], k) => `<a href="#${id}" data-j="${id}"><i>${k + 1}</i> ${t}</a>`).join('')}</nav>
      <section id="u" class="part"><h2 class="ph">Understand it</h2>
        <div class="where">${d.where}</div>
        <div class="figs">${d.figs.map((f, k) => `<figure class="fcard" data-f="${k}">${f}</figure>`).join('')}</div>
        ${slides.length ? `<h3 class="lb">From the course slides</h3><div class="slides">${slides.map(x => `<figure><img src="${esc(x.img)}" alt="" loading="lazy"><figcaption>${x.cap}</figcaption></figure>`).join('')}</div>` : ''}
        ${(d.chain || []).length ? `<div class="chain"><p class="ct">${d.chain_t}</p><ol>${d.chain.map((c, k) => `<li style="--k:${k}">${c}</li>`).join('')}</ol></div>` : ''}
        ${d.story.length ? '<h3 class="lb">The story, one idea at a time</h3>' : ''}
        <div class="story">${d.story.map(([t, x], k) => `<div class="stp"><span class="sn">${k + 1}</span><h4>${t}</h4><p>${x}</p></div>`).join('')}</div>
        ${d.picture || d.cya.length ? `<div class="duo${d.picture && d.cya.length ? '' : ' one'}">${d.picture ? `<div class="pic"><h3 class="lb">Picture it</h3><p>${d.picture}</p></div>` : ''}
          ${d.cya.length ? `<div class="cya"><h3 class="lb">Can you answer?</h3><ol>${d.cya.map(q => `<li>${q}</li>`).join('')}</ol><p class="small">The answers are in the summary below.</p></div>` : ''}</div>` : ''}
        ${(d.prof_said || []).length ? `<div class="prof"><h3 class="lb">On the slides, the prof stressed</h3><ul>${d.prof_said.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}
        <button class="pass ${st.u ? 'on' : ''}" data-pass="u">${st.u ? '✓ Understood' : 'I understood this chapter'}</button>
      </section>
      ${sdecks.length ? `<section id="v" class="part"><h2 class="ph">Course slides</h2><p class="lead">The prof's lecture, slide by slide. Use the arrows, swipe, or the slider. You can also open it on Drive or download it.</p><div id="sview"></div></section>` : ''}
      <section id="x" class="part"><h2 class="ph">Exam radar</h2>
        <p class="lead">What the profs' papers asked on this chapter, most asked first. The bar is the number of past questions on that point.</p>
        ${rsorted.length ? `<ol class="radar">${rsorted.map(r => `<li class="${r.n ? '' : 'nn'}"><span class="rb" style="--w:${r.n ? Math.max(8, Math.round(100 * r.n / rmax)) : 0}%"><b>${r.n ? r.n + '×' : esc(r.tag || 'new')}</b></span><div><p>${r.t}</p>${r.s ? `<span class="rs">${esc(r.s)}</span>` : ''}</div></li>`).join('')}</ol>` : '<p class="small">No hot list for this chapter.</p>'}
        <div class="papers"><b>${cq.length ? `${cq.length} prof exam question${cq.length > 1 ? 's' : ''} on ${d.ch ? 'chapter ' : ''}${esc(cid)}` : 'No prof question on this chapter in the papers we have yet'}</b>
          ${plist.length ? `<p>${plist.map(([p, n]) => `<span class="pp">${esc(p)} <i>${n}</i></span>`).join('')}</p>` : ''}
          ${cq.length ? `<a class="mini" href="${base}/exam/${encodeURIComponent(cid)}">Practise them</a>` : ''}</div>
      </section>
      <section id="s" class="part"><h2 class="ph">Summary</h2>
        ${d.goal ? `<p class="goal"><b>After this summary you can</b> ${d.goal}</p>` : ''}
        ${d.hot ? `<div class="hot"><h3 class="lb">Exam hot list</h3><ol>${d.hot.map(x => `<li>${x}</li>`).join('')}</ol></div>` : ''}
        <div class="rbar"><label class="sw"><input type="checkbox" id="recall"><span></span>Recall mode</label><span class="small">Hides the answers: say them aloud from the questions on the left, then tap to check.</span></div>
        <div class="secs">${d.secs.map(x => `<section class="sec"><div class="cue"><span class="num">${x.n}</span>${(x.cue || []).map(q => `<p class="q">${q}</p>`).join('')}${(x.tags || []).map(tag).join('')}</div>
          <div class="bd"><h3>${x.title}</h3>${x.key ? `<p class="key">${x.key}</p>` : ''}<div class="body">${x.body}</div><button class="rev">Tap to check your answer</button></div></section>`).join('')}</div>
        ${(d.extra || []).map(x => `<div class="extra">${x}</div>`).join('')}
        ${d.memo || d.trap ? `<div class="boxes${d.trap && d.memo ? '' : ' one'}">${d.memo ? `<div class="memo"><h3 class="lb">Exam memo</h3>${d.memo}</div>` : ''}${d.trap ? `<div class="trap"><h3 class="lb">Trap, clinic, check</h3>${d.trap}</div>` : ''}</div>` : ''}
        <div class="in3"><h3 class="lb">In 3 lines</h3><p>${d.in3}</p></div>
        <button class="pass ${st.r ? 'on' : ''}" data-pass="r">${st.r ? '✓ I can recall it' : 'I can recall it without looking'}</button>
      </section>
      <section id="c" class="part"><h2 class="ph">Flashcards</h2>
        ${cards.length ? `<p class="lead">${cards.length} cards cut from this summary. Find the missing word, tap the card, then say if you knew it. The cards you miss come back sooner.</p><div class="deck" id="deck"></div>` : '<p class="small">No cards for this chapter yet.</p>'}
      </section>
      <section id="t" class="part test"><h2 class="ph">Test yourself</h2>
        <a class="tbig" href="${base}/exam/${encodeURIComponent(cid)}"><b>${cq.length} prof exam question${cq.length > 1 ? "s" : ""} on ${d.ch ? 'chapter ' : ''}${esc(cid)}</b><span>${cs.ans ? `${cs.ans} done, ${pct(cs.ok, cs.ans)}% right` : 'Not started'}</span>${bar(cs, true)}</a>
        ${nx ? `<a class="tnext" href="${nx.ok ? base + '/summary/' + encodeURIComponent(nx.id) : base + '/summary'}">Next: <b>${esc(nx.id)} ${esc(nx.t)}</b>${nx.ok ? '' : ' (summary soon)'}</a>` : ''}
      </section></article>`;
    $('#app').innerHTML = h;
    const app = $('#app');
    // jump links without touching the router
    app.querySelectorAll('[data-j]').forEach(a => a.onclick = e => { e.preventDefault(); $('#' + a.dataset.j).scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    // the steps light up one after the other when they come into view
    const ch = app.querySelector('.chain');
    if (ch) { if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { ch.classList.add('go'); io.disconnect(); } }), { threshold: .4 }); io.observe(ch); } else ch.classList.add('go'); }
    // wide drawings take the whole row
    app.querySelectorAll('.fcard').forEach(f => { const v = f.querySelector('svg') && f.querySelector('svg').viewBox.baseVal; if (v && v.width / v.height > 1.7) f.classList.add('wide'); });
    // recall mode
    const rc = $('#recall');
    rc.onchange = () => app.querySelectorAll('.sec').forEach(x => x.classList.toggle('hidden', rc.checked));
    app.querySelectorAll('.sec .rev').forEach(b => b.onclick = () => b.closest('.sec').classList.remove('hidden'));
    app.querySelectorAll('.sec .bd').forEach(x => x.addEventListener('click', e => { const sec = x.closest('.sec'); if (sec.classList.contains('hidden')) { sec.classList.remove('hidden'); e.preventDefault(); } }));
    // scroll spy
    const secs = [...app.querySelectorAll('.part')], links = [...app.querySelectorAll('.snav a')];
    if ('IntersectionObserver' in window) { const sp = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.dataset.j === e.target.id)); }), { rootMargin: '-30% 0px -60% 0px' }); secs.forEach(p => sp.observe(p)); }
    app.querySelectorAll('[data-pass]').forEach(b => b.onclick = () => { const k = b.dataset.pass; const r = S.sum[key] = Object.assign({}, S.sum[key] || {}); r[k] = r[k] ? 0 : 1; r.t = Date.now(); save();
      b.classList.toggle('on', !!r[k]); b.textContent = k === 'u' ? (r[k] ? '✓ Understood' : 'I understood this chapter') : (r[k] ? '✓ I can recall it' : 'I can recall it without looking'); });
    if (cards.length) deck($('#deck'), key, cards);
    // a chapter that covers part of a lecture ("slides 37–60") opens the viewer on its first slide
    if (sdecks.length) { const m0 = /slides (\d+)\s*[–-]/.exec(d.sub_t || ''); slideViewer($('#sview'), sdecks, { k: 0, i: m0 ? +m0[1] : 1 }); }
    app.querySelectorAll('.snav a:not([hidden]) i').forEach((x, k) => x.textContent = k + 1);
    if (!cards.length) { $('#c').hidden = true; app.querySelector('.snav a[data-j="c"]').hidden = true; app.querySelectorAll('.snav a:not([hidden]) i').forEach((x, k) => x.textContent = k + 1); }
  }

  /* flashcards: a small Leitner deck. Box 0 = missed, box 3+ = known. Saved with the chapter marks (S.sum[key].fc). */
  function deck(el, key, cards) {
    const rec = () => (S.sum[key] && S.sum[key].fc) || {};
    let queue = [], cur = -1, flipped = false;
    const box = k => rec()[k] || 0;
    function build() { queue = cards.map((c, k) => k).sort((a, b) => box(a) - box(b) || a - b); }
    function known() { return cards.filter((c, k) => box(k) >= 3).length; }
    function mark(ok) {
      const r = S.sum[key] = Object.assign({}, S.sum[key] || {}); r.fc = Object.assign({}, r.fc || {});
      r.fc[cur] = ok ? Math.min(5, (r.fc[cur] || 0) + 1) : 0; r.t = Date.now(); save();
      queue.shift();
      if (!ok) queue.splice(Math.min(3, queue.length), 0, cur);
      next();
    }
    function next() {
      if (!queue.length) { el.innerHTML = `<div class="fdone"><b>Deck done.</b><p>${known()} of ${cards.length} cards known.</p><button class="mini" data-again>Go again</button><button class="mini" data-reset>Start from zero</button></div>`;
        el.querySelector('[data-again]').onclick = () => { build(); next(); };
        el.querySelector('[data-reset]').onclick = () => { const r = S.sum[key] = Object.assign({}, S.sum[key] || {}); r.fc = {}; r.t = Date.now(); save(); build(); next(); };
        return; }
      cur = queue[0]; flipped = false; const c = cards[cur], b = box(cur);
      el.innerHTML = `<div class="fmeta"><span>${known()} of ${cards.length} known</span><span class="dots">${cards.map((x, k) => `<i class="b${Math.min(3, box(k))}${k === cur ? ' cur' : ''}"></i>`).join('')}</span></div>
        <button class="fcardx" aria-live="polite"><span class="fctx">${c.c}${b ? ` · seen, box ${b}` : ''}</span><span class="ff">${c.f}</span><span class="fb"><b class="fa">${c.a}</b><span class="fx">${c.x}</span></span><span class="fhint">Tap to see the answer</span></button>
        <div class="fbtn"><button class="again" disabled>I missed it</button><button class="got" disabled>I knew it</button></div>`;
      const card = el.querySelector('.fcardx'), [ag, gt] = el.querySelectorAll('.fbtn button');
      card.onclick = () => { flipped = !flipped; card.classList.toggle('flip', flipped); ag.disabled = gt.disabled = !flipped; };
      ag.onclick = () => mark(false); gt.onclick = () => mark(true);
    }
    build(); next();
  }

  function soonView(mid, sid, kind) {
    const m = DATA[mid], mm = modMeta(mid); if (!m) return semView();
    const s = m.subs.find(x => x.id === sid) || m.subs[0];
    setNav('home');
    const pre = m.subs.length > 1 ? [C_S3, cMod(mm), [s.title, subLink(mid, s.id)]] : [C_S3, [s.title, subLink(mid, s.id)]];
    crumbs(pre.concat([[kind === 'summary' ? 'Summary' : 'Practice', '#']]));
    const chs = m.chapters.filter(c => c.sub === s.id);
    $('#app').innerHTML = `<header class="phead sub" style="--mc:${s.color}"><h1>${kind === 'summary' ? 'Course summary' : 'Practice questions'}</h1><p>${esc(s.title)}, ${esc(s.prof)}</p></header>
      <div class="soonbox">${kind === 'summary' ? IC.book : IC.spark}<div><b>${kind === 'summary' ? 'The interactive summaries are the next step.' : 'Practice questions come after the summaries.'}</b>
      <p>${kind === 'summary' ? 'Each chapter will open here, built from the best parts of your printed guides, with the source lecture written on it.' : 'They will be written from the slides of each chapter and kept apart from the real exam questions.'}</p>
      <a class="btn pri" href="${subLink(mid, s.id)}/exam">Do the prof exam questions now</a></div></div>
      <h2 class="sec">What will be here</h2><ul class="chl">${chs.map(c => `<li style="--cc:${s.color}"><span class="code">${esc(c.id)}</span><span class="t">${esc(c.t)}</span><span class="n">soon</span></li>`).join('')}</ul>`;
  }

  function modView(mid, fixedSub, onlyCh, prac) {
    if (!DATA[mid]) return home();
    // practice mode: the same screen over the questions written from the slides
    const m = prac ? Object.assign({}, DATA[mid], { q: DATA[mid].gq }) : DATA[mid];
    setNav('home');
    const mm = MODS.find(x => x.id === mid) || {};
    const p = prac ? gprefs(mid) : prefs(mid);
    const again = () => modView(mid, fixedSub, null, prac);
    const fs = fixedSub && m.subs.find(x => x.id === fixedSub);
    if (fs && p.sub !== fs.id) { p.sub = fs.id; p.chs = null; }
    if (onlyCh && m.chapters.some(c => c.id === onlyCh && c.sub === p.sub)) {
      p.chs = [onlyCh];
      if (!m.q.some(q => q.ch === onlyCh && p.cats.includes(q.cat))) p.cats = [...new Set(p.cats.concat(m.q.filter(q => q.ch === onlyCh).map(q => q.cat)))];
      save(); history.replaceState(null, '', subLink(mid, p.sub) + (prac ? '/practice' : '/exam')); }
    const back = fs ? subLink(mid, fs.id) + (prac ? '/practice' : '/exam') : '#/m/' + mid;
    if (fs) crumbs((m.subs.length > 1 ? [C_S3, cMod(mm), [fs.title, subLink(mid, fs.id)]] : [C_S3, [fs.title, subLink(mid, fs.id)]]).concat([[prac ? 'Practice questions' : 'Exam questions', back]]));
    else crumbs([C_S3, cMod(mm), ['All questions', back]]);
    const all = m.q;
    const pool = filtered(m, p, true);
    const chsAll = m.chapters.filter(c => p.sub === 'all' || c.sub === p.sub);
    const sel = p.chs ? new Set(p.chs) : new Set(chsAll.map(c => c.id));
    const sel2 = pool.filter(q => sel.has(q.ch));
    const st = qStats(fs ? all.filter(q => q.sub === fs.id) : all);
    const cnt = (f) => all.filter(f).length;
    let h = fs ? `<header class="phead sub" style="--mc:${fs.color}"><p class="when">${esc(mm.title)} · exam ${fmtDate(mm.date)}</p><h1>${prac ? 'Practice questions' : 'Prof exam questions'}</h1><p>${prac ? 'Written from the slides of ' + esc(fs.prof) + ', apart from the real exam questions' : esc(fs.title) + ', ' + esc(fs.prof)}</p></header>`
      : `<header class="phead" style="--mc:${mm.color}"><p class="when">${fmtDate(mm.date)}, 11:00 · ${Math.max(0, daysLeft(mm.date))} days left</p><h1>${esc(m.title)}</h1><p>${m.subs.map(s => esc(s.title) + ', ' + esc(s.prof)).join('; ')}</p></header>`;
    h += `
<div class="card">${bar(st)}<div class="stat"><span><b>${st.ans}</b> / ${st.n} done</span><span>Success <b>${st.ans ? pct(st.ok, st.ans) + '%' : '—'}</b></span><span>To redo <b>${st.bad}</b></span><span>Starred <b>${cnt(q => S.q[q.id] && S.q[q.id].s)}</b></span></div></div>`;
    if (SESS && !SESS.done && SESS.mod === mid && (!fs || SESS.back === back)) h += `<div class="card row"><div><b>Session in progress</b><div class="small">${esc(SESS.title)} · ${SESS.i + 1}/${SESS.ids.length}</div></div><span class="sp"></span><a class="btn pri" href="#/q">Continue →</a></div>`;
    if (!fs) h += `<div class="tabs">${[['all', 'All']].concat(m.subs.map(s => [s.id, s.title])).map(([id, t]) => `<button class="${p.sub === id ? 'on' : ''}" data-sub="${id}">${esc(t)}</button>`).join('')}</div>`;
    // filters
    const chip = (grp, val, label, on, n) => `<label class="chip ${on ? 'on' : ''}"><input type="checkbox" data-${grp}="${val}" ${on ? 'checked' : ''}>${label}${n != null ? ` <span class="small">${n}</span>` : ''}</label>`;
    const radio = (val, label) => `<label class="chip ${p.which === val ? 'on' : ''}"><input type="radio" name="which" data-which="${val}" ${p.which === val ? 'checked' : ''}>${label}</label>`;
    const inSub = q => p.sub === 'all' || q.sub === p.sub;
    const fsum = [p.cats.length < 4 ? p.cats.map(c => ({ exam: 'exams', class: 'class tests', bank: 'prof bank', other: 'mocks' })[c]).join(', ') : 'all sources', p.ks.length < 3 ? p.ks.length + ' key types' : '', { all: '', new: 'new only', bad: 'my mistakes', star: 'starred' }[p.which], p.order === 'rand' ? 'shuffled' : ''].filter(Boolean).join(' · ');
    h += `<details class="card filters" ${p.open ? 'open' : ''} id="fbox"><summary style="cursor:pointer;font-weight:600">Filters <span class="small">· ${esc(fsum)}</span></summary>
      <fieldset style="margin-top:10px${prac ? ';display:none' : ''}"><legend>Sources</legend>${Object.entries(CAT).map(([k, v]) => chip('cat', k, v, p.cats.includes(k), cnt(q => q.cat === k && inSub(q)))).join('')}</fieldset>
      <fieldset${prac ? ' style="display:none"' : ''}><legend>Answer key</legend>${Object.entries(KS).map(([k, v]) => chip('ks', k, v[1], p.ks.includes(k), cnt(q => q.ks === k && inSub(q)))).join('')}</fieldset>
      <fieldset><legend>Questions</legend>${radio('all', 'All')}${radio('new', 'New only')}${radio('bad', 'My mistakes')}${radio('star', '★ Starred')}</fieldset>
      <fieldset><legend>Order</legend><label class="chip ${p.order === 'course' ? 'on' : ''}"><input type="radio" name="ord" data-order="course" ${p.order === 'course' ? 'checked' : ''}>Course order</label><label class="chip ${p.order === 'rand' ? 'on' : ''}"><input type="radio" name="ord" data-order="rand" ${p.order === 'rand' ? 'checked' : ''}>Shuffled</label>
      <label class="chip ${p.hint ? 'on' : ''}"><input type="checkbox" data-hint="1" ${p.hint ? 'checked' : ''}>Say how many answers</label></fieldset></details>`;
    // chapters
    h += `<div class="card"><div class="row" style="margin-bottom:6px"><b>Chapters</b><span class="sp"></span><button class="btn ghost" data-all="1">All</button><button class="btn ghost" data-none="1">None</button></div><ul class="chs">`;
    let lastSub = null;
    for (const c of chsAll) {
      const qs = all.filter(q => q.ch === c.id);
      const n = pool.filter(q => q.ch === c.id).length;
      const s = sub(m, c.sub);
      if (p.sub === 'all' && c.sub !== lastSub) { h += `<li class="off" style="cursor:default;grid-template-columns:1fr"><span class="k" style="color:${s.color}">${esc(s.title)} · ${esc(s.prof)}</span></li>`; lastSub = c.sub; }
      const cs = qStats(qs);
      h += `<li class="${qs.length ? '' : 'off'}" data-ch="${c.id}" style="--cc:${s.color}"><span class="code">${esc(c.id)}</span><span class="t"><input type="checkbox" ${sel.has(c.id) ? 'checked' : ''} ${qs.length ? '' : 'disabled'} style="vertical-align:-3px;margin-right:6px">${esc(c.t)}</span>
        <span class="n">${qs.length ? `${n} q · ${cs.ans}/${cs.n} done${cs.ans ? ' · ' + pct(cs.ok, cs.ans) + '%' : ''}` : 'no prof question yet'}</span>${qs.length ? bar(cs, true) : ''}</li>`;
    }
    h += `</ul></div>
      <div class="card"><div class="row"><span><b class="count">${sel2.length}</b> questions selected</span><span class="sp"></span>
        <button class="btn pri big" data-go="practice" ${sel2.length ? '' : 'disabled'}>▶ Practice</button></div>
        <div class="row" style="margin-top:12px"><span class="small">Exam mode: no correction until the end, timer.</span><span class="sp"></span>
        <select id="exn" class="btn">${[10, 20, 40, 60].map(n => `<option ${p.n == n ? 'selected' : ''}>${n}</option>`).join('')}<option value="0" ${p.n == 0 ? 'selected' : ''}>all</option></select>
        <select id="exm" class="btn">${[15, 30, 60].map(n => `<option value="${n}" ${p.min == n ? 'selected' : ''}>${n} min</option>`).join('')}</select>
        <button class="btn" data-go="exam" ${sel2.length ? '' : 'disabled'}>⏱ Exam</button></div></div>
      <div class="card legend"${prac ? ' hidden' : ''}><b>How to read the badges</b>
        <span><span class="ks off">Official key</span> the prof's key (red key, printed key, answer given in class).</span>
        <span><span class="ks sl">Checked on the slides</span> no official key: the answer comes from the course slides.</span>
        <span><span class="ks warn">⚠ Uncertain</span> the key looks wrong or is disputed: read the note, ask the prof.</span>
        <span class="small">Every question has 4 options. When the paper had 5 or more, a wrong option was left out (this is written under the answer). Some questions have several right answers: tick all of them.</span></div>`;
    $('#app').innerHTML = h;
    const app = $('#app');
    $('#fbox').ontoggle = e => { p.open = e.target.open; save(); };
    app.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => { p.sub = b.dataset.sub; p.chs = null; save(); again(); });
    app.querySelectorAll('[data-cat]').forEach(b => b.onchange = () => { const v = b.dataset.cat; p.cats = b.checked ? [...new Set([...p.cats, v])] : p.cats.filter(x => x !== v); save(); again(); });
    app.querySelectorAll('[data-ks]').forEach(b => b.onchange = () => { const v = b.dataset.ks; p.ks = b.checked ? [...new Set([...p.ks, v])] : p.ks.filter(x => x !== v); save(); again(); });
    app.querySelectorAll('[data-which]').forEach(b => b.onchange = () => { p.which = b.dataset.which; save(); again(); });
    app.querySelectorAll('[data-order]').forEach(b => b.onchange = () => { p.order = b.dataset.order; save(); again(); });
    app.querySelectorAll('[data-hint]').forEach(b => b.onchange = () => { p.hint = b.checked; save(); again(); });
    app.querySelectorAll('li[data-ch]').forEach(li => li.onclick = (e) => {
      if (li.classList.contains('off')) return;
      const cur = p.chs ? new Set(p.chs) : new Set(chsAll.map(c => c.id));
      const id = li.dataset.ch; cur.has(id) ? cur.delete(id) : cur.add(id);
      p.chs = [...cur]; save(); again();
    });
    app.querySelector('[data-all]').onclick = () => { p.chs = null; save(); again(); };
    app.querySelector('[data-none]').onclick = () => { p.chs = []; save(); again(); };
    app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => {
      const exam = b.dataset.go === 'exam';
      p.n = +$('#exn').value; p.min = +$('#exm').value; save();
      let ids = sel2.map(q => q.id);
      if (exam) { ids = shuffle(ids); if (p.n) ids = ids.slice(0, p.n); }
      else if (p.order === 'rand') ids = shuffle(ids);
      startSession(mid, ids, exam ? 'exam' : 'practice', (exam ? 'Exam · ' : '') + (prac ? 'Practice · ' : '') + m.title + (p.sub !== 'all' ? ' · ' + sub(m, p.sub).title : ''), exam ? p.min : 0, back);
    });
  }

  function keepOrder(q) {
    // numbers in a row, or "all / none of the above": keep the paper's order
    return q.o.some(o => /\b(all|none|both) of the (above|following)\b|^all of these|^none\b/i.test(o)) || q.o.every(o => o.length < 30 && /\d/.test(o)) || q.o.every(o => /^\W*(\d|[IVX]+\b|one\b|two\b|three\b|four\b|five\b|yes\b|no\b)/i.test(o));
  }
  const cap = t => t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
  function startSession(mid, ids, mode, title, min, back) {
    const perm = {};
    for (const id of ids) { const q = QBY[id], base = q.o.map((_, k) => k); perm[id] = keepOrder(q) ? base : shuffle(base); }
    SESS = { mod: mid, ids, i: 0, mode, title, perm, sel: {}, chk: {}, start: Date.now(), dur: min ? min * 60000 : 0, done: false, hint: prefs(mid).hint, back: back || (SESS && SESS.back) || '#/m/' + mid };
    saveSess(); location.hash = '#/q';
  }

  let _tick;
  function qView() {
    clearInterval(_tick);
    if (!SESS || !SESS.ids.length) { location.hash = '#/'; return; }
    setNav('home');
    if (SESS.mode === 'exam' && SESS.done) return examResult();
    const id = SESS.ids[SESS.i], q = QBY[id];
    if (!q) { SESS.ids = SESS.ids.filter(x => QBY[x]); SESS.i = 0; saveSess(); return qView(); }
    const m = DATA[q.mod], s = sub(m, q.sub), c = chapter(m, q.ch);
    const perm = SESS.perm[id];
    const sel = SESS.sel[id] || [];
    const checked = SESS.mode === 'practice' ? !!SESS.chk[id] : SESS.done;
    const rec = S.q[id] || {};
    const nAns = q.a.length;
    const bk = SESS.back || '#/m/' + q.mod;
    crumbs([C_S3, [SESS.title.replace(/^(Exam|Review|Mistakes) · /, ''), bk], [SESS.mode === 'exam' ? 'Exam' : 'Question ' + (SESS.i + 1), '#/q']]);
    let h = `<div class="qtop"><a class="btn ghost" href="${bk}">← Back</a><span class="sp"></span>
      ${SESS.mode === 'exam' ? `<span class="timer" id="timer"></span>` : ''}<span class="pos">${SESS.i + 1} / ${SESS.ids.length}</span>
      ${chDecks(q.mod, q.sub, q.ch).length ? `<button class="btn ghost cbtn ${SESS.course ? 'on' : ''}" data-course="1" title="Open the lecture slides next to the question">${IC.book}<span>Course</span></button>` : ''}
      <button class="star" title="Star this question" data-star="1">${rec.s ? '★' : '☆'}</button></div>
      <div class="qcard ${checked ? 'done' : ''}" style="--cc:${s.color}">
      <div><span class="tag ch">${esc(c.id)} · ${esc(c.t)}</span>${q.src.map(x => `<span class="tag ${q.cat}">${esc(x)}</span>`).join('')}${q.n > 1 ? `<span class="tag n">asked ${q.n}×</span>` : ''}</div>
      ${q.case ? `<div class="case"><b>Clinical case</b> ${esc(q.case)}</div>` : ''}<div class="stem">${stemHtml(q.q)}</div>
      ${SESS.hint ? `<div class="hint">${nAns === 1 ? 'One right answer' : nAns + ' right answers — tick all of them'}</div>` : '<div class="hint">Tick all the right answers</div>'}
      ${q.fig ? `<div class="fig"><img src="${esc(q.fig)}" alt="figure from the course"></div>` : ''}
      <ul class="opts">`;
    perm.forEach((o, d) => {
      let cls = sel.includes(d) ? 'sel' : '', mk = '';
      if (checked) {
        const good = q.a.includes(o), was = sel.includes(d);
        cls = good && was ? 'ok' : (!good && was ? 'bad' : (good ? 'miss' : ''));
        mk = good ? '<span class="mk" style="color:var(--ok)">✓</span>' : (was ? '<span class="mk" style="color:var(--bad)">✗</span>' : '');
      }
      h += `<li class="opt ${cls}" data-o="${d}"><span class="L">${LET[d]}</span><span>${esc(q.o[o])}</span>${mk}</li>`;
    });
    h += '</ul>';
    if (checked) {
      const good = isRight(q, perm, sel);
      const right = perm.map((o, d) => q.a.includes(o) ? LET[d] : null).filter(Boolean).join(' ');
      h += `<div class="verdict ${good ? 'ok' : 'bad'}">${good ? '✓ Right' : (sel.length ? '✗ Not quite' : '✗ No answer')} — answer: ${right}</div><div class="expl">
        <p><span class="ks ${KS[q.ks][0]}">${KS[q.ks][1]}</span></p>
        ${q.e ? `<p>${tokens(cap(q.e), perm)}</p>` : ''}${q.ref ? `<p class="small">${tokens(cap(q.ref), perm)}</p>` : ''}
        ${q.ad ? `<div class="ad">${esc(q.ad)}</div>` : ''}
        <div class="small" style="margin-top:6px">${esc(s.title)} · ${esc(s.prof)} · ${esc(c.id)} ${esc(c.t)}</div>
        ${slideRef(q) && chDecks(q.mod, q.sub, q.ch).length ? `<button class="sv-l slbtn" data-slide="${slideRef(q)}">Open slide ${slideRef(q)} of the course</button>` : ''}
        ${q.img ? `<details class="im"><summary>${q.img.og ? 'Show the original question and the course slide' : 'Show the course slide'}</summary>${q.img.og ? `<img loading="lazy" src="../${esc(q.img.og)}" alt="original question">` : ''}${q.img.sl ? `<img loading="lazy" src="../${esc(q.img.sl)}" alt="course slide, answer framed in green">` : ''}${(q.img.sls || []).map(x => `<div class="small" style="margin-top:8px">${esc(x.cap)}</div><img loading="lazy" src="../${esc(x.p)}" alt="${esc(x.cap)}">`).join('')}</details>` : ''}
      </div>`;
    }
    h += '</div>';
    // grid
    h += `<details class="card" style="margin-top:14px" ${SESS.grid ? 'open' : ''} id="gridbox"><summary style="cursor:pointer;font-weight:600">Question grid</summary><div class="grid">${SESS.ids.map((x, k) => {
      let cls = k === SESS.i ? 'cur ' : '';
      if (SESS.mode === 'practice' && SESS.chk[x]) cls += isRight(QBY[x], SESS.perm[x], SESS.sel[x] || []) ? 'ok' : 'bad';
      else if (SESS.mode === 'exam' && (SESS.sel[x] || []).length) cls += 'ans';
      return `<button class="${cls}" data-go="${k}">${k + 1}</button>`;
    }).join('')}</div></details>`;
    const last = SESS.i === SESS.ids.length - 1;
    let main;
    if (SESS.mode === 'exam') main = last ? `<button class="btn pri big" data-submit="1">Submit exam</button>` : `<button class="btn pri big" data-next="1">Next →</button>`;
    else if (!checked) main = `<button class="btn pri big" data-check="1">Check</button>`;
    else main = last ? `<button class="btn pri big" data-finish="1">Finish ✓</button>` : `<button class="btn pri big" data-next="1">Next →</button>`;
    h += `<div class="nav"><div class="in"><button class="btn big" data-prev="1" ${SESS.i ? '' : 'disabled'}>←</button><span class="sp"></span>
      ${SESS.mode === 'exam' && !last ? `<button class="btn" data-submit="1">Submit</button>` : ''}${main}</div></div>`;
    $('#app').innerHTML = h;
    window.scrollTo(0, 0);
    const app = $('#app');
    if (!checked) app.querySelectorAll('.opt').forEach(li => li.onclick = () => toggle(+li.dataset.o));
    app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { SESS.i = +b.dataset.go; SESS.grid = true; saveSess(); qView(); });
    $('#gridbox').ontoggle = e => { SESS.grid = e.target.open; saveSess(); };
    const on = (sel, f) => app.querySelectorAll(sel).forEach(b => b.onclick = f);
    on('[data-check]', check); on('[data-next]', next); on('[data-prev]', prev); on('[data-finish]', finish); on('[data-submit]', () => submitExam(false));
    on('[data-star]', () => { const r = S.q[id] = S.q[id] || {}; r.s = !r.s; r.ts = Date.now(); save(); qView(); });
    on('[data-course]', () => { SESS.course = !SESS.course; saveSess(); PANEL = null; coursePanel(q, SESS.course); $('[data-course]').classList.toggle('on', !!SESS.course); });
    on('[data-slide]', e => { if (!SESS.course) { SESS.course = true; saveSess(); const b = $('[data-course]'); if (b) b.classList.add('on'); coursePanel(q, true); } gotoSlide(+e.currentTarget.dataset.slide); });
    coursePanel(q, !!SESS.course);
    if (SESS.mode === 'exam' && SESS.dur) {
      const t = () => { const left = SESS.start + SESS.dur - Date.now(); const el = $('#timer'); if (!el) return clearInterval(_tick);
        if (left <= 0) { clearInterval(_tick); submitExam(true); return; }
        const mn = Math.floor(left / 60000), sc = Math.floor(left % 60000 / 1000); el.textContent = '⏱ ' + mn + ':' + String(sc).padStart(2, '0'); };
      t(); _tick = setInterval(t, 1000);
    }
  }
  function isRight(q, perm, sel) {
    const chosen = sel.map(d => perm[d]).sort().join(','), good = q.a.slice().sort().join(',');
    return chosen === good;
  }
  function toggle(d) {
    const id = SESS.ids[SESS.i];
    const sel = SESS.sel[id] || [];
    const q = QBY[id];
    if (q.a.length === 1 && SESS.hint) SESS.sel[id] = sel.includes(d) ? [] : [d];
    else SESS.sel[id] = sel.includes(d) ? sel.filter(x => x !== d) : sel.concat(d);
    saveSess(); qView();
  }
  function record(id, ok) {
    const r = S.q[id] = S.q[id] || {};
    r.a = (r.a || 0) + 1; r.c = (r.c || 0) + (ok ? 1 : 0); r.l = ok ? 1 : 0; r.t = Date.now();
    if (r.f == null) r.f = ok ? 1 : 0;
  }
  function check() {
    const id = SESS.ids[SESS.i];
    SESS.chk[id] = true;
    record(id, isRight(QBY[id], SESS.perm[id], SESS.sel[id] || []));
    save(); saveSess(); qView();
  }
  function next() { if (SESS.i < SESS.ids.length - 1) { SESS.i++; saveSess(); qView(); } }
  function prev() { if (SESS.i > 0) { SESS.i--; saveSess(); qView(); } }
  function finish() { SESS.done = true; saveSess(); summary(); }
  function submitExam(auto) {
    if (!auto && !confirmTwice()) return;
    let ok = 0;
    for (const id of SESS.ids) { const good = isRight(QBY[id], SESS.perm[id], SESS.sel[id] || []); if (good) ok++; record(id, good); }
    SESS.done = true; SESS.score = ok; SESS.i = 0;
    S.ex.push({ mod: SESS.mod, t: Date.now(), n: SESS.ids.length, ok, title: SESS.title });
    save(); saveSess(); examResult();
  }
  let _cf = 0;
  function confirmTwice() {
    const un = SESS.ids.filter(id => !(SESS.sel[id] || []).length).length;
    if (Date.now() - _cf < 4000) return true;
    _cf = Date.now();
    const b = document.querySelector('[data-submit]');
    if (b) b.textContent = un ? `${un} unanswered · tap again` : 'Sure? Tap again';
    return false;
  }
  function examResult() {
    clearInterval(_tick);
    const n = SESS.ids.length, ok = SESS.score != null ? SESS.score : SESS.ids.filter(id => isRight(QBY[id], SESS.perm[id], SESS.sel[id] || [])).length;
    let h = `<div class="card"><div class="k">${esc(SESS.title)}</div><h1 style="margin:6px 0">${ok} / ${n} · ${pct(ok, n)}%</h1>
      <div class="small">A question counts only when exactly the right options are ticked.</div>
      <div class="row" style="margin-top:12px"><a class="btn" href="${SESS.back || '#/m/' + SESS.mod}">← Back to the questions</a><button class="btn pri" id="rev">Review the answers</button>
      <button class="btn" id="redo">Redo my mistakes</button></div></div><div class="card"><ul class="chs">`;
    SESS.ids.forEach((id, k) => {
      const q = QBY[id], good = isRight(q, SESS.perm[id], SESS.sel[id] || []);
      h += `<li data-k="${k}" style="grid-template-columns:auto 1fr"><span class="code" style="background:${good ? '#2e9e62' : '#e0796f'}">${k + 1}</span><span class="t" style="font-weight:500">${esc(q.q)}</span></li>`;
    });
    h += '</ul></div>';
    $('#app').innerHTML = h;
    const review = k => { const s = SESS; startReview(s, k); };
    $('#rev').onclick = () => review(0);
    document.querySelectorAll('li[data-k]').forEach(li => li.onclick = () => review(+li.dataset.k));
    $('#redo').onclick = () => {
      const bad = SESS.ids.filter(id => !isRight(QBY[id], SESS.perm[id], SESS.sel[id] || []));
      if (!bad.length) return;
      startSession(SESS.mod, bad, 'practice', 'Mistakes · ' + SESS.title.replace(/^Exam · /, ''), 0);
    };
  }
  function startReview(s, k) {
    // turn the finished exam into a read-only practice view with corrections
    SESS = Object.assign({}, s, { mode: 'practice', i: k, done: false, title: 'Review · ' + s.title.replace(/^Exam · /, '') });
    SESS.chk = {}; for (const id of SESS.ids) SESS.chk[id] = true;
    saveSess(); location.hash = '#/q'; qView();
  }
  function summary() {
    const ids = SESS.ids.filter(id => SESS.chk[id]);
    const ok = ids.filter(id => isRight(QBY[id], SESS.perm[id], SESS.sel[id] || [])).length;
    $('#app').innerHTML = `<div class="card"><div class="k">${esc(SESS.title)}</div><h1 style="margin:6px 0">Done: ${ok} / ${ids.length} right</h1>
      <div class="row" style="margin-top:10px"><a class="btn pri" href="${SESS.back || '#/m/' + SESS.mod}">← Back to the questions</a>
      ${ids.length - ok ? `<button class="btn" id="redo">Redo the ${ids.length - ok} mistakes now</button>` : ''}</div></div>`;
    const r = $('#redo');
    if (r) r.onclick = () => startSession(SESS.mod, ids.filter(id => !isRight(QBY[id], SESS.perm[id], SESS.sel[id] || [])), 'practice', 'Mistakes · ' + SESS.title, 0);
  }

  function stats() {
    setNav('stats');
    let h = `<h1 style="margin-bottom:12px">My progress</h1>`;
    for (const mm of MODS) {
      const m = DATA[mm.id]; if (!m) continue;
      h += `<div class="card"><h2 style="font-size:20px;margin-bottom:8px">${esc(m.title)}</h2><table class="st"><tr><th>Chapter</th><th class="r">Done</th><th class="r">Success</th><th class="r">To redo</th></tr>`;
      for (const s of m.subs) {
        const sq = m.q.filter(q => q.sub === s.id), ss = qStats(sq);
        h += `<tr><td colspan="4" style="padding-top:12px"><b style="color:${s.color}">${esc(s.title)}</b> <span class="small">${esc(s.prof)} · ${ss.ans}/${ss.n} · ${ss.ans ? pct(ss.ok, ss.ans) + '%' : '—'}</span></td></tr>`;
        for (const c of m.chapters.filter(c => c.sub === s.id)) {
          const cs = qStats(m.q.filter(q => q.ch === c.id)); if (!cs.n) continue;
          h += `<tr><td>${esc(c.id)} · ${esc(c.t)}<div style="margin-top:4px">${bar(cs, true)}</div></td><td class="r">${cs.ans}/${cs.n}</td><td class="r">${cs.ans ? pct(cs.ok, cs.ans) + '%' : '—'}</td><td class="r">${cs.bad || ''}</td></tr>`;
        }
      }
      h += '</table>';
      const ex = S.ex.filter(e => e.mod === m.id).slice(-8).reverse();
      if (ex.length) h += `<div style="margin-top:12px"><b>Exam mode results</b>${ex.map(e => `<div class="small">${new Date(e.t).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })} · ${e.ok}/${e.n} (${pct(e.ok, e.n)}%)</div>`).join('')}</div>`;
      h += '</div>';
    }
    h += `<div class="card"><b>Reset</b><p class="small">Erase all the answers saved on this device (and in your sync code if you have one).</p><button class="btn" id="reset">↺ Reset my progress</button></div>`;
    $('#app').innerHTML = h;
    const b = $('#reset');
    b.onclick = () => { if (!b.dataset.c) { b.dataset.c = 1; b.textContent = 'Sure? Tap again'; setTimeout(() => { b.dataset.c = ''; b.textContent = '↺ Reset my progress'; }, 4000); return; }
      S = { q: {}, ex: [], pref: S.pref }; SESS = null; save(); saveSess(); clearTimeout(_ac); pushAccount(true); stats(); };
  }

  /* ---------- cloud sync (same service as the midterm site, separate code) ---------- */
  const API = 'https://jsonblob.com/api/jsonBlob';
  function syncId() { try { return localStorage.getItem('efm2-sync') || ''; } catch (e) { return ''; } }
  function pack() { return { app: 'efm2', S, t: Date.now() }; }
  function unpack(d) { if (!d || !d.S || !d.S.q) throw 0; S = Object.assign({ q: {}, ex: [], pref: {} }, d.S); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
  async function pushCloud(silent) {
    const id = syncId(), body = JSON.stringify(pack());
    try {
      if (id) { const r = await fetch(API + '/' + id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body }); if (!r.ok) throw 0; return id; }
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body }); if (!r.ok) throw 0;
      const nid = r.headers.get('x-jsonblob-id') || (r.headers.get('location') || '').split('/').pop(); if (!nid) throw 0;
      localStorage.setItem('efm2-sync', nid); return nid;
    } catch (e) { if (!silent) msg('Cloud save failed. Use the backup code instead.'); return null; }
  }
  async function pullCloud(id) {
    try { const r = await fetch(API + '/' + id.trim(), { headers: { 'Accept': 'application/json' } }); if (!r.ok) throw 0; unpack(await r.json()); localStorage.setItem('efm2-sync', id.trim()); msg('Progress loaded ✔'); return true; }
    catch (e) { msg('Code not found, or no internet.'); return false; }
  }
  function msg(t) { const el = $('#syncmsg'); if (el) el.textContent = t; }
  function syncView() {
    setNav('sync');
    const id = syncId();
    $('#app').innerHTML = `<div class="card"><h1 style="font-size:24px;margin-bottom:8px">☁️ Use my progress on another device</h1>
      <p class="small" id="syncmsg" style="color:var(--acc);font-weight:600"></p>
      <h3 style="margin:14px 0 6px">1. Sync code (automatic)</h3>
      ${id ? `<p>Your sync code:</p><div style="font:700 20px monospace;background:#eef0f5;padding:12px;border-radius:10px;word-break:break-all">${esc(id)}</div>
        <p class="small">Each answer is saved online automatically. On the other device: open this site → ☁️ Sync → paste the code → Load.</p>
        <div class="row"><button class="btn" id="cp">📋 Copy code</button><button class="btn pri" id="up">⬆ Save now</button></div>`
        : `<button class="btn pri" id="mk">Create my sync code</button>`}
      <p style="margin-top:16px"><b>Already have a code?</b></p><input class="txt" id="sc" placeholder="Paste your sync code"><button class="btn pri" style="margin-top:8px" id="ld">⬇ Load my progress</button>
      <h3 style="margin:22px 0 6px">2. Backup code (works offline)</h3><p class="small">Copy it, send it to yourself, paste it on the other device.</p>
      <button class="btn" id="bk1">📋 Copy backup code</button>
      <textarea class="txt" id="bk" style="height:80px;margin-top:10px" placeholder="Paste a backup code here"></textarea><button class="btn" style="margin-top:8px" id="bk2">⬇ Restore backup</button>
      <p class="small" style="margin-top:16px">This code is separate from the one of the midterm site.</p></div>`;
    const on = (s, f) => { const e = $(s); if (e) e.onclick = f; };
    on('#cp', () => { navigator.clipboard.writeText(id); msg('Copied ✔'); });
    on('#up', () => pushCloud().then(x => x && msg('Saved ✔')));
    on('#mk', () => pushCloud().then(x => x && syncView()));
    on('#ld', () => pullCloud($('#sc').value).then(x => x && syncView()));
    on('#bk1', () => { navigator.clipboard.writeText(btoa(unescape(encodeURIComponent(JSON.stringify(pack()))))); msg('Backup code copied ✔'); });
    on('#bk2', () => { try { unpack(JSON.parse(decodeURIComponent(escape(atob($('#bk').value.trim()))))); save(); msg('Progress restored ✔'); } catch (e) { msg('Invalid code'); } });
  }

  /* ---------- account: Google sign-in, progress saved with the account ---------- */
  function mergeProgress(cloud) {
    if (!cloud || !cloud.S) return;
    const c = cloud.S;
    // per question, the copy changed last wins (t = last answer, ts = last star change)
    const tm = x => Math.max(x.t || 0, x.ts || 0);
    for (const [id, r] of Object.entries(c.q || {})) { const l = S.q[id]; if (!l || tm(r) > tm(l)) S.q[id] = r; }
    const seen = new Set(S.ex.map(e => e.t)); for (const e of c.ex || []) if (!seen.has(e.t)) S.ex.push(e);
    S.ex.sort((x, y) => x.t - y.t);
    S.pref = Object.assign({}, c.pref || {}, S.pref);
    S.sum = S.sum || {}; for (const [k, r] of Object.entries(c.sum || {})) { const l = S.sum[k]; if (!l || (r.t || 0) > (l.t || 0)) S.sum[k] = r; }
  }
  // ACCT = uid whose cloud progress was read successfully in this visit; nothing is written to an account before that
  let ACCT = null;
  async function pushAccount(replace) {
    const uid = USER && USER.uid;
    if (!uid || ACCT !== uid || !window.EFM2Account) return;
    try {
      if (!replace) {   // read, merge, then write: another device may have saved since
        const cloud = await window.EFM2Account.load(uid);
        if (!USER || USER.uid !== uid) return;
        mergeProgress(cloud); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
      }
      await window.EFM2Account.save(uid, { app: 'efm2', S: JSON.parse(JSON.stringify(S)), t: Date.now() });
    } catch (e) { }
  }
  function showMe() {
    const b = $('#me'); if (!b) return;
    if (!USER) { b.hidden = true; return; }
    b.hidden = false;
    const ini = (USER.name || USER.email || 'G').trim().charAt(0).toUpperCase();
    b.innerHTML = USER.photo ? `<img src="${esc(USER.photo)}" alt="" referrerpolicy="no-referrer">` : `<span>${USER.guest ? '?' : esc(ini)}</span>`;
    b.title = USER.guest ? 'Preview without account. Tap to leave.' : (USER.email + ' · tap to sign out');
    b.onclick = () => {
      if (!b.dataset.c) { b.dataset.c = 1; b.classList.add('ask'); b.insertAdjacentHTML('beforeend', `<em>${IC.out}Sign out?</em>`); setTimeout(() => { if (b) { b.dataset.c = ''; showMe(); } }, 3500); return; }
      if (USER.guest) { try { localStorage.removeItem('efm2-guest'); } catch (e) { } USER = null; showMe(); return loginView(); }
      clearTimeout(_ac);
      pushAccount().finally(() => { forgetDevice(); window.EFM2Account.signOut(); });
    };
    const ns = $('#navsync'); if (ns) ns.hidden = !!USER.uid;
  }
  function forgetDevice() {
    S = { q: {}, ex: [], pref: {} }; SESS = null;
    try { [KEY, SKEY, 'efm2-owner'].forEach(k => localStorage.removeItem(k)); } catch (e) { }
  }
  function enter() { document.body.classList.remove('gate'); showMe(); route(); }
  function loadScript(src) { return new Promise((ok, ko) => { const x = document.createElement('script'); x.src = src; x.onload = ok; x.onerror = ko; document.head.appendChild(x); }); }
  async function boot() {
    if (!CFG) {
      let g = null; try { g = localStorage.getItem('efm2-guest'); } catch (e) { }
      if (g) { USER = { guest: true, name: '' }; return enter(); }
      return loginView();
    }
    $('#app').innerHTML = '<div class="splash"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M2 18h7l2-3 3 9 3-17 3 11h10"/></svg></div>';
    try { await loadScript('vendor/account.js'); } catch (e) { return loginView('Could not reach Google. Check your connection and reload.'); }
    let first = true;
    window.EFM2Account.init(CFG, async u => {
      if (!u) { USER = null; ACCT = null; showMe(); return loginView(); }
      // progress on this device belongs to one account: never carry it into another one
      let owner = null; try { owner = localStorage.getItem('efm2-owner'); } catch (e) { }
      if (owner && owner !== u.uid) forgetDevice();
      try { localStorage.setItem('efm2-owner', u.uid); } catch (e) { }
      USER = u; ACCT = null;
      let cloud, ok = true;
      try { cloud = await window.EFM2Account.load(u.uid); } catch (e) { ok = false; }
      if (USER !== u) return;   // another account signed in while this one was loading
      if (ok) { mergeProgress(cloud); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } ACCT = u.uid; pushAccount(true); }
      if (first || document.body.classList.contains('gate')) { first = false; enter(); }
    });
  }

  /* ---------- router ---------- */
  function route() {
    clearInterval(_tick);
    if (!USER) return CFG ? loginView() : boot();
    const h = location.hash.replace(/^#\/?/, '');
    const [a, b, c, d, e] = h.split('/');
    const go = () => {
      if (a !== 'q') { window.scrollTo(0, 0); PANEL = null; const cp = document.getElementById('course'); if (cp) cp.remove(); document.body.classList.remove('with-course'); }
      if (a === 's3' && b && c && d === 'exam') modView(b, c, e && decodeURIComponent(e));
      else if (a === 's3' && b && c && d === 'summary' && e) sumView(b, c, decodeURIComponent(e));
      else if (a === 's3' && b && c && d === 'summary' && (SUMS[b + '-' + c] || []).length) sumIndex(b, c);
      else if (a === 's3' && b && c && d === 'practice' && DATA[b] && DATA[b].gq.some(q => q.sub === c)) modView(b, c, e && decodeURIComponent(e), true);
      else if (a === 's3' && b && c && (d === 'summary' || d === 'practice')) soonView(b, c, d);
      else if (a === 's3' && b && c) subView(b, c);
      else if (a === 's3' && b) modHub(b);
      else if (a === 's3') semView();
      else if (a === 'm') modView(b);
      else if (a === 'q') qView();
      else if (a === 'stats') { crumbs([['Progress', '#/stats']]); stats(); }
      else if (a === 'sync') { crumbs([['Sync', '#/sync']]); syncView(); }
      else home();
    };
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (document.startViewTransition && !reduce && a !== 'q') { const vt = document.startViewTransition(go); vt.ready.catch(() => { }); vt.finished.catch(() => { }); } else go();
  }
  function keys(e) {
    if (!location.hash.startsWith('#/q') || !SESS || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
    const id = SESS.ids[SESS.i];
    const checked = SESS.mode === 'practice' ? SESS.chk[id] : SESS.done;
    const k = e.key.toLowerCase();
    const d = '1234'.indexOf(k) >= 0 ? '1234'.indexOf(k) : 'abcd'.indexOf(k);
    if (d >= 0 && !checked && !e.metaKey && !e.ctrlKey) { toggle(d); e.preventDefault(); }
    else if (e.key === 'Enter') { if (SESS.mode === 'practice' && !checked) check(); else next(); e.preventDefault(); }
    else if (e.key === 'ArrowRight') next(); else if (e.key === 'ArrowLeft') prev();
  }
  function start() {
    load();
    window.addEventListener('hashchange', route);
    document.addEventListener('keydown', keys);
    boot();
  }
  return { add, start, sum: sumAdd };
})();
