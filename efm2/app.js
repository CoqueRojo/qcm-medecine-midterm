/* EFM2 QCM — S3 UM6SS. One page app: modules → chapters → questions, progress saved in the browser. */
const EFM2 = (() => {
  const MODS = [
    { id: 'anat3', title: 'Anatomy 3', date: '2027-01-04T11:00:00+01:00', subs: 'Neuroanatomy · ENT · Maxillofacial', color: '#3557a6' },
    { id: 'vf', title: 'Vital Functions & First Aid', date: '2027-01-06T11:00:00+01:00', subs: 'Neural · CV · Respiratory · Digestive · Endocrine · Renal · First Aid', color: '#2d6a3e' },
    { id: 'phy2', title: 'Physiology 2', date: '2027-01-08T11:00:00+01:00', subs: 'Bioenergetics · Renal · Muscle · Neurophysiology', color: '#6e4a2e' },
    { id: 'sem1', title: 'Semiology 1', date: '2027-01-12T11:00:00+01:00', subs: 'Respiratory · Cardiovascular · Endocrine · Digestive', color: '#a3245c' },
    { id: 'bioc', title: 'Clinical Biochemistry', date: '2027-01-15T11:00:00+01:00', subs: 'Pre-analytical · Hormones · Organs · Minerals and electrolytes', color: '#7b2d8e' },
  ];
  const CAT = { exam: 'Real exams', class: 'Prof class tests & quizzes', bank: "Prof's training bank", other: 'Mock exams & student banks' };
  const KS = { off: ['off', 'Official key'], sl: ['sl', 'No official key · answer checked on the slides'], warn: ['warn', '⚠ Uncertain · check with the prof'] };
  const LET = 'ABCDEFGH';
  const DATA = {}, QBY = {};
  const KEY = 'efm2-v1', SKEY = 'efm2-sess';
  let S = { q: {}, ex: [], pref: {} };
  let SESS = null;

  /* ---------- storage ---------- */
  function load() {
    try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.q) S = Object.assign({ q: {}, ex: [], pref: {} }, d); } catch (e) { }
    try { SESS = JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch (e) { SESS = null; }
  }
  let _st;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
    if (syncId()) { clearTimeout(_st); _st = setTimeout(() => pushCloud(true), 1500); }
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
  }
  function prefs(mid) {
    const d = { sub: 'all', cats: ['exam', 'class', 'bank'], ks: ['off', 'sl', 'warn'], which: 'all', order: 'course', chs: null, n: 40, min: 60, hint: true };
    S.pref[mid] = Object.assign(d, S.pref[mid] || {});
    return S.pref[mid];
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

  /* ---------- views ---------- */
  function home() {
    setNav('home');
    const up = MODS.filter(m => daysLeft(m.date) >= 0);
    const nx = up[0];
    let h = `<div class="hero"><div class="k">S3 · UM6SS · Faculty of Medicine · 2026-27</div><h1>EFM2 — all the profs' MCQs</h1>
      <p>Real past-exam questions and the profs' own class tests, each one rewritten with exactly 4 options like this year's exams. Your progress is saved on this device (☁️ Sync to use it on another phone or computer).</p>
      ${nx ? `<div class="next">Next exam: <b>${esc(nx.title)}</b> · ${fmtDate(nx.date)}, 11:00 · <b>${daysLeft(nx.date)}</b> days left</div>` : ''}</div>`;
    if (SESS && !SESS.done && DATA[SESS.mod]) {
      h += `<div class="card row"><div><b>Continue where you stopped</b><div class="small">${esc(SESS.title)} · question ${SESS.i + 1} of ${SESS.ids.length}</div></div><span class="sp"></span><a class="btn pri" href="#/q">Continue →</a></div>`;
    }
    h += '<div class="mods">';
    for (const mm of MODS) {
      const m = DATA[mm.id];
      const dl = daysLeft(mm.date);
      if (!m) {
        h += `<div class="mod soon" style="--mc:${mm.color}"><div class="meta"><h2>${esc(mm.title)}</h2><span class="date">${fmtDate(mm.date)} · ${dl} d</span></div><div class="subs">${esc(mm.subs)}</div><div class="small">Coming soon — being added module by module.</div></div>`;
        continue;
      }
      const st = qStats(m.q);
      h += `<a class="mod" href="#/m/${m.id}" style="--mc:${mm.color}"><div class="meta"><h2>${esc(m.title)}</h2><span class="date">${fmtDate(mm.date)} · ${dl >= 0 ? dl + ' days left' : 'done'}</span></div>
        <div class="subs">${m.subs.map(s => esc(s.title) + ' (' + esc(s.prof) + ')').join(' · ')}</div>
        ${bar(st)}<div class="stat"><span><b>${st.ans}</b> / ${st.n} questions done · ${pct(st.ans, st.n)}%</span><span>Success <b>${st.ans ? pct(st.ok, st.ans) + '%' : '—'}</b> · to redo <b>${st.bad}</b></span></div></a>`;
    }
    h += '</div><p class="small" style="margin-top:18px">Older midterm sites: <a href="../index.html">QCM Médecine — Midterm</a>.</p>';
    $('#app').innerHTML = h;
  }

  function modView(mid) {
    const m = DATA[mid]; if (!m) return home();
    setNav('home');
    const mm = MODS.find(x => x.id === mid) || {};
    const p = prefs(mid);
    const all = m.q;
    const pool = filtered(m, p, true);
    const chsAll = m.chapters.filter(c => p.sub === 'all' || c.sub === p.sub);
    const sel = p.chs ? new Set(p.chs) : new Set(chsAll.map(c => c.id));
    const sel2 = pool.filter(q => sel.has(q.ch));
    const st = qStats(all);
    const cnt = (f) => all.filter(f).length;
    let h = `<div class="mhead" style="--mc:${mm.color}"><div class="k">${fmtDate(mm.date)} · 11:00 · ${Math.max(0, daysLeft(mm.date))} days left</div><h1>${esc(m.title)}</h1>
      <div class="small">${m.subs.map(s => esc(s.title) + ' · ' + esc(s.prof)).join(' &nbsp;|&nbsp; ')}</div></div>
      <div class="card">${bar(st)}<div class="stat"><span><b>${st.ans}</b> / ${st.n} done</span><span>Success <b>${st.ans ? pct(st.ok, st.ans) + '%' : '—'}</b></span><span>To redo <b>${st.bad}</b></span><span>Starred <b>${cnt(q => S.q[q.id] && S.q[q.id].s)}</b></span></div></div>`;
    if (SESS && !SESS.done && SESS.mod === mid) h += `<div class="card row"><div><b>Session in progress</b><div class="small">${esc(SESS.title)} · ${SESS.i + 1}/${SESS.ids.length}</div></div><span class="sp"></span><a class="btn pri" href="#/q">Continue →</a></div>`;
    h += `<div class="tabs">${[['all', 'All']].concat(m.subs.map(s => [s.id, s.title])).map(([id, t]) => `<button class="${p.sub === id ? 'on' : ''}" data-sub="${id}">${esc(t)}</button>`).join('')}</div>`;
    // filters
    const chip = (grp, val, label, on, n) => `<label class="chip ${on ? 'on' : ''}"><input type="checkbox" data-${grp}="${val}" ${on ? 'checked' : ''}>${label}${n != null ? ` <span class="small">${n}</span>` : ''}</label>`;
    const radio = (val, label) => `<label class="chip ${p.which === val ? 'on' : ''}"><input type="radio" name="which" data-which="${val}" ${p.which === val ? 'checked' : ''}>${label}</label>`;
    const inSub = q => p.sub === 'all' || q.sub === p.sub;
    const fsum = [p.cats.length < 4 ? p.cats.map(c => ({ exam: 'exams', class: 'class tests', bank: 'prof bank', other: 'mocks' })[c]).join(', ') : 'all sources', p.ks.length < 3 ? p.ks.length + ' key types' : '', { all: '', new: 'new only', bad: 'my mistakes', star: 'starred' }[p.which], p.order === 'rand' ? 'shuffled' : ''].filter(Boolean).join(' · ');
    h += `<details class="card filters" ${p.open ? 'open' : ''} id="fbox"><summary style="cursor:pointer;font-weight:600">Filters <span class="small">· ${esc(fsum)}</span></summary>
      <fieldset style="margin-top:10px"><legend>Sources</legend>${Object.entries(CAT).map(([k, v]) => chip('cat', k, v, p.cats.includes(k), cnt(q => q.cat === k && inSub(q)))).join('')}</fieldset>
      <fieldset><legend>Answer key</legend>${Object.entries(KS).map(([k, v]) => chip('ks', k, v[1], p.ks.includes(k), cnt(q => q.ks === k && inSub(q)))).join('')}</fieldset>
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
      <div class="card legend"><b>How to read the badges</b>
        <span><span class="ks off">Official key</span> the prof's key (red key, printed key, answer given in class).</span>
        <span><span class="ks sl">Checked on the slides</span> no official key: the answer comes from the course slides.</span>
        <span><span class="ks warn">⚠ Uncertain</span> the key looks wrong or is disputed: read the note, ask the prof.</span>
        <span class="small">Every question has 4 options. When the paper had 5 or more, a wrong option was left out (this is written under the answer). Some questions have several right answers: tick all of them.</span></div>`;
    $('#app').innerHTML = h;
    const app = $('#app');
    $('#fbox').ontoggle = e => { p.open = e.target.open; save(); };
    app.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => { p.sub = b.dataset.sub; p.chs = null; save(); modView(mid); });
    app.querySelectorAll('[data-cat]').forEach(b => b.onchange = () => { const v = b.dataset.cat; p.cats = b.checked ? [...new Set([...p.cats, v])] : p.cats.filter(x => x !== v); save(); modView(mid); });
    app.querySelectorAll('[data-ks]').forEach(b => b.onchange = () => { const v = b.dataset.ks; p.ks = b.checked ? [...new Set([...p.ks, v])] : p.ks.filter(x => x !== v); save(); modView(mid); });
    app.querySelectorAll('[data-which]').forEach(b => b.onchange = () => { p.which = b.dataset.which; save(); modView(mid); });
    app.querySelectorAll('[data-order]').forEach(b => b.onchange = () => { p.order = b.dataset.order; save(); modView(mid); });
    app.querySelectorAll('[data-hint]').forEach(b => b.onchange = () => { p.hint = b.checked; save(); modView(mid); });
    app.querySelectorAll('li[data-ch]').forEach(li => li.onclick = (e) => {
      if (li.classList.contains('off')) return;
      const cur = p.chs ? new Set(p.chs) : new Set(chsAll.map(c => c.id));
      const id = li.dataset.ch; cur.has(id) ? cur.delete(id) : cur.add(id);
      p.chs = [...cur]; save(); modView(mid);
    });
    app.querySelector('[data-all]').onclick = () => { p.chs = null; save(); modView(mid); };
    app.querySelector('[data-none]').onclick = () => { p.chs = []; save(); modView(mid); };
    app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => {
      const exam = b.dataset.go === 'exam';
      p.n = +$('#exn').value; p.min = +$('#exm').value; save();
      let ids = sel2.map(q => q.id);
      if (exam) { ids = shuffle(ids); if (p.n) ids = ids.slice(0, p.n); }
      else if (p.order === 'rand') ids = shuffle(ids);
      startSession(mid, ids, exam ? 'exam' : 'practice', (exam ? 'Exam · ' : '') + m.title + (p.sub !== 'all' ? ' · ' + sub(m, p.sub).title : ''), exam ? p.min : 0);
    });
  }

  function keepOrder(q) {
    // numbers in a row, or "all / none of the above": keep the paper's order
    return q.o.some(o => /\b(all|none|both) of the (above|following)\b|^all of these|^none\b/i.test(o)) || q.o.every(o => o.length < 30 && /\d/.test(o)) || q.o.every(o => /^\W*(\d|[IVX]+\b|one\b|two\b|three\b|four\b|five\b|yes\b|no\b)/i.test(o));
  }
  const cap = t => t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
  function startSession(mid, ids, mode, title, min) {
    const perm = {};
    for (const id of ids) { const q = QBY[id], base = q.o.map((_, k) => k); perm[id] = keepOrder(q) ? base : shuffle(base); }
    SESS = { mod: mid, ids, i: 0, mode, title, perm, sel: {}, chk: {}, start: Date.now(), dur: min ? min * 60000 : 0, done: false, hint: prefs(mid).hint };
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
    let h = `<div class="qtop"><a class="btn ghost" href="#/m/${q.mod}">← ${esc(m.title)}</a><span class="sp"></span>
      ${SESS.mode === 'exam' ? `<span class="timer" id="timer"></span>` : ''}<span class="pos">${SESS.i + 1} / ${SESS.ids.length}</span>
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
    on('[data-star]', () => { const r = S.q[id] = S.q[id] || {}; r.s = !r.s; save(); qView(); });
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
      <div class="row" style="margin-top:12px"><a class="btn" href="#/m/${SESS.mod}">← Back to the module</a><button class="btn pri" id="rev">Review the answers</button>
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
      <div class="row" style="margin-top:10px"><a class="btn pri" href="#/m/${SESS.mod}">← Back to the module</a>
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
      S = { q: {}, ex: [], pref: S.pref }; SESS = null; save(); saveSess(); stats(); };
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

  /* ---------- router ---------- */
  function route() {
    clearInterval(_tick);
    const h = location.hash.replace(/^#\/?/, '');
    const [a, b] = h.split('/');
    if (a === 'm') modView(b);
    else if (a === 'q') qView();
    else if (a === 'stats') stats();
    else if (a === 'sync') syncView();
    else home();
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
    route();
  }
  return { add, start };
})();
