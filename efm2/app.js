/* EFM2 QCM — S3. One page app: modules → chapters → questions, progress saved in the browser. */
const EFM2 = (() => {
  const MODS = [
    { id: 'anat3', title: 'Anatomy 3', short: 'Anatomy 3', date: '2027-01-04T11:00:00+01:00', subs: 'Neuroanatomy · ENT · Maxillofacial', color: '#3557a6' },
    { id: 'vf', title: 'Vital Functions & First Aid', short: 'Vital F. & FA', date: '2027-01-06T11:00:00+01:00', subs: 'Neural · CV · Respiratory · Digestive · Endocrine · Renal · First Aid', color: '#2d6a3e' },
    { id: 'phy2', title: 'Physiology 2', short: 'Physiology 2', date: '2027-01-08T11:00:00+01:00', subs: 'Bioenergetics · Renal · Muscle · Neurophysiology', color: '#6e4a2e' },
    { id: 'sem1', title: 'Semiology 1', short: 'Semiology 1', date: '2027-01-12T11:00:00+01:00', subs: 'Respiratory · Cardiovascular · Endocrine · Digestive', color: '#a3245c' },
    { id: 'bioc', title: 'Clinical Biochemistry', short: 'Biochemistry', date: '2027-01-15T11:00:00+01:00', subs: 'Pre-analytical · Hormones · Organs · Minerals and electrolytes', color: '#7b2d8e' },
    { id: 'hist', title: 'History and Art of Medicine', short: 'History & Art', date: '2027-01-18T11:00:00+01:00', subs: 'History of Medicine · Art & Medicine', color: '#7d5a1a' },
  ];
  const CAT = { exam: 'Real exams', class: 'Class quizzes & practice tests', bank: "Prof's training bank", set: "The prof's question set", other: 'Mock exams & student banks', gen: 'AI questions in the prof\'s style', cas: 'Clinical cases', td: 'TD (tutorials)' };
  const KS = { off: ['off', 'Official key'], sl: ['sl', 'No official key · answer checked on the slides'], warn: ['warn', '⚠ Uncertain · check with the prof'], gen: ['gen', 'Written by AI · answer checked on the slides'], td: ['off', 'Answer from the TD correction'] };
  // the two kinds of questions written from the course, apart from the prof questions
  const PK = { gen: { path: 'practice', t: 'AI questions', long: "AI questions in the prof's style" }, cas: { path: 'cases', t: 'Clinical cases', long: 'Clinical cases' }, td: { path: 'td', t: 'TD cases', long: 'TD · clinical cases' } };
  // a midterm on part of a module: its own launch page (#/mt/<id>), shown on the home page until the day after
  const MIDTERMS = [
    { id: 'sem1-mt-dec14', mod: 'sem1', title: 'Midterm · Monday 14 December', short: 'Midterm Mon 14 Dec', end: '2026-12-15T00:00:00+01:00',
      what: 'Respiratory, the 3 lectures of Pr Zaghba · Cardiovascular C1 to C3 of Pr Dinh-Xuan',
      chs: ['R1a', 'R1b', 'R2a', 'R2b', 'R3a', 'R3b', 'R3c', 'RX', 'C1', 'C2', 'C3'], def: ['R1a', 'R1b', 'R2a', 'R2b', 'R3a', 'R3b', 'R3c', 'C1', 'C2', 'C3'] },
    // the final content given by SAM on 16 Dec 2026 (maxillofacial and eye part of Anatomy 3); neuro and ENT are not in this list.
    // F3a, the external carotid: on it from 28 to 31 Dec 2026 as probable, taken out by SAM on 31 Dec
    { id: 'anat3-final-mx', mod: 'anat3', fin: 'mx', title: 'Final · the maxillofacial and eye chapters', short: 'Final · maxillofacial', end: '2027-01-05T00:00:00+01:00',
      what: 'Maxillofacial, 8 questions: paranasal sinuses, oral cavity proper · Eye, 7 questions: eyeball 2, motor and sensory innervation, clinical and applied anatomy of the eye muscles and eyeball',
      chs: ['F4', 'F5a', 'F5b', 'O4', 'O5', 'O6'], def: ['F4', 'F5a', 'F5b', 'O4', 'O5', 'O6'] },
  ];
  // a chapter on the final: lit up in the summaries, the questions, the menu and the home board (the other chapters stay)
  const finOf = (mid, cid) => MIDTERMS.find(x => x.fin && x.mod === mid && x.chs.includes(cid) && Date.now() < Date.parse(x.end));
  const finSub = (mid, sid) => MIDTERMS.find(x => x.fin === sid && x.mod === mid && Date.now() < Date.parse(x.end));
  const FINB = '<span class="finb" title="This chapter is on the final exam">On the final</span>';
  // a chapter that is not on the final (finals.js, OFF): it stays to be read, with a grey label, and out of everything that prepares
  // the final. Not in a module whose final chapters are the ones lit up (Anatomy 3): there only the label (offFin), since 31 Dec 2026
  const offFin = (mid, cid) => (FIN.OFF[mid] || []).includes(cid);
  const notFin = (mid, cid) => offFin(mid, cid) && !MIDTERMS.some(x => x.fin && x.mod === mid);
  const offChs = mid => (FIN.OFF[mid] || []).filter(c => notFin(mid, c));
  const offLine = mid => { const l = offChs(mid); return l.length ? `<p class="small offl"><b>Not on the final, so not here:</b> ${l.map(c => esc(c + ' ' + chapter(DATA[mid], c).t)).join(' · ')}.</p>` : ''; };
  const NOFB = '<span class="finb no" title="This chapter is not on the final exam">Not on the final</span>';
  // chapters to work on first (finals.js, FOCUS): the others can still come, so nothing is left out, these are only lit up
  const FOC = mid => (FIN.FOCUS || {})[mid], isFoc = (mid, cid) => !!FOC(mid) && FOC(mid).ch.includes(cid);
  const FOCB = '<span class="finb" title="To work on first, says the class delegate. Not confirmed by the professor">Priority</span>';
  const finB = (mid, cid) => finOf(mid, cid) ? FINB : offFin(mid, cid) ? NOFB : isFoc(mid, cid) ? FOCB : '';
  const midterm = id => MIDTERMS.find(x => x.id === id);
  const liveMidterms = () => MIDTERMS.filter(x => DATA[x.mod] && Date.now() < Date.parse(x.end));
  const FIN = window.EFM2_FINALS || { CFG: {}, SETS: {}, OFF: {} };   // the final exam trainer (finals.js, final-sets.js)
  const LAB = window.EFM2LAB || { init() { }, view() { home(); }, chLink: () => '', has: () => false };   // label the diagrams (label.js)
  const MOCK = window.EFM2MOCK || { init() { }, view() { home(); }, count: () => 0, inPart: () => 0, sure: () => true, who: () => null, homeCard: () => '' };   // the mock exams of the faculty (mocks.js)
  const GUIDE = window.EFM2GUIDE || { init() { }, view() { home(); }, has: () => false };   // the exam guide (guide.js)
  const TRAP = window.EFM2TRAP || { init() { }, view() { home(); }, has: () => false, warm() { }, note: () => '' };   // the professor's traps (traps.js)
  const SIGN = window.EFM2SIGN || { init() { }, view() { home(); }, fill() { }, has: () => false, count: () => 0, warm() { }, note: () => '' };   // the signs to know by heart (signs.js)
  const CONF = window.EFM2CONF || { init() { }, view() { home(); }, fill() { }, has: () => false };   // the look-alikes side by side (confuse.js)
  const QUICK = window.EFM2QUICK || { init() { }, view() { home(); }, stop() { }, busy: () => false, link: () => '', has: () => false, count: () => 0, merge() { }, drop() { } };   // short questions against the clock (quick.js)
  const PASS = window.EFM2PASS || { init() { }, view() { home(); }, link: (m, s) => '#/s3/' + m + '/' + s, answered() { }, doneAt: () => 0, count: () => ({ n: 0, seen: 0 }) };   // the next pass: questions that change each time (pass.js)
  const WEAK = window.EFM2WEAK || { init() { }, view() { home(); }, stop() { }, busy: () => false, count: () => ({ all: 0 }), homeCard: () => '', merge() { }, drop() { } };   // what was missed comes back, with other questions (weak.js)
  const WHY = window.EFM2WHY || { hint: () => '', box: () => '', shut: () => false, bind() { }, key: () => false, first: () => true, setFirst() { } };   // the hint before the answer, the "Why?" said out loud after it (why.js)
  const PAT = window.EFM2VP || { init() { }, view() { home(); }, has: () => false };   // the virtual patients (patient.js)
  const PPL = window.EFM2PEOPLE || { init() { }, view() { home(); }, build: () => null, forget() { } };   // everyone's progress, for the site owner (people.js)
  const FLAG = window.EFM2FLAG;   // "Report a mistake" and the owner's list of reports (report.js)
  const DUEL = window.EFM2DUEL;   // a duel with a friend (duel.js)
  const LOAD = window.EFM2LOAD;   // the loading bar, 0 to 100 % (load.js)
  const HOME = window.EFM2HOME;   // the home page (home.js)
  const TOUR = window.EFM2TOUR;     // the tour of the site, opened once for each person (tour.js)
  const TOOLS = window.EFM2TOOLS;   // the tools: the row of the home page and #/tools (tools.js)
  const PRE = window.EFM2_PREDICT || null;   // the predicted mark of each final (predict.js)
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
    // a session saved by an older version of the site: repair it, or drop it
    if (SESS && (typeof SESS !== 'object' || !Array.isArray(SESS.ids))) SESS = null;
    if (SESS) { SESS.perm = SESS.perm || {}; SESS.sel = SESS.sel || {}; SESS.chk = SESS.chk || {}; SESS.i = Math.min(Math.max(0, +SESS.i || 0), Math.max(0, SESS.ids.length - 1)); }
    if (!S.q || typeof S.q !== 'object') S.q = {}; if (!Array.isArray(S.ex)) S.ex = []; if (!S.pref || typeof S.pref !== 'object') S.pref = {};
    try { ['efm2-sync', 'efm2-admin', 'efm2-hmore'].forEach(k => localStorage.removeItem(k)); } catch (e) { }   // keys of older versions
  }
  // the question shown by the tour (tour.js): 1 before the answer, 2 corrected, 0 gone. A session of its own, never saved;
  // the real one waits in DEMO.s and comes back after
  let DEMO = null;
  function demo(k) {
    if (!k) { if (DEMO) { SESS = DEMO.s; DEMO = null; } return; }
    const q = QBY.a3188; if (!q) return;
    if (!DEMO) DEMO = { s: SESS, p: permOf(q) };
    SESS = { mod: q.mod, ids: [q.id], i: 0, mode: 'practice', title: 'Practice · Example', perm: { [q.id]: DEMO.p }, sel: k > 1 ? { [q.id]: [DEMO.p.indexOf(q.a[0])] } : {}, chk: k > 1 ? { [q.id]: true } : {}, wy: k > 1 ? { [q.id]: 1 } : {}, start: Date.now(), t: Date.now(), dur: 0, done: false, hint: true, back: '#/' };
  }
  let _ac = null, _acAt = 0;
  // one account save soon: an earlier one already planned is kept, a later one is brought forward
  function pushSoon(ms) {
    if (!USER || !USER.uid) return;
    const at = Date.now() + ms;
    if (_ac && _acAt <= at) return;
    clearTimeout(_ac); _acAt = at; _ac = setTimeout(pushAccount, ms);
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
    pushSoon(1200);
  }
  // the session (the QCM in progress or the last one done) goes with the account too: another device opens it where it stopped
  function saveSess(now) {
    if (DEMO) return;
    if (SESS) SESS.t = Date.now();
    try { localStorage.setItem(SKEY, JSON.stringify(SESS)); } catch (e) { }
    pushSoon(now ? 0 : 2500);
  }

  /* ---------- helpers ---------- */
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // calendar days in Casablanca: 0 all along the day of the exam, the same number on every page
  const daysLeft = d => dayGap(dayKey(Date.now()), dayKey(d));
  // "1 day", "12 days"; dLeft: the same up to the exam, then "today" and "done"
  const nDays = n => `${n} day${n === 1 ? '' : 's'}`, dLeft = n => n > 0 ? nDays(n) : n === 0 ? 'today' : 'done';
  // date formats in Casablanca time: one Intl formatter each, made once (making one at every call was slow on phones)
  const _fmtC = {};
  const casa = (o, t) => { const k = JSON.stringify(o); return (_fmtC[k] || (_fmtC[k] = new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: 'Africa/Casablanca' }, o)))).format(typeof t === 'string' ? Date.parse(t) : +t); };
  const fmtDate = d => casa({ weekday: 'short', day: 'numeric', month: 'short' }, d);
  const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
  // points: 1 for a full answer, 0.5 for one right option missing, written 14.5
  const fp = x => String(Math.round(x * 2) / 2);
  const ptsOf = r => r && r.a ? (r.p != null ? r.p : r.l ? 1 : 0) : 0;
  const ptsTxt = (p, n) => `${fp(p)}/${n} point${n > 1 ? 's' : ''}`;
  function stemHtml(t) { return esc(t).replace(/\b(EXCEPT|FALSE|TRUE|CORRECT|INCORRECT|NOT|WRONG)\b/g, '<span class="x">$1</span>'); }
  function tokens(t, perm) {
    return esc(t).replace(/\{\{([A-H])\}\}/g, (m, L) => { const o = LET.indexOf(L); const d = perm ? perm.indexOf(o) : o; return '<b>' + (d >= 0 ? LET[d] : L) + '</b>'; });
  }
  function sub(m, id) { return m.subs.find(s => s.id === id) || {}; }
  function chapter(m, id) { return m.chapters.find(c => c.id === id) || { id, t: id }; }
  function qStats(list) {
    let ans = 0, ok = 0, bad = 0;
    let pts = 0;
    for (const q of list) { const r = S.q[q.id]; if (r && r.a) { ans++; pts += ptsOf(r); if (r.l) ok++; else bad++; } }
    return { n: list.length, ans, ok, bad, pts };
  }
  function bar(st, thin) {
    return `<div class="bar${thin ? ' thin' : ''}"><i class="g" style="width:${st.n ? 100 * st.ok / st.n : 0}%"></i><i class="r" style="width:${st.n ? 100 * st.bad / st.n : 0}%"></i></div>`;
  }
  /* ---------- display: light or black ---------- */
  let DARK = false;
  function themePref() { try { return localStorage.getItem('efm2-theme') || 'auto'; } catch (e) { return 'auto'; } }
  function applyTheme() {
    const t = themePref();
    DARK = t === 'dark' || (t === 'auto' && !!window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = DARK ? 'dark' : 'light';
    const mt = document.querySelector('meta[name=theme-color]'); if (mt) mt.content = DARK ? '#0b1219' : '#ffffff';
    const b = $('#themebtn'); if (b) { b.setAttribute('aria-pressed', DARK ? 'true' : 'false'); b.title = DARK ? 'Switch to light' : 'Switch to black'; }
  }
  function setTheme(t) { try { localStorage.setItem('efm2-theme', t); } catch (e) { } applyTheme(); if (USER) refresh(); }
  // module colours are dark: on the black theme they are lifted so text in them stays readable
  const tc = c => DARK ? `color-mix(in srgb,${c} 70%,#fff)` : c;

  /* ---------- memory: a right answer fades with time, slower after several right answers in a row ---------- */
  const HALF = [1, 1, 3, 7, 16, 35];   // days until a right answer is half forgotten, by right answers in a row
  function strength(r, now) {
    if (!r || !r.a || !r.l) return 0;
    const k = Math.min(Math.max(r.k || 1, 1), 5);
    return Math.pow(.5, Math.max(0, now - (r.t || now)) / 864e5 / HALF[k]);
  }
  const isDue = (r, now) => !!(r && r.a && (!r.l || strength(r, now) < .5));
  function vit(list) {
    const now = Date.now(); let ans = 0, ok = 0, mem = 0, due = 0, pts = 0;
    for (const q of list) { const r = S.q[q.id]; if (r && r.a) { ans++; pts += ptsOf(r); if (r.l) ok++; mem += strength(r, now); if (isDue(r, now)) due++; } }
    return { n: list.length, ans, ok, bad: ans - ok, pts, due, mem: list.length ? Math.round(100 * mem / list.length) : 0 };
  }
  // every answer in time order: [time, question id, 1 right / 0 wrong]; older progress has one entry per question
  function answerLog() {
    if (S.log && S.log.length) return S.log;
    return Object.entries(S.q).filter(([, r]) => r.a && r.t).map(([id, r]) => [r.t, id, r.l ? 1 : 0]).sort((a, b) => a[0] - b[0]);
  }

  /* ---------- revision time: seconds of active use per day and per module ----------
     S.tm[device][day][module] = seconds. A device only adds to its own counter, so two copies merge by taking the larger
     number; the total is the sum of the devices. Active = the page is shown and was touched, clicked, scrolled or typed on
     in the last 90 s. A tick every 15 s; saved with the progress once a minute. */
  const TICK = 15, IDLE = 90e3;
  let _act = Date.now(), _tmN = 0;
  function devId() {
    try { let d = localStorage.getItem('efm2-dev'); if (!d) { d = Math.random().toString(36).slice(2, 10); localStorage.setItem('efm2-dev', d); } return d; } catch (e) { return 'x'; }
  }
  function pageMod() {
    const h = location.hash, m = /^#\/(?:s3|m|radar|sheet|quick|weak|videos|final|lab|mix|eve|mark|guide)\/([^/]+)/.exec(h), mt = /^#\/mt\/([^/]+)/.exec(h);
    if (m && DATA[m[1]]) return m[1];
    if (mt && midterm(mt[1])) return midterm(mt[1]).mod;
    if (/^#\/(photos|patient)/.test(h)) return PICMOD;
    if (h.startsWith('#/q') && SESS && DATA[SESS.mod]) return SESS.mod;
    return 'gen';   // home, progress, cards due… : counted, but in no module
  }
  function tick() {
    if (!USER || TOUR.on() || document.visibilityState !== 'visible' || Date.now() - _act > IDLE) return;
    const d = devId(), day = dayKey(Date.now()), mod = pageMod();
    const T = S.tm = S.tm || {}, D = T[d] = T[d] || {}, X = D[day] = D[day] || {};
    X[mod] = (X[mod] || 0) + TICK;
    if (++_tmN % 4 === 0) save(); else { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
  }
  ['pointerdown', 'keydown', 'scroll', 'touchstart', 'wheel'].forEach(ev => addEventListener(ev, () => { _act = Date.now(); }, { passive: true, capture: true }));
  setInterval(tick, TICK * 1000);
  // seconds by day (and by module) over every device: {day: {mod: s}}
  function timeByDay() {
    const out = {};
    for (const D of Object.values(S.tm || {})) for (const [day, X] of Object.entries(D || {})) { const o = out[day] = out[day] || {}; for (const [m, v] of Object.entries(X || {})) o[m] = (o[m] || 0) + (+v || 0); }
    return out;
  }
  /* ---------- daily goal and streak ----------
     S.dq[device][day] = questions answered that day on that device: a device only adds to its own counter, so two copies
     merge by taking the larger number (like S.tm). S.gl = {n, t}: the goal in questions a day, the one changed last wins.
     A day is in the streak when the goal was reached; today joins it once reached, and does not break it before midnight. */
  const GOALS = [10, 20, 30, 50, 80];
  const goalN = () => S.gl && GOALS.includes(+S.gl.n) ? +S.gl.n : 20;
  const prevDay = day => dayKey(Date.parse(day + 'T12:00:00Z') - 864e5);
  function countAnswer() { const D = (S.dq = S.dq || {})[devId()] = (S.dq[devId()] || {}), day = dayKey(Date.now()); D[day] = (D[day] || 0) + 1; }
  function qByDay() {
    const out = {};
    for (const D of Object.values(S.dq || {})) for (const [day, v] of Object.entries(D || {})) out[day] = (out[day] || 0) + (+v || 0);
    return out;
  }
  function streak() {
    const by = qByDay(), g = goalN(), today = dayKey(Date.now());
    let n = 0, day = (by[today] || 0) >= g ? today : prevDay(today);
    while ((by[day] || 0) >= g) { n++; day = prevDay(day); }
    return { n, today: by[today] || 0, g, by, todayKey: today };
  }
  function goalCard() {
    const st = streak(), left = Math.max(0, st.g - st.today), done = !left;
    const days = []; for (let k = 13, d = st.todayKey; k >= 0; k--) { days.unshift(d); d = prevDay(d); }
    const dots = days.map(d => { const v = st.by[d] || 0, c = v >= st.g ? 'ok' : v ? 'part' : '';
      return `<i class="${c}${d === st.todayKey ? ' now' : ''}" title="${fmtDay(Date.parse(d + 'T12:00:00Z'))} ${fmtDM(Date.parse(d + 'T12:00:00Z'))}: ${v} question${v === 1 ? '' : 's'}"></i>`; }).join('');
    const msg = done ? `Goal reached today: ${st.today} questions.` : st.n ? `${left} more question${left > 1 ? 's' : ''} today to keep it going.` : `Answer ${st.g} questions today to start a streak.`;
    return `<section class="dgoal${done ? ' won' : ''}" aria-label="Daily goal and streak"><div class="dg-n"><b>${st.n}</b><span>day${st.n === 1 ? '' : 's'} in a row</span></div>
      <div class="dg-b"><p><b>Today: ${st.today} of ${st.g} questions</b><span>${msg}</span></p>
        <span class="dg-bar" role="img" aria-label="${st.today} of ${st.g} questions today"><i style="width:${Math.min(100, 100 * st.today / st.g).toFixed(1)}%"></i></span>
        <span class="dg-d" role="img" aria-label="The last 14 days">${dots}</span></div>
      <label class="dg-g">Goal<select id="goalsel">${GOALS.map(n => `<option value="${n}"${n === st.g ? ' selected' : ''}>${n} a day</option>`).join('')}</select></label></section>`;
  }
  const hm = sec => { const m = Math.round(sec / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0'); };

  /* ---------- the rhythm strip: one heartbeat per question ---------- */
  // seq: 1 right · 0 wrong · 0.5 half point · 2 answered, not corrected yet · null to come
  function rhythm(seq, o = {}) {
    const w = 24, H = o.h || 64, Y = Math.round(H * .62), A = Math.round(H * .5), n = Math.max(seq.length, 1);
    let beats = '';
    seq.forEach((v, k) => {
      if (v == null) return;
      const x = k * w;
      const d = v === 0
        ? `M${x} ${Y}h7l1.5 -4l2 ${Math.round(A * .55)}l2 -${Math.round(A * .55) - 4}h3.5q2 5 4 0h${w - 20}`
        : `M${x} ${Y}h6q1.5 -4 3 0h1.5l1 3l1.5 -${A}l1.6 ${A + 6}l1 -6h2q2 -7 4 0h${(w - 21.6).toFixed(1)}`;
      beats += `<path class="${v === 0 ? 'bad' : v === 2 ? 'nt' : v === .5 ? 'half' : 'ok'}${o.fresh === k ? ' nw' : ''}" d="${d}" pathLength="1"/>`;
    });
    const cur = o.cur != null ? `<line class="cur" x1="${o.cur * w + 12}" y1="4" x2="${o.cur * w + 12}" y2="${H - 2}"/>` : '';
    return `<svg class="rhy" viewBox="0 0 ${n * w} ${H}" height="${H}" preserveAspectRatio="none" aria-hidden="true"><path class="bl" d="M0 ${Y}H${n * w}"/>${cur}${beats}</svg>`;
  }

  function setNav(k) { document.querySelectorAll('.top nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === k)); }

  /* ---------- data ---------- */
  // the exams have 1, 2 or 3 right options out of 4: a question with every option right is left out (SAM, 13 Dec 2026)
  const allRight = q => q.a.length >= q.o.length;
  function add(m) {
    DATA[m.id] = m;
    m.q = m.q.filter(q => !allRight(q));
    for (const q of m.q) { q.mod = m.id; QBY[q.id] = q; }
    // practice questions written from the slides live apart from the prof questions
    m.gq = m.q.filter(q => q.cat === 'gen'); m.cq = m.q.filter(q => q.cat === 'cas'); m.tq = m.q.filter(q => q.cat === 'td'); m.q = m.q.filter(q => q.cat !== 'gen' && q.cat !== 'cas' && q.cat !== 'td');
  }
  // more questions for a module, from their own file (data/ai-<module>.js): AI questions and clinical cases
  function more(mid, qs) {
    const m = DATA[mid]; if (!m) return;
    for (const q of qs) { if (QBY[q.id] || allRight(q)) continue; q.mod = mid; QBY[q.id] = q; (q.cat === 'cas' ? m.cq : q.cat === 'gen' ? m.gq : q.cat === 'td' ? m.tq : m.q).push(q); }
  }
  /* the AI questions, clinical cases and TD of a module (data/ai-<module>.js, data/td-<module>.js: about 1 MB in all) load
     only when that module is opened (lot 3, Dec 2026), not with the home page; the prof questions load with the page */
  const EXTRA = { anat3: ['ai-anat3', 'why-anat3'], vf: ['ai-vf', 'why-vf'], phy2: ['ai-phy2', 'why-phy2'], sem1: ['ai-sem1', 'why-sem1'], bioc: ['ai-bioc', 'td-bioc', 'why-bioc'], hist: ['ai-hist', 'why-hist'] };
  const _xp = {}, _xd = {}, _xf = {};   // loading, loaded, failed (offline: tried again once back online)
  const extraOk = mid => !EXTRA[mid] || !!_xd[mid];
  function needMod(mid) {
    if (extraOk(mid)) return Promise.resolve();
    return _xp[mid] = _xp[mid] || Promise.all(EXTRA[mid].map(f => LOAD.script('data/' + f + '.js?v=' + encodeURIComponent(window.EFM2_V || '')))).then(() => { _xd[mid] = true; }, e => { delete _xp[mid]; _xf[mid] = Date.now(); throw e; });
  }
  addEventListener('online', () => { for (const k in _xf) delete _xf[k]; });
  // failed just now, or no network at all: the page is drawn without them; a later page asks for them again
  const lately = mid => !!_xf[mid] && (navigator.onLine === false || Date.now() - _xf[mid] < 5000);
  const needAll = () => Promise.all(Object.keys(EXTRA).filter(x => DATA[x]).map(needMod));
  // the modules a page needs in full
  function pageNeeds(a, b) {
    if ((a === 's3' || a === 'm') && b && DATA[b]) return [b];
    if (a === 'mt' && midterm(b)) return [midterm(b).mod];
    if (((a === 'final' || a === 'mock') && FIN.CFG[b]) || (a === 'pass' && DATA[b])) return [b];
    if (a === 'mark') return Object.keys(EXTRA);
    if (a === 'duel') return DUEL.needs(b);
    if (a === 'q' && SESS && DATA[SESS.mod]) return [SESS.mod];
    if (a === 'fav' && Object.entries(S.q).some(([id, r]) => r && r.s && !QBY[id])) return Object.keys(EXTRA);   // a starred AI question
    return [];
  }
  function prefs(mid) {
    const d = { sub: 'all', cats: ['exam', 'class', 'bank', 'set'], ks: ['off', 'sl', 'warn'], which: 'all', order: 'course', chs: null, n: 40, min: 60, hint: true };
    S.pref[mid] = Object.assign(d, S.pref[mid] || {});
    // shared question sets came later (Dec 2026): switch them on once for people who already had settings
    if (!S.pref[mid].set1) { if (!S.pref[mid].cats.includes('set')) S.pref[mid].cats.push('set'); S.pref[mid].set1 = 1; }
    return S.pref[mid];
  }
  function mtprefs(mt) {
    const d = { sub: 'all', cats: ['exam', 'class', 'bank', 'set', 'other'], ks: ['off', 'sl', 'warn'], which: 'all', order: 'course', chs: mt.def.slice(), n: 40, min: 60, hint: true };
    S.pref[mt.id] = Object.assign(d, S.pref[mt.id] || {});
    return S.pref[mt.id];
  }
  function gprefs(mid, kind) {
    kind = kind === 'cas' || kind === 'td' ? kind : 'gen';
    const k = mid + ':' + kind, d = { sub: 'all', cats: [kind], ks: kind === 'td' ? ['td', 'sl', 'warn'] : ['gen'], which: 'all', order: 'course', chs: null, n: 40, min: 60, hint: true };
    S.pref[k] = Object.assign(d, S.pref[k] || {});
    return S.pref[k];
  }
  function filtered(m, p, ignoreChs, list) {
    return (list || m.q).filter(q => {
      if (p.sub !== 'all' && q.sub !== p.sub) return false;
      if (!p.cats.includes(q.cat)) return false;
      if (!p.ks.includes(q.ks)) return false;
      if (!ignoreChs && p.chs && !p.chs.includes(q.ch)) return false;
      const r = S.q[q.id];
      if (p.which === 'new' && r && r.a) return false;
      if (p.which === 'bad' && !(r && r.a && !r.l)) return false;
      if (p.which === 'star' && !(r && r.s)) return false;
      if (p.which === 'due' && !isDue(r, Date.now())) return false;
      return true;
    });
  }

  /* ---------- views: account, home, semester, module, sub-module ---------- */
  const IC = {
    play: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="5" y="10" width="38" height="28" rx="7"/><path d="M20 17.5v13l11-6.5z"/></svg>',
    book: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 12c-4-3-10-4-17-3v27c7-1 13 0 17 3 4-3 10-4 17-3V9c-7-1-13 0-17 3z"/><path d="M24 12v27"/><path d="M11 17c3-.4 6 0 9 1.2M11 23c3-.4 6 0 9 1.2M28 18.2c3-1.2 6-1.6 9-1.2M28 24.2c3-1.2 6-1.6 9-1.2"/></svg>',
    quiz: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="8" y="7" width="32" height="34" rx="4"/><path d="M14 17l3 3 6-6M27 17h7M14 30h9M27 30h7"/><rect x="14" y="26" width="7" height="7" rx="1.5"/></svg>',
    exam: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 6h18l8 8v28H12z"/><path d="M30 6v8h8M18 22h14M18 29h14M18 36h8"/></svg>',
    spark: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 6v8M24 34v8M6 24h8M34 24h8M11 11l6 6M31 31l6 6M37 11l-6 6M17 31l-6 6"/><circle cx="24" cy="24" r="5"/></svg>',
    out: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/></svg>',
    pdf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>',
    cloud: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18h10.5a4 4 0 0 0 .4-8A6 6 0 0 0 6.3 9.6 4.2 4.2 0 0 0 7 18z"/><path d="M9.5 13.5l2 2 3.5-3.8"/></svg>',
  };
  const fmtDay = d => casa({ weekday: 'short' }, d);
  const fmtDM = d => casa({ day: 'numeric', month: 'short' }, d);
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
    const W = 760, Y = 108, X = d => 20 + (W - 40) * (new Date(d).getTime() - t0) / (t1 - t0);
    let path = `M0 ${Y}`, lab = '', ticks = '';
    for (let t = t0; t <= t1; t += 864e5) { const x = 20 + (W - 40) * (t - t0) / (t1 - t0); ticks += `<line x1="${x.toFixed(1)}" y1="${Y + 24}" x2="${x.toFixed(1)}" y2="${Y + 29}"/>`; }
    const nx = MODS.find(m => daysLeft(m.date) >= 0);
    let px = -1e3, up = false;   // exams two days apart: every other name goes one line higher so they do not touch
    MODS.forEach(m => {
      const x = X(m.date);
      up = x - px < 110 && !up; px = x;
      path += ` L${(x - 26).toFixed(1)} ${Y} q5 -9 10 0 L${(x - 5).toFixed(1)} ${Y} l3 6 l5 -64 l5 74 l4 -16 L${(x + 14).toFixed(1)} ${Y} q7 -14 14 0`;
      const on = nx && nx.id === m.id;
      lab += `<g class="beat${on ? ' on' : ''}${daysLeft(m.date) < 0 ? ' past' : ''}"><text x="${x.toFixed(1)}" y="${Y - (up ? 94 : 76)}" text-anchor="middle" class="nm">${esc(m.short)}</text>
        <text x="${x.toFixed(1)}" y="${Y + 46}" text-anchor="middle" class="dt">${fmtDay(m.date)} ${fmtDM(m.date)}</text>${on ? `<circle cx="${(x + 3).toFixed(1)}" cy="${Y - 58}" r="4"/>` : ''}</g>`;
    });
    path += ` L${W} ${Y}`;
    // the strip scrolls sideways on a phone: it can be reached and scrolled with the keyboard too
    return `<div class="strip" tabindex="0" role="region" aria-label="Exam calendar, scroll sideways"><svg viewBox="0 0 ${W} 166" role="img" aria-label="Exam calendar, January 2027"><g class="grid">${ticks}</g><path class="trace${anim ? ' draw' : ''}" d="${path}" pathLength="1"/>${lab}</svg></div>`;
  }
  function monitor(anim) {
    const nx = MODS.find(m => daysLeft(m.date) >= 0);
    return `<section class="monitor">
      <div class="mon-top"><div><p class="mon-k">Semester 3, 2026-27</p>
        <h1>EFM2 revision</h1>
        <p class="mon-sub">Your course summaries and the profs' exam questions, for the January 2027 exams.</p></div>
        ${nx ? `<div class="vital"><span class="v-n">${daysLeft(nx.date)}</span><span class="v-l">day${daysLeft(nx.date) === 1 ? '' : 's'} to<br>${esc(nx.title)}</span></div>` : ''}</div>
      ${ecgStrip(anim)}
    </section>`;
  }

  // Instagram, Snapchat, Facebook, TikTok… open links in their own little browser, where Google refuses to sign in
  function inAppBrowser() {
    const ua = navigator.userAgent || '';
    if (/FBAN|FBAV|FB_IAB|FBIOS|Instagram|Snapchat|musical_ly|TikTok|Bytedance|LinkedInApp|Line\/|MicroMessenger|Twitter|Pinterest|GSA\//i.test(ua)) return true;
    if (/Android/i.test(ua) && /; wv\)/.test(ua)) return true;
    return false;
  }
  const isIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function signInError(e) {
    const c = (e && e.code) || '';
    if (/popup-blocked/.test(c)) return 'Your browser blocked the Google window. Tap “Continue with Google” again. If it is still blocked, allow pop-ups for this site (iPhone: Settings → Safari → turn off “Block Pop-ups”).';
    if (/network-request-failed|timeout/.test(c)) return 'No connection to Google. Check your internet, then tap the button again.';
    if (/web-storage-unsupported|operation-not-supported/.test(c)) return 'This browser does not let Google sign you in (private mode or blocked cookies). Open the site in Chrome or Safari, not in private mode.';
    if (/unauthorized-domain/.test(c)) return 'Sign-in is not allowed from this address. Open the site from coquerojo.github.io.';
    if (/too-many-requests/.test(c)) return 'Too many tries. Wait one minute, then try again.';
    if (/account-exists|credential-already/.test(c)) return 'This Google account could not be used. Try another one.';
    if (/disallowed|internal-error|invalid-credential/.test(c) && inAppBrowser()) return 'Google does not allow sign-in inside this app. Open the site in Chrome or Safari.';
    return 'Sign-in did not work' + (c ? ' (' + c.replace('auth/', '') + ')' : '') + '. Reload the page and try again.';
  }
  function loginView(err) {
    document.body.classList.add('gate');
    crumbs([]);
    const live = !!CFG;
    const inApp = live && inAppBrowser();
    const here = location.href.split('#')[0];
    const chromeIntent = 'intent://' + here.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end';
    $('#app').innerHTML = `<div class="login">${monitor(true)}
      <section class="signin">
        ${DUEL.invite()}<h2>Sign in to start revising</h2>
        <p>Use your Gmail account. Your progress is saved with it, so you find it again on your phone and on your computer.</p>
        <button class="gbtn" id="gsign"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.9 6.2C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.2z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.8l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg>Continue with Google</button>
        ${inApp ? `<div class="inapp"><b>Open this page in ${isIOS() ? 'Safari' : 'Chrome'} first.</b> You opened the link inside an app (Instagram, Snapchat…), and Google blocks sign-in there.
          ${isIOS() ? 'Tap ••• or the share button at the top or bottom, then “Open in Safari”. Or copy the link and paste it in Safari.' : `<a class="btn go" href="${esc(chromeIntent)}">Open in Chrome</a>`}
          <button class="lk" id="cplink" type="button">Copy the link</button></div>` : ''}
        ${live ? `<p class="small">The owner of the site can see your name, when you are online and your progress (questions done, points, time). Your CC marks are not shown to them.</p>` : ''}
        ${err ? `<p class="err">${esc(err)}</p>` : ''}
        ${live ? '' : `<p class="note">Preview: Google sign-in is not switched on yet. The button lets you in without an account, and your progress stays on this device.</p>`}
        <ul class="what"><li>${IC.book}<span><b>Course summaries</b> chapter by chapter, with the source lecture of each one</span></li>
          <li>${IC.exam}<span><b>The profs' exam questions</b>: ${Object.values(DATA).reduce((n, m) => n + m.q.length, 0)} questions, 4 options each, like this year's papers</span></li>
          <li>${IC.quiz}<span><b>AI questions and clinical cases</b> written from each course, in the prof's style</span></li></ul>
      </section></div>`;
    $('#gsign').onclick = async () => {
      if (!live) { try { localStorage.setItem('efm2-guest', '1'); } catch (e) { } USER = { guest: true, name: '' }; return enter(); }
      const b = $('#gsign');
      if (!window.EFM2Account) return loginView('Google is still loading. Wait a second and tap again.');
      b.disabled = true;
      // never leave the button grey for ever if the Google window is lost
      const unstick = setTimeout(() => { if (b) b.disabled = false; }, 15000);
      try { await window.EFM2Account.signIn(); } catch (e) { clearTimeout(unstick); return loginView(signInError(e)); }
      clearTimeout(unstick); if (b) b.disabled = false;
    };
    const cp = $('#cplink');
    if (cp) cp.onclick = () => {
      const ok = () => { cp.textContent = 'Link copied ✓'; };
      try { navigator.clipboard.writeText(here).then(ok, () => prompt('Copy this link:', here)); } catch (e) { prompt('Copy this link:', here); }
    };
  }

  // the home page is in home.js (SAM, 22 Dec 2026); the plan of the day, the goal and the marks are on the Progress page
  function home() { setNav('home'); crumbs([]); HOME.view(); SEEN = true; }
  // the QCM in progress, or the last one done
  function resumeHtml() {
    if (!SESS || !DATA[SESS.mod]) return '';
    if (!SESS.done) return `<a class="resume" href="#/q"><span><b>Continue where you stopped</b><span>${esc(SESS.title)}, question ${SESS.i + 1} of ${SESS.ids.length}${lastWhen()}</span></span><span class="go">Continue</span></a>`;
    const n = SESS.mode === 'exam' ? SESS.ids.length : SESS.ids.filter(x => SESS.chk[x]).length;
    const p = SESS.ids.filter(x => (SESS.mode === 'exam' || SESS.chk[x]) && QBY[x]).reduce((t, x) => t + points(QBY[x], SESS.perm[x] || [], SESS.sel[x] || []), 0);
    return `<a class="resume last" href="#/q"><span><b>Last QCM</b><span>${esc(SESS.title)}, ${ptsTxt(p, n)}${lastWhen()}</span></span><span class="go">See it</span></a>`;
  }
  // every page of the site that is not a module: [address, icon, name]. For the menu and the search of the home page
  const PAGES = [['#/videos', 'play', 'Videos'], ['#/weak', 'weak', 'My weak points'], ['#/quick', 'quick', 'Quick fire'], ['#/final', 'final', 'Final exam training'], ['#/mock', 'mock', 'Mock exams'], ['#/guide', 'info', 'Exam guide'], ['#/signs', 'sign', 'Key signs'], ['#/traps', 'trap', "The professor's traps"], ['#/duel', 'duel', 'Duel with a friend'], ['#/mix', 'mix', "Don't mix up"], ['#/patient', 'patient', 'Virtual patient'], ['#/lab', 'lab', 'Label the diagrams'], ['#/photos', 'photos', 'Describe the picture'], ['#/cards', 'cards', 'Cards due today'],
    ['#/eve', 'eve', 'Morning sheet'], ['#/radar', 'hot', 'Most asked in exams'], ['#/mark', 'mark', 'My predicted marks'], ['#/fav', 'star', 'My favourites'], ['#/dates', 'dates', 'Exam dates'], ['#/tour', 'tour', 'Tour of the site']];
  // what trains one module, beside its chapters: [address, icon, name, a few words, class]. With sid: what trains one part of it
  function modTools(mid, sid) {
    const l = [], one = subsOf(mid).length < 2, f = one ? '' : sid || '', to = f ? '/' + f : '', many = (n, w) => n + ' ' + w + (n > 1 ? 's' : '');
    { const v = clipsOf(mid, f); if (v.length) l.push(['#/videos/' + mid + to, 'play', 'Videos', many(v.length, 'video'), 'vdk']); }
    if (SIGN.has(mid, f)) l.push(['#/signs/' + mid + to, 'sign', 'Key signs', many(SIGN.count(mid, f), 'sign') + ' to know by heart', 'ks-lk']);
    { const s = sid || (one ? DATA[mid].subs[0].id : ''); if (s) l.push([PASS.link(mid, s), 'pass', 'New questions', 'from every chapter, never the same', 'ps-lk']); }
    if (QUICK.has(mid, f)) l.push(['#/quick/' + mid + to, 'quick', 'Quick fire', many(QUICK.count(mid, f), 'question'), 'qf-lk']);
    { const w = WEAK.count(mid, f); if (w.all) l.push(['#/weak/' + mid + to, 'weak', 'My weak points', `${w.all} to correct`]); }
    if (FIN.CFG[mid]) { const d = finAny(mid); l.push(['#/final/' + mid, 'final', 'Final exam training', d.length ? `best ${Math.max(...d.map(e => pct(e.p, e.n))) / 5} / 20` : `${FIN.N} questions, ${FIN.MIN} min`]); }
    { const n = MOCK.count(mid), k = f ? MOCK.inPart(mid, f) : 0; if (k) l.push(['#/mock/' + mid + to, 'mock', 'Mock exam, this part', many(k, 'question') + (MOCK.sure(mid) ? ', official correction' : ', with the correction'), 'mo-lk']); else l.push(['#/mock/' + mid, 'mock', 'Mock exams', n ? many(n, 'paper') + (MOCK.sure(mid) ? ', official correction' : ', with the correction') : 'not sent yet', 'mo-lk']); }
    if (GUIDE.has(mid, f)) l.push(['#/guide/' + mid + (f ? '/' + GUIDE.partOf(mid, f) : ''), 'info', 'Exam guide', 'what comes, how it is asked', 'gd-lk']);
    if (TRAP.has(mid, f)) l.push(['#/traps/' + mid + to, 'trap', "The professor's traps", many(TRAP.count(mid, f), 'trap'), 'tp-lk']);
    if (!f) for (const x of liveMidterms().filter(x => x.mod === mid)) l.push(['#/mt/' + x.id, 'star', x.short, `${DATA[mid].q.filter(q => x.def.includes(q.ch)).length} prof questions`, 'mtb']);
    const ev = eveOf(mid).filter(x => !f || x.sub === f).length;
    if (ev) l.push(['#/eve/' + mid, 'eve', 'Morning sheet', many(ev, 'chapter'), 'evlk']);
    if (CONF.has(mid, f)) l.push(['#/mix/' + mid + to, 'mix', "Don't mix up", many(CONF.count(mid, f), 'table'), 'cf-lk']);
    if (PAT.has(mid, f)) l.push(['#/patient' + to, 'patient', 'Virtual patient', many(PAT.count(f), 'patient'), 'vp-lk']);
    if (LAB.has(mid, f)) { const s = LAB.sum(mid, f); l.push(['#/lab/' + mid + to, 'lab', 'Label the diagrams', s.done ? `${s.done} of ${s.n} done` : many(s.n, 'diagram'), 'lbx-lk']); }
    if (mid === PICMOD) l.push(['#/photos' + to, 'photos', 'Describe the picture', 'photos, X-rays, ECGs', 'pclk']);
    const sh = sheetOf(mid).filter(x => !f || x.sub === f).reduce((t, x) => t + keyVals(x).length, 0);
    if (sh) l.push(['#/sheet/' + mid, 'sheet', 'Values to remember', many(sh, 'value')]);
    if (asked(mid).length) l.push(['#/radar/' + mid, 'hot', 'Most asked', 'in past exams']);
    return l;
  }

  function lastWhen() {
    if (!SESS || !SESS.t) return '';
    const d = Date.now() - SESS.t;
    return d < 6e4 ? ' · just now' : d < 36e5 ? ` · ${Math.round(d / 6e4)} min ago` : d < 864e5 ? ` · ${Math.round(d / 36e5)} h ago` : ' · ' + fmtDM(SESS.t);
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
      const day = casa({ day: 'numeric' }, dt);
      const date = `<span class="md-d">${day}</span><span class="md-w">${fmtDay(mm.date)} Jan</span><span class="md-l">${dLeft(dl)}</span>`;
      if (!m) { rows += `<div class="mrow off" style="--mc:${tc(mm.color)}"><div class="mdate">${date}</div><div class="mbody"><b class="mt">${esc(mm.title)}</b><span class="ms">No content yet</span></div></div>`; continue; }
      const mq = qStats(m.q.filter(q => q.cat !== 'other'));
      let subs = '';
      for (const s of m.subs) {
        const chs = m.chapters.filter(c => c.sub === s.id);
        const cells = chs.map(c => {
          const x = chState(mm.id, s.id, c.id), no = notFin(mm.id, c.id); if (!no) { nCh++; if (x.all) nRead++; }
          const done = x.st.n ? Math.round(100 * x.st.ans / x.st.n) : 0, ok = x.st.ans ? pct(x.st.pts, x.st.ans) : null;
          const href = x.sums.length ? subLink(mm.id, s.id) + '/summary/' + encodeURIComponent(x.sums[0]) : x.st.n ? subLink(mm.id, s.id) + '/exam/' + encodeURIComponent(c.id) : subLink(mm.id, s.id);
          const tip = `${c.id} · ${c.t}${finOf(mm.id, c.id) ? ' (on the final)' : notFin(mm.id, c.id) ? ' (not on the final)' : ''} — ${x.st.n ? `${x.st.ans} of ${x.st.n} questions done${ok != null ? ', ' + ptsTxt(x.st.pts, x.st.ans) : ''}` : 'no prof question'}${x.sums.length ? (x.all ? ' · summary read' : ' · summary to read') : ''}`;
          return `<a class="cell${x.all ? ' read' : ''}${ok != null && ok < 50 ? ' weak' : ''}${finOf(mm.id, c.id) ? ' fin' : no ? ' nofin' : ''}" href="${href}" style="--f:${done}%" title="${esc(tip)}" aria-label="${esc(tip)}"><span>${esc(c.id)}</span></a>`;
        }).join('');
        subs += `<div class="srow"><a class="sn" href="${subLink(mm.id, s.id)}" style="--sc:${tc(s.color)}">${esc(s.title)}</a><div class="cells" style="--sc:${tc(s.color)}">${cells}</div></div>`;
      }
      rows += `<div class="mrow" style="--mc:${tc(mm.color)}"><a class="mdate" href="#/s3/${mm.id}">${date}</a><div class="mbody">
        <div class="mhead"><a class="mt" href="#/s3/${mm.id}">${esc(m.title)}</a><span class="ms">${mq.ans} of ${mq.n} exam questions${mq.ans ? ', ' + ptsTxt(mq.pts, mq.ans) : ''}</span></div>${subs}</div></div>`;
    }
    return `<section class="board"><div class="board-h"><div><h2>Every chapter, at a glance</h2>
        <p>${tot.ans} of ${tot.n} exam questions done${tot.ans ? ', ' + ptsTxt(tot.pts, tot.ans) : ''} · ${nRead} of ${nCh} summaries read</p></div>
        <p class="key"><span><i class="cell k0"></i>not started</span><span><i class="cell k1"></i>questions done (fills up)</span><span><i class="cell read k2"></i>summary read</span><span><i class="cell weak k3"></i>under half the points</span>${MIDTERMS.some(x => x.fin && DATA[x.mod] && Date.now() < Date.parse(x.end)) ? '<span><i class="cell fin k4"></i>on the final</span>' : ''}</p></div>
      ${rows}<p class="small bfoot">Tap a square: it opens the chapter's summary, or its exam questions when there is no summary yet.</p></section>`;
  }

  function semView() {
    setNav('home'); crumbs([C_S3]);
    let h = `<header class="phead"><h1>Semester 3</h1><p>Modules in exam order. Every exam is at 11:00.</p></header><ol class="mods">`;
    for (const mm of MODS) {
      const m = DATA[mm.id], dl = daysLeft(mm.date);
      const inner = `<span class="d"><b>${casa({ day: 'numeric' }, mm.date)}</b>${fmtDay(mm.date)} Jan</span>
        <span class="b"><b class="t">${esc(mm.title)}</b><span class="s">${m ? m.subs.map(s => esc(s.title)).join(', ') : 'No content yet'}</span>
        ${m ? bar(qStats(m.q), true) : ''}</span><span class="r">${dLeft(dl)}</span>`;
      h += m ? `<li><a class="mod" href="#/s3/${mm.id}" style="--mc:${tc(mm.color)}">${inner}</a></li>` : `<li><div class="mod off" style="--mc:${tc(mm.color)}">${inner}</div></li>`;
    }
    $('#app').innerHTML = h + '</ol>';
  }

  // the box at the top of a sub-module page: which of its chapters are on the final
  function finBox(mid, sid, to) {
    const f = finSub(mid, sid); if (!f) return '';
    const m = DATA[mid], base = subLink(mid, sid);
    const href = c => to === 'summary' && chReady(mid, sid, c.id) ? base + '/summary/' + encodeURIComponent(chSums(mid, sid, c.id)[0]) : base + '/' + (to === 'summary' ? 'exam' : to || 'exam') + '/' + encodeURIComponent(c.id);
    return `<section class="finbox"><p class="fh"><b>On the final</b> · ${fmtDate(modMeta(mid).date)}</p><p>${esc(f.what)}. These chapters are lit up below; the others stay for your revision.</p>
      <ul>${f.chs.map(id => chapter(m, id)).map(c => `<li><a href="${href(c)}"><span class="code">${esc(c.id)}</span>${esc(c.t)}</a></li>`).join('')}</ul>
      <a class="btn go" href="#/mt/${f.id}">Train on these chapters</a></section>`;
  }
  /* ---------- the page of a module and the page of one of its parts (SAM, 24 Dec 2026: buttons, not a long list) ---------- */
  const trainHtml = (l, t) => l.length ? `<section class="mp-s"><h2>${t}</h2><nav class="tls" style="--n:${l.length}" aria-label="${t}">${l.map(([h, k, n, s, c]) => `<a href="${h}" class="tl${c ? ' ' + c : ''}">${EFM2IC(k)}<b>${esc(n)}</b><small>${esc(s)}</small></a>`).join('')}</nav></section>` : '';
  const heroHtml = (o) => `<header class="mp-h plate" style="--mc:${o.color}">${HOME.vessel(o.icon, o.p)}<div class="mp-t"><h1>${esc(o.title)}</h1><p>${o.sub}</p><p class="mp-p"><span><b>${HOME.pc(o.p)}%</b> done</span>${o.more || ''}</p></div>${o.go || ''}${EFM2TRACE.html(o.icon.replace(/^s-/, ''), o.p)}</header>`;
  function modHub(mid) {
    const m = DATA[mid], mm = modMeta(mid); if (!m) return semView();
    if (m.subs.length === 1) { location.replace(subLink(mid, m.subs[0].id)); return; }
    setNav('home'); crumbs([C_S3, [mm.title, '#/s3/' + mid]]);
    const A = HOME.advance(mid), dl = daysLeft(mm.date), mk = (mkRead()[mid] || {}).v, tools = modTools(mid), fin = tools.find(x => x[1] === 'final');
    let h = `<div class="mp" style="--mc:${tc(mm.color)}">${heroHtml({ color: mm.color, icon: mid, p: A.p, title: mm.title, sub: `${fmtDate(mm.date)}, 11:00${dl > 0 ? `, ${dl} day${dl > 1 ? 's' : ''} left` : dl === 0 ? ', today' : ''}`,
      more: mk != null ? `<a href="#/mark/${mid}">Predicted mark <b>${mk} / 20</b></a>` : '',
      go: fin ? `<a class="mp-go" href="${fin[0]}">${EFM2IC('final')}<span><b>${fin[2]}</b><small>${fin[3]}</small></span></a>` : '' })}<div class="pts n${m.subs.length}">`;
    for (const s of m.subs) {
      const a = A.subs[s.id] || { p: 0 }, nch = m.chapters.filter(c => c.sub === s.id).length, base = subLink(mid, s.id), nq = QUICK.count(mid, s.id);
      const n = m.q.filter(q => q.sub === s.id && q.cat !== 'other').length, ng = n ? 0 : m.gq.filter(q => q.sub === s.id).length;   // no past paper (History & Art): count the AI questions
      h += `<section class="pt" style="--mc:${tc(s.color)}"><a class="pt-a" href="${base}">${HOME.vessel('s-' + s.id, a.p)}<span class="pt-t"><b>${esc(s.title)}</b><span>${esc(s.prof)}</span></span>
          <span class="pt-n">${nch} chapters, ${ng ? ng + ' AI' : n + ' exam'} questions</span><span class="pt-b"><i style="width:${HOME.pc(a.p)}%"></i></span><em>${HOME.pc(a.p)}%</em></a>
        <nav class="pt-d" aria-label="${esc(s.title)}"><a href="${base}/summary">${EFM2IC('book')}Course</a><a href="${base}/${ng ? 'practice' : 'exam'}">${EFM2IC(ng ? 'ai' : 'prof')}Questions</a>${nq ? `<a href="#/quick/${mid}/${s.id}">${EFM2IC('quick')}Quick fire</a>` : ''}</nav></section>`;
    }
    $('#app').innerHTML = h + `</div>${trainHtml(tools.filter(x => x !== fin), 'Train on the whole module')}</div>`;
  }

  const CHOPEN = {};   // the chapter opened on each part page, found again when coming back
  function subView(mid, sid) {
    const m = DATA[mid], mm = modMeta(mid); if (!m) return semView();
    const s = m.subs.find(x => x.id === sid); if (!s) return modHub(mid);
    const one = m.subs.length === 1, base = subLink(mid, sid), enc = encodeURIComponent;
    setNav('home');
    crumbs(one ? [C_S3, [s.title, base]] : [C_S3, cMod(mm), [s.title, base]]);
    const chs = m.chapters.filter(c => c.sub === sid), of = (l, f) => (l || []).filter(q => q.sub === sid && (!f || f(q)));
    const qs = of(m.q, q => q.cat !== 'other'), nOther = of(m.q, q => q.cat === 'other').length, gq = of(m.gq), cq = of(m.cq), tq = of(m.tq);
    const book = chs.some(c => (chDecks(mid, sid, c.id)[0] || {}).u === 'Page');   // History & Art: a booklet, no past paper
    const A = HOME.advance(mid), a = A.subs[sid] || { p: 0, l: [] }, rows = chs.map(c => A.ch[c.id] || { c, z: chState(mid, sid, c.id), p: 0, off: true });
    // the main button: the first chapter not finished, its course first, then its questions
    const nx = a.l.find(r => r.p < .99), unread = nx && !nx.seen && nx.z.sums.find(k => !((S.sum || {})[mid + '-' + sid + '-' + k] || {}).u);
    const go = nx ? `<a class="mp-go" href="${base}/${unread ? 'summary/' + enc(unread) : 'exam/' + enc(nx.c.id)}">${EFM2IC(unread ? 'book' : 'prof')}<span><b>${a.p ? 'Continue' : 'Start'} with ${esc(nx.c.id)}</b><small>${esc(nx.c.t)}</small></span></a>` : '';
    const ready = chs.filter(c => chReady(mid, sid, c.id) && !notFin(mid, c.id)), read = rows.filter(r => (r.z.all || r.seen) && !notFin(mid, r.c.id)).length, ncase = new Set(cq.map(q => q.case)).size, ntd = new Set(tq.map(q => q.src[0])).size;
    const done = l => { const t = qStats(l.filter(q => !notFin(mid, q.ch))); return [t.ans ? `${t.ans} of ${t.n} done` : `${t.n} questions`, t.ans / t.n]; };
    const D = [['summary', 'book', 'Course', ready.length ? (read ? `${read} of ${ready.length} chapters read` : `${ready.length} chapters`) : 'Being written', ready.length ? Math.min(1, read / ready.length) : 0]];
    if (qs.length || nOther || !book) D.push(['exam', 'prof', 'Prof exam questions', ...(qs.length ? done(qs) : [nOther ? nOther + ' from mock exams' : 'None found yet', 0])]);
    D.push(['practice', 'ai', 'AI questions', ...(gq.length ? done(gq) : ['Coming', 0])]);
    if (cq.length || !book) D.push(['cases', 'cases', 'Clinical cases', ...(cq.length ? [`${ncase} patient${ncase > 1 ? 's' : ''}, ${done(cq)[0]}`, done(cq)[1]] : ['Coming', 0])]);
    if (tq.length) D.push(['td', 'td', 'TD · clinical cases', `${ntd} tutorials, ${done(tq)[0]}`, done(tq)[1]]);
    const f = finSub(mid, sid), foc = FOC(mid) && FOC(mid).sub === sid ? FOC(mid) : null;
    const mk = one ? (mkRead()[mid] || {}).v : null;
    $('#app').innerHTML = `<div class="mp" style="--mc:${tc(s.color)}">${heroHtml({ color: s.color, icon: 's-' + sid, p: a.p, title: s.title, sub: `${esc(s.prof)}, exam ${fmtDate(mm.date)}`, more: mk != null ? `<a href="#/mark/${mid}">Predicted mark <b>${mk} / 20</b></a>` : '', go })}
      <nav class="drs n${D.length}" aria-label="${esc(s.title)}">${D.map(([h, k, t, n, p]) => `<a class="dr" href="${base}/${h}">${EFM2IC(k)}<b>${t}</b><small>${n}</small><span class="pt-b"><i style="width:${HOME.pc(p || 0)}%"></i></span></a>`).join('')}</nav>
      ${book && !qs.length && !nOther ? `<p class="small noexam">No past exam question on this part has been found yet: every question is written from the booklet.</p>` : ''}
      ${f ? `<a class="mp-f" href="#/mt/${f.id}">${EFM2IC('star')}<span><b>On the final</b><small>${esc(f.what)}. The ${f.chs.length} chapters with a star below.</small></span><span class="go">Train on them</span></a>` : ''}
      ${foc ? `<a class="mp-f" href="${base}/exam/priority">${EFM2IC('star')}<span><b>Work on these first</b><small>${esc(foc.what[0].toUpperCase() + foc.what.slice(1))}: the ${foc.ch.length} chapters with a star below. ${esc(foc.by[0].toUpperCase() + foc.by.slice(1))} said so, the professor has not confirmed it. The other chapters can still come.</small></span><span class="go">Train on them</span></a>` : ''}
      <section class="mp-s"><h2>Chapters</h2><p class="lead">Tap a chapter to open its course and its questions.</p><ul class="chg" id="chg"></ul>${rows.some(r => notFin(mid, r.c.id)) ? `<h3 class="chg-no">Not on the final</h3><p class="lead">Still here to read, but left out of the exams, the plan and the progress.</p><ul class="chg no" id="chgno"></ul>` : ''}</section>
      ${trainHtml(modTools(mid, sid), one ? 'Train on the whole module' : 'More training')}</div>`;
    const key = mid + '-' + sid, draw = () => {
      const tiles = l => l.map(r => {
        const c = r.c, w = HOME.pc(r.p), open = CHOPEN[key] === c.id, st = finOf(mid, c.id) ? 'On the final' : isFoc(mid, c.id) ? 'Priority' : '';
        let dr = '';
        if (open) {
          const l = HOME.doorsOf(mid, sid, c, r.z), mock = r.z.st.n ? 0 : of(m.q, q => q.ch === c.id).length;
          if (mock) l.push([base + '/exam/' + enc(c.id), 'prof', 'Mock questions', mock]);
          dr = `<li class="chd" id="chd"><div class="hd-d">${l.length ? HOME.doorsHtml(l) : 'Nothing in this chapter yet.'}</div></li>`;
        }
        return `<li class="${[st && 'fin', w === 100 && 'ok', r.weak && 'weak', open && 'open'].filter(Boolean).join(' ')}"><button type="button" data-cho="${esc(c.id)}" aria-expanded="${open}"${open ? ' aria-controls="chd"' : ''}><span class="chc">${esc(c.id)}</span>${st ? `<span class="chf" title="${st}">${EFM2IC('star')}<span class="vh">${st}</span></span>` : ''}<span class="chp">${w === 100 ? EFM2IC('check') + '<span class="vh">finished</span>' : w ? w + '%' : ''}</span><b>${esc(c.t)}</b>${r.weak ? '<small>Under half the points</small>' : ''}${offFin(mid, c.id) && !notFin(mid, c.id) ? '<small class="chn">Not on the final</small>' : ''}<i style="width:${w}%"></i></button></li>${dr}`;
      }).join('');
      $('#chg').innerHTML = tiles(rows.filter(r => !notFin(mid, r.c.id)));
      if ($('#chgno')) $('#chgno').innerHTML = tiles(rows.filter(r => notFin(mid, r.c.id)));
      document.querySelectorAll('[data-cho]').forEach(b => b.onclick = () => { const id = b.dataset.cho; CHOPEN[key] = CHOPEN[key] === id ? '' : id; draw(); const x = [...document.querySelectorAll('[data-cho]')].find(y => y.dataset.cho === id); if (x) x.focus({ preventScroll: true }); });
    };
    draw();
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
  /* the slides that answer a question, the best one first: [{d: deck, i: slide, p: the same slide with the answer framed in green}].
     From the pictures chosen for the question; else from "slide 23" in its note. slides/refs.js corrects the
     questions whose note counts the slides of another version, or names a slide of another lecture. */
  const SLREFS = window.EFM2_SLREFS || {}, TDDECKS = window.EFM2_TDDECKS || {};
  function slideRefs(q) {
    const own = chDecks(q.mod, q.sub, q.ch), im = q.img || {}, out = [];
    const byDir = dir => { const e = Object.entries(DECKS).find(([, x]) => x.d === dir); return e ? Object.assign({ id: e[0] }, e[1]) : TDDECKS[dir]; };
    const num = t => { const m = /\b(?:slides?|pages?)\s*(\d{1,3})/i.exec(t || ''); return m ? +m[1] : 0; };
    const add = (d, i, p) => { if (d && i >= 1 && i <= d.n && !out.some(x => x.d.d === d.d && x.i === i)) out.push({ d, i, p }); };
    if (SLREFS[q.id]) SLREFS[q.id].forEach(([dir, i, p]) => add(byDir(dir), i, p && '../' + p));
    else if ((im.sls || []).length) im.sls.forEach(x => {
      const m = /\bslides\/(td\/\d+-|[^/]+\/)(\d+)\.webp$/.exec(x.p);
      if (m) add(byDir(m[1].replace(/\/$/, '')), +m[2]); else add(own[0], num(x.cap));
    });
    else if (im.sl && own[0] && num([q.e, q.ref].join(' '))) add(own[0], num([q.e, q.ref].join(' ')), '../' + im.sl);
    else if (im.sl) {   // a lecture that is not on the site: only this slide of it
      const c = chSums(q.mod, q.sub, q.ch)[0], f = (window.EFM2_SUMSRC || {})[q.mod + '-' + q.sub + '-' + c];
      add({ d: im.sl, f: f ? f.f : 'Course slide', n: 1, nd: 1, one: num([q.e, q.ref].join(' ')) || '' }, 1, '../' + im.sl);
    } else add(own[0], num([q.e, q.ref].join(' ')));
    return out;
  }
  // after the answer: one small button, a number per slide
  function slideBtn(q) {
    const l = slideRefs(q); if (!l.length) return '';
    const word = d => d.td ? 'TD slide' : d.u || 'Slide', no = x => x.d.one != null ? x.d.one : x.i;
    return `<div class="slbtn" role="group" aria-label="The course on this question">${l.map((x, k) => {
      const w = word(x.d);
      return `<button type="button" data-ref="${k}" title="Open it next to the question" aria-label="${w} ${no(x)}">${k ? '' : IC.book}<span>${k && word(l[k - 1].d) === w ? '' : w + ' '}${no(x)}</span></button>`;
    }).join('')}</div>`;
  }
  const driveView = id => 'https://drive.google.com/file/d/' + id + '/view';
  const driveGet = id => 'https://drive.google.com/uc?export=download&id=' + id;
  // a slide-by-slide viewer: el gets the viewer; st = {k: deck index, i: slide} is kept by the caller.
  // Built once per deck; moving only swaps the picture when the next one is loaded (no blank frame, no jump),
  // and the buttons sit under the slide so they never hide its text. Tap the slide: full screen.
  function slideViewer(el, decks, st, onMove) {
    if (!decks.length) { el.innerHTML = '<p class="small">No slides for this chapter yet.</p>'; el.svGo = null; return; }
    st.k = Math.min(st.k || 0, decks.length - 1);
    const nm = x => x.f.replace(/\.(pdf|pptx)$/i, '');
    const url = (d, i) => st.m && st.m.d.d === d.d && st.m.i === i ? st.m.p : `slides/${d.d}${d.td ? '' : '/'}${i}.webp`;   // st.m: a slide shown with the answer framed
    const U = d => d.u || 'Slide';   // a booklet counts pages
    let img, stage, range, num, prevB, nextB, tok = 0, slow, off = null;
    const unbar = () => { if (off) off(); off = null; if (stage) stage.classList.remove('busy'); };
    const build = () => {
      const d = decks[st.k]; st.i = Math.max(1, Math.min(d.n, +st.i || 1));
      el.innerHTML = `<div class="sv">
        <div class="sv-top">${decks.length > 1 ? `<select class="sv-pick" aria-label="Lecture">${decks.map((x, k) => `<option value="${k}" ${k === st.k ? 'selected' : ''}>${esc(nm(x))}</option>`).join('')}</select>` : `<b class="sv-f" title="${esc(nm(d))}">${esc(nm(d))}</b>`}
          <span class="sp"></span>${d.nd ? '' : `<a class="sv-l" href="${driveView(d.id)}" target="_blank" rel="noopener">Open on Drive</a><a class="sv-l" href="${driveGet(d.id)}" target="_blank" rel="noopener">Download</a>`}</div>
        <div class="sv-stage" title="Tap to see the slide full screen"><img alt="" draggable="false"><span class="sv-msg" hidden></span></div>
        <div class="sv-bar"><button class="sv-b" type="button" data-sv="-1" aria-label="Previous slide">‹</button>
          <input type="range" min="1" max="${d.n}" value="${st.i}" aria-label="Go to ${U(d).toLowerCase()}"${d.n < 2 ? ' disabled' : ''}><span class="sv-n">${d.one != null ? `${U(d)} ${d.one}` : `${U(d)} <b>${st.i}</b> / ${d.n}`}</span>
          <button class="sv-b" type="button" data-sv="1" aria-label="Next slide">›</button><button class="sv-b sv-fs" type="button" aria-label="Full screen">⤢</button></div></div>`;
      img = el.querySelector('.sv-stage img'); stage = el.querySelector('.sv-stage'); range = el.querySelector('input[type=range]');
      num = el.querySelector('.sv-n b') || {}; prevB = el.querySelector('[data-sv="-1"]'); nextB = el.querySelector('[data-sv="1"]');
      prevB.onclick = () => go(st.i - 1); nextB.onclick = () => go(st.i + 1);
      el.querySelector('.sv-fs').onclick = () => full();
      range.oninput = () => { num.textContent = range.value; };
      range.onchange = () => go(+range.value);
      const pk = el.querySelector('.sv-pick'); if (pk) pk.onchange = () => { st.k = +pk.value; st.i = 1; build(); onMove && onMove(); };
      swipe(stage, dx => go(st.i + (dx < 0 ? 1 : -1)), () => full());
      show();
    };
    const show = () => {
      const d = decks[st.k], my = ++tok, src = url(d, st.i);
      range.value = st.i; num.textContent = st.i; prevB.disabled = st.i <= 1; nextB.disabled = st.i >= d.n;
      const msg = stage.querySelector('.sv-msg');
      clearTimeout(slow); unbar();
      const good = () => { clearTimeout(slow); unbar(); img.src = src; img.alt = `${U(d)} ${st.i} of ${nm(d)}`; msg.hidden = true; if (FS && FS.owner === el) FS.draw(); };
      // a slide that fails is tried again by itself (a short network blip), then a button tries once more
      let tries = 0, rec;
      const busy = () => { unbar(); const l = [stage].concat(FS && FS.owner === el ? [FS.o.querySelector('.svfs-img')] : []).map(x => LOAD.mini(x, () => rec.p, U(d) + ' ' + st.i)); off = () => l.forEach(f => f()); stage.classList.add('busy'); };
      const load = () => {
        rec = LOAD.img(src);
        if (rec.ok) return good();
        rec.done.then(() => { if (my === tok) good(); }, () => {
          if (my !== tok) return;
          if (++tries < 3) { setTimeout(() => { if (my === tok) load(); }, 700 * tries); return; }
          clearTimeout(slow); unbar(); msg.hidden = false;
          msg.innerHTML = 'This slide did not load. <button class="sv-retry" type="button">Try again</button>';
          msg.querySelector('.sv-retry').onclick = ev => { ev.stopPropagation(); msg.hidden = true; tries = 0; load(); busy(); };
        });
      };
      slow = setTimeout(() => { if (my === tok) busy(); }, 180);
      load();
      for (const j of [st.i + 1, st.i - 1]) if (j >= 1 && j <= d.n) LOAD.img(url(d, j));   // the next and the previous are ready before the tap
      if (FS && FS.owner === el) FS.draw();
    };
    const go = i => { const d = decks[st.k]; i = Math.max(1, Math.min(d.n, i)); if (i === st.i) return; st.i = i; show(); onMove && onMove(); };
    // full screen: the slide as big as the screen, pinch to zoom on phones
    const full = () => {
      closeFull();
      const o = document.createElement('div'); o.className = 'svfs'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Slide full screen');
      o.innerHTML = `<div class="svfs-top"><span class="svfs-n"></span><span class="sp"></span><button class="svfs-x" type="button" aria-label="Close">✕</button></div>
        <div class="svfs-img"><img alt="" draggable="false"></div>
        <div class="svfs-bar"><button class="sv-b" type="button" data-f="-1" aria-label="Previous slide">‹</button><button class="sv-b" type="button" data-f="1" aria-label="Next slide">›</button></div>`;
      document.body.appendChild(o); document.body.classList.add('fs-open');
      FS = { owner: el, o, draw: () => { const d = decks[st.k]; if (LOAD.img(url(d, st.i)).ok) o.querySelector('img').src = url(d, st.i); o.querySelector('.svfs-n').textContent = d.one != null ? `${U(d)} ${d.one}` : `${U(d)} ${st.i} / ${d.n}`;
        o.querySelector('[data-f="-1"]').disabled = st.i <= 1; o.querySelector('[data-f="1"]').disabled = st.i >= d.n; } };
      o.querySelector('.svfs-x').onclick = closeFull;
      o.querySelector('[data-f="-1"]').onclick = () => go(st.i - 1); o.querySelector('[data-f="1"]').onclick = () => go(st.i + 1);
      swipe(o.querySelector('.svfs-img'), dx => go(st.i + (dx < 0 ? 1 : -1)));
      FS.draw(); o.querySelector('.svfs-x').focus();
    };
    el.tabIndex = 0;
    el.onkeydown = e => { if (e.target.tagName === 'SELECT') return; if (e.key === 'ArrowRight') { go(st.i + 1); e.preventDefault(); e.stopPropagation(); } else if (e.key === 'ArrowLeft') { go(st.i - 1); e.preventDefault(); e.stopPropagation(); } };
    // go to slide i of deck k (the deck shown when left out); m: the slide to show with the answer framed
    el.svGo = (i, k, m) => {
      const was = url(decks[st.k], st.i); if (m !== undefined) st.m = m;
      if (k != null && k !== st.k) { st.k = k; st.i = i; build(); return; }
      const d = decks[st.k]; st.i = Math.max(1, Math.min(d.n, i)); if (url(d, st.i) !== was) show();
    };
    build();
  }
  // a horizontal swipe turns the slide; a tap without moving calls onTap (one finger only: two fingers = zoom)
  function swipe(node, onSwipe, onTap) {
    let x0 = null, y0 = 0, multi = false;
    node.addEventListener('touchstart', e => { multi = e.touches.length > 1; if (multi) { x0 = null; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    node.addEventListener('touchend', e => {
      if (x0 == null || multi) { x0 = null; return; }
      const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy)) { onSwipe(dx); e.preventDefault(); }
    });
    if (onTap) node.addEventListener('click', () => onTap());
  }
  let FS = null;
  function closeFull() { const b = FS && FS.back; if (FS) { FS.o.remove(); FS = null; } document.body.classList.remove('fs-open'); if (b && b.isConnected) b.focus({ preventScroll: true }); }
  // one slide of a chapter, full screen over the page (Quick fire answers)
  function openSlide(mid, sid, ch, i) {
    const l = chDecks(mid, sid, ch), back = document.activeElement; if (!l.length) return;
    const el = document.createElement('div'); slideViewer(el, l, { k: 0, i }); el.querySelector('.sv-fs').click(); if (FS) FS.back = back;
  }
  document.addEventListener('keydown', e => {
    if (!FS) return;
    if (e.key === 'Escape') { closeFull(); e.preventDefault(); e.stopPropagation(); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const b = FS.o.querySelector(`[data-f="${e.key === 'ArrowRight' ? 1 : -1}"]`); if (b && !b.disabled) b.click(); e.preventDefault(); e.stopPropagation(); }
  }, true);
  /* ---------- video lessons, played inside the site (videos.js): our video of the chapter (v.clip), on our YouTube channel (v.id too) or a file of clips/; else a YouTube lesson of someone else ---------- */
  const VIDS = window.EFM2_VIDS || {}, SOON = window.EFM2_SOON || {};
  function chVids(mid, sid, ch) { return VIDS[mid + '-' + sid + '-' + ch] || []; }
  // youtube-nocookie: no YouTube cookie until the student presses play; enablejsapi lets the site pause it
  const ytSrc = (id, go) => 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?' + (go ? 'autoplay=1&' : '') + 'rel=0&playsinline=1&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
  function ytPause(el) { const f = el && el.querySelector('iframe'), own = el && el.querySelector('.vframe video'); if (own) own.pause(); try { if (f) f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), '*'); } catch (e) {} }
  // our YouTube channel (SAM, 31 Dec 2026): our videos live there, not on the site (SAM: they took too much room). No number written: new ones are added every few days
  const YT = 'https://www.youtube.com/@EFMMedecine';
  const ytLine = () => `<p class="ytl">More videos on <a href="${YT}" target="_blank" rel="noopener">our YouTube channel</a>.</p>`;
  const ytCard = () => `<a class="ytc" href="${YT}" target="_blank" rel="noopener"><span class="ytc-i">${EFM2IC('play')}</span><span class="ytc-t"><b>Our YouTube channel, Happy Organs</b><span>The videos of Anatomy 3, Vital Functions, First Aid, Physiology 2, Semiology 1 and Clinical Biochemistry come from there. You can watch them here or on YouTube. New ones are added as soon as they are ready.</span></span><span class="ytc-g">Open YouTube</span></a>`;
  const ytLink = (id, t) => `<a href="https://www.youtube.com/watch?v=${encodeURIComponent(id)}" target="_blank" rel="noopener">${t}</a>`;
  // one player: the frame, the parts when the lesson has more than one video, its title and channel
  function vidPlayer(el, vids, k) {
    k = Math.max(0, Math.min(k || 0, vids.length - 1)); const v = vids[k];
    el.innerHTML = `<div class="vplay"><div class="vframe">${v.clip && v.id ? `<img class="vpos" src="clips/${esc(v.clip)}.webp?v=${v.v}" alt=""><button type="button" class="vgo" aria-label="Play the video: ${esc(v.t)}">${EFM2IC('play')}<span>Play · ${v.min} min</span></button>` : v.clip ? `<video src="clips/${esc(v.clip)}.mp4?v=${v.v}" poster="clips/${esc(v.clip)}.webp?v=${v.v}" controls playsinline preload="metadata" aria-label="${esc(v.t)}"></video><button type="button" class="vgo" aria-label="Play the video: ${esc(v.t)}">${EFM2IC('play')}<span>Play · ${v.min} min</span></button>` : `<iframe src="${ytSrc(v.id)}" title="${esc(v.t)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`}</div>
      ${vids.length > 1 ? `<div class="vparts">${vids.map((x, j) => `<button class="vpart ${j === k ? 'on' : ''}" data-vk="${j}" title="${esc(x.t)}">Part ${j + 1}</button>`).join('')}</div>` : ''}
      <p class="vt"><b>${esc(v.t)}</b><span>${v.clip ? `Video of the whole chapter · ${v.min} min${v.id ? ' · ' + ytLink(v.id, 'Watch on YouTube') : ''}` : `${esc(v.by)}${v.min ? ' · ' + v.min + ' min' : ''} · ${ytLink(v.id, 'Open on YouTube')}`}</span></p>${ytLine()}</div>`;
    el.querySelectorAll('[data-vk]').forEach(b => b.onclick = () => vidPlayer(el, vids, +b.dataset.vk));
    const own = el.querySelector('video'), go = el.querySelector('.vgo');
    if (own) { own.onplay = () => { go.hidden = true; }; go.onclick = () => { own.play().catch(() => { }); own.focus({ preventScroll: true }); }; }
    // our YouTube video: only its picture until the tap, nothing is asked from YouTube before
    else if (go) go.onclick = () => { const f = document.createElement('iframe'); f.title = v.t; f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.dataset.own = '1'; f.src = ytSrc(v.id, true); el.querySelector('.vframe').replaceChildren(f); f.focus({ preventScroll: true }); };
  }
  // our short videos of a module or of one part, one line each (the parts N2a, N2b, N2c share one)
  function clipsOf(mid, sid) {
    const l = [];
    for (const c of (DATA[mid] || { chapters: [] }).chapters) { if (sid && c.sub !== sid) continue; const v = chVids(mid, c.sub, c.id)[0]; if (v && v.clip && !l.some(x => x.v.clip === v.clip)) l.push({ v, c, sid: c.sub }); }
    return l;
  }
  // the videos being made, for the chapters of a part: their titles, once each
  const soonOf = (mid, sid) => [...new Set((DATA[mid] || { chapters: [] }).chapters.filter(c => c.sub === sid).map(c => SOON[mid + '-' + sid + '-' + c.id]).filter(Boolean))];
  const vidHref = (mid, sid, ch) => `#/videos/${mid}/${sid}/${encodeURIComponent(ch)}`;
  /* the page of the short videos (SAM, 24 Dec 2026: the videos were at the bottom of the chapters, nobody found them):
     #/videos/<module>[/<part>[/<chapter>]]. With a chapter: its video on top, then all the others as pictures. */
  function vidsView(mid, sid, ch) {
    if (!DATA[mid] || !clipsOf(mid).length) { const f = MODS.find(x => DATA[x.id] && clipsOf(x.id).length); if (!f) return home(); mid = f.id; sid = ch = ''; }
    const m = DATA[mid], mm = modMeta(mid), all = clipsOf(mid);
    if (sid && !all.some(x => x.sid === sid) && !soonOf(mid, sid).length) sid = ch = '';
    const want = ch && chVids(mid, sid, ch)[0], i = want ? all.findIndex(x => x.v.clip === want.clip) : -1, cur = all[i];
    setNav('home'); crumbs([C_S3, cMod(mm), ['Videos', '#/videos/' + mid]].concat(cur ? [[cur.v.t, '#']] : []));
    const card = x => `<li><a class="vc${x === cur ? ' on' : ''}${x.v.id ? ' ytv' : ''}" href="${vidHref(mid, x.sid, x.c.id)}"${x === cur ? ' aria-current="true"' : ''}><span class="vc-p"><img src="clips/${esc(x.v.clip)}.webp?v=${x.v.v}" alt="" loading="lazy" width="1280" height="720"><span class="vc-g">${EFM2IC('play')}</span><small>${x.v.min} min</small></span><b>${esc(x.v.t)}</b></a></li>`;
    const subs = m.subs.filter(s => (all.some(x => x.sid === s.id) || soonOf(mid, s.id).length) && (cur || !sid || s.id === sid));
    let h = `<div class="vds" style="--mc:${tc(mm.color)}">`;
    if (cur) {
      const base = subLink(mid, sid), sm = chSums(mid, sid, ch), q = m.q.some(x => x.ch === ch && x.cat !== 'other'), nx = all[i + 1];
      h += `<h1 class="vh">${esc(cur.v.t)}</h1><div id="vbig"></div><nav class="vlk" aria-label="After the video">${sm.length ? `<a class="btn ghost" href="${base}/summary/${encodeURIComponent(sm[0])}">Read the course</a>` : ''}${q ? `<a class="btn ghost" href="${base}/exam/${encodeURIComponent(ch)}">Prof questions</a>` : ''}${nx ? `<a class="btn" href="${vidHref(mid, nx.sid, nx.c.id)}">Next video: ${esc(nx.v.t)}</a>` : ''}</nav>`;
    } else h += `<header class="phead" style="--mc:${tc(mm.color)}"><p class="when">${esc(mm.title)}, exam ${fmtDate(mm.date)}</p><h1>Videos</h1><p>One video for each big chapter, 3 to 8 minutes, part by part. Tap a picture to watch.</p></header>${ytCard()}`;
    h += subs.map(s => { const l = all.filter(x => x.sid === s.id), w = soonOf(mid, s.id); return `<section class="mp-s" style="--mc:${tc(s.color)}"><h2>${esc(s.title)} <small>${l.length ? l.length + ' video' + (l.length > 1 ? 's' : '') : 'coming soon'}</small></h2>${l.length ? `<ul class="vcs">${l.map(card).join('')}</ul>` : ''}${w.length ? `<p class="vsn"><b>Coming soon on YouTube:</b> ${w.map(esc).join(' · ')}</p>` : ''}</section>`; }).join('') + '</div>';
    $('#app').innerHTML = h;
    if (cur) { vidPlayer($('#vbig'), [cur.v], 0); const vb = $('#vbig video'); if (vb) vb.play().catch(() => { }); else if (!navigator.userActivation || navigator.userActivation.hasBeenActive) $('#vbig .vgo').click(); }   // the tap on the picture is the go; a browser that refuses shows the big button
  }
  // the course next to the questions: a panel that stays open from one question to the next.
  // SESS.course: 's' = the lecture slides, 'v' = the video lesson, false = closed (true, in older sessions, = 's')
  let PANEL = null, VP = null;   // PANEL: the slides shown; VP: the video lesson playing
  const paneOf = () => SESS && (SESS.course === true ? 's' : SESS.course) || false;
  function panelBtns() { const c = paneOf(), b1 = $('[data-course]'), b2 = $('[data-vid]'); if (b1) b1.classList.toggle('on', c === 's'); if (b2) b2.classList.toggle('on', c === 'v'); }
  function coursePanel(q, open) {
    if (open === true) open = 's';
    const m = DATA[q.mod], key = q.mod + '-' + q.sub + '-' + q.ch, c = chapter(m, q.ch);
    // once answered: also the slides of the TD or of another lecture, and the answer framed on its slide
    const own = chDecks(q.mod, q.sub, q.ch), vids = chVids(q.mod, q.sub, q.ch), refs = slideRefs(q), done = SESS && (SESS.done || (SESS.chk || {})[q.id]);
    const decks = own.slice(); if (done) refs.forEach(x => { if (!decks.some(d => d.d === x.d.d)) decks.push(x.d); });
    let a = document.getElementById('course');
    // a video goes on playing over a chapter that has none (mixed sessions)
    const can = open === 's' ? decks.length : open === 'v' ? vids.length || (VP && a) : 0;
    if (!can) { if (a) a.remove(); PANEL = null; VP = null; document.body.classList.remove('with-course'); closeFull(); return; }
    if (!a) {
      a = document.createElement('aside'); a.id = 'course'; a.className = 'course'; PANEL = null; VP = null;
      a.innerHTML = `<div class="course-h"><b class="ctl"></b><span class="sp"></span><span class="ctabs"></span><button class="btn ghost" data-close="1" aria-label="Close the panel">✕</button></div><div class="course-b"></div><div class="vid-b"><p class="vnote" hidden></p><div class="vbox"></div></div>`;
      document.body.appendChild(a);
    }
    document.body.classList.add('with-course');
    a.dataset.pane = open;
    a.querySelector('[data-close]').onclick = () => { ytPause(a); SESS.course = false; saveSess(); coursePanel(q, false); panelBtns(); };
    const tabs = a.querySelector('.ctabs'), both = decks.length && (vids.length || VP);
    tabs.innerHTML = both ? `<button class="ctab ${open === 's' ? 'on' : ''}" data-pane="s">Slides</button><button class="ctab ${open === 'v' ? 'on' : ''}" data-pane="v">Video</button>` : '';
    tabs.querySelectorAll('[data-pane]').forEach(b => b.onclick = () => { if (b.dataset.pane === paneOf()) return; SESS.course = b.dataset.pane; saveSess(); coursePanel(q, SESS.course); panelBtns(); });
    const sb = a.querySelector('.course-b'), vb = a.querySelector('.vid-b');
    if (open === 's') {
      ytPause(vb);
      a.querySelector('.ctl').textContent = `Course · ${c.id} ${c.t}`;
      const at = refs.map(x => ({ k: decks.findIndex(d => d.d === x.d.d), i: x.i })).find(x => x.k >= 0 && x.k < own.length) || null, m = done && refs.find(x => x.p) || null;
      const list = decks.map(d => d.d).join(), same = PANEL && PANEL.key === key && sb.firstChild;
      if (!same || PANEL.list !== list) {
        // the same chapter with one more deck, or one less: the slide being read stays
        const old = same && PANEL.st.k < decks.length && (PANEL.qid === q.id || !at) ? PANEL.st : null;
        PANEL = { key, list, qid: q.id, st: Object.assign(old ? { k: old.k, i: old.i } : at ? { k: at.k, i: at.i } : { k: 0, i: 1 }, { m }) };
        slideViewer(sb, decks, PANEL.st);
      } else {
        // a new question of the same chapter: go to its slide when it has one
        const mv = PANEL.qid !== q.id && at; PANEL.qid = q.id;
        sb.svGo(mv ? at.i : PANEL.st.i, mv ? at.k : null, m);
      }
    } else {
      const box = vb.querySelector('.vbox'), note = vb.querySelector('.vnote');
      const play = () => { VP = { key, label: `${c.id} ${c.t}` }; vidPlayer(box, vids, 0); note.hidden = true; a.querySelector('.ctl').textContent = 'Video · ' + VP.label; };
      if (!VP) play();
      a.querySelector('.ctl').textContent = 'Video · ' + VP.label;
      // another chapter: the lesson goes on, and the panel offers the lesson of this question's chapter
      if (VP.key !== key && vids.length) {
        note.hidden = false;
        note.innerHTML = `This question is on <b>${esc(c.id)} ${esc(c.t)}</b>. <button class="mini" data-vnow>Watch its video</button>`;
        note.querySelector('[data-vnow]').onclick = play;
      } else note.hidden = true;
    }
    panelSize();
  }
  function closeCourse() { const a = document.getElementById('course'); if (a) { ytPause(a); a.remove(); } PANEL = null; VP = null; document.body.classList.remove('with-course'); closeFull(); panelSize(); }
  // the page keeps room under the questions for the panel at the bottom of phones and tablets
  function panelSize() {
    const a = document.getElementById('course');
    const nav = document.querySelector('.nav');   // taller on iPhones with a home bar: the sheet sits right above it
    if (nav) document.body.style.setProperty('--navh', nav.offsetHeight + 'px');
    requestAnimationFrame(() => document.body.style.setProperty('--cph', (a ? a.offsetHeight : 0) + 'px'));
  }
  window.addEventListener('resize', panelSize);
  function gotoSlide(x) { const b = document.querySelector('#course .course-b'), k = PANEL ? PANEL.list.split(',').indexOf(x.d.d) : -1; if (b && b.svGo && k >= 0) b.svGo(x.i, k); }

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
  // the prof's lecture file behind each summary chapter (sum/src.js): {f: file, u: Drive link, s: slides, n: note}
  const SUMSRC = window.EFM2_SUMSRC || {};
  function srcLine(mid, sid, keys, withFile) {
    const l = keys.map(k => SUMSRC[mid + '-' + sid + '-' + k]).filter(Boolean); if (!l.length) return '';
    const e = l[0], sl = l.length === 1 && e.s ? (e.pg ? 'pages ' : 'slides ') + e.s : '';
    if (!withFile) return sl ? `<small class="pdf">${esc(sl)}</small>` : '';
    return `<small class="pdf"><b>${IC.pdf}${esc(e.f)}</b>${sl ? ' · ' + esc(sl) : ''}${e.n ? ' · ' + esc(e.n) : ''}</small>`;
  }
  // its pictures: the sharper copy when there is one (sum/img/hd.js: name -> how many times denser; data-d tells figs.js the size to show)
  const HD = window.EFM2_HD || {};
  const sharp = x => typeof x === 'string' ? x.replace(/\b(src|href)="sum\/img\/([^"]+)\.(\w+)"/g, (a, k, n, e) => { const d = HD[n + '.' + e]; return d ? `${k}="sum/img/hd/${n}.webp"${k === 'src' ? ` data-d="${d}"` : ''}` : a; })
    : Array.isArray(x) ? x.map(sharp) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, sharp(v)])) : x;
  function sumAdd(d) { SUMDATA[d.mod + '-' + d.sub + '-' + d.code] = sharp(d); }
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
    let h = `<header class="phead sub" style="--mc:${tc(s.color)}"><p class="when">${esc(mm.title)} · exam ${fmtDate(mm.date)}</p><h1>Course summary</h1><p>${esc(s.title)}, ${esc(s.prof)}. ${done ? `${done} of ${chs.length} chapters ready.` : 'Being written.'}</p></header>${finBox(mid, s.id, 'summary')}<ul class="chl sumlist">`;
    const mark = k => { const st = (S.sum || {})[mid + '-' + s.id + '-' + k] || {}; return st.r ? 'recalled ✓' : st.u ? 'understood ✓' : 'read it'; };
    for (const c of chs) {
      const l = chSums(mid, s.id, c.id), parts = l.length && !(l.length === 1 && l[0] === c.id);
      const ok = l.length > 0, href = k => `${subLink(mid, s.id)}/summary/${encodeURIComponent(k)}`;
      // the lecture file next to the chapter name; parts of one lecture show the file once, then their slides
      const one = new Set(l.map(k => (SUMSRC[mid + '-' + s.id + '-' + k] || {}).f)).size === 1;
      const fc = finOf(mid, c.id) ? ' fin' : '';
      const row = `<span class="code">${esc(c.id)}</span><span class="t">${esc(c.t)}${finB(mid, c.id)}${ok && (!parts || one) ? srcLine(mid, s.id, l, true) : ''}</span><span class="n">${!ok ? 'soon' : parts ? l.length + ' parts' : mark(c.id)}</span>`;
      h += ok ? `<li style="--cc:${tc(s.color)}"${parts || fc ? ` class="${((parts ? 'haspt' : '') + fc).trim()}"` : ''}><a href="${href(l[0])}">${row}</a></li>` : `<li class="off${fc}" style="--cc:${tc(s.color)}"><div>${row}</div></li>`;
      if (parts) l.forEach(k => { h += `<li class="pt${fc}" style="--cc:${tc(s.color)}"><a href="${href(k)}"><span class="code">${esc(k)}</span><span class="t">${esc(SUMPARTS[mid + '-' + s.id][k][1])}${srcLine(mid, s.id, [k], !one)}</span><span class="n">${mark(k)}</span></a></li>`; });
    }
    $('#app').innerHTML = h + '</ul>';
  }
  // the lines of Essentials (essential.js); without them the chapter still opens, only without the switch
  const _ess = {}, loadEss = mid => _ess[mid] || (_ess[mid] = loadScript('essential/' + mid + '.js').catch(() => { _ess[mid] = null; }));
  function sumView(mid, sid, code) {
    const m = DATA[mid], mm = modMeta(mid); if (!m) return semView();
    const s = m.subs.find(x => x.id === sid); if (!s || !hasSum(mid, sid, code)) return sumIndex(mid, sid);
    setNav('home');
    const base = subLink(mid, sid);
    const pre = m.subs.length > 1 ? [C_S3, cMod(mm), [s.title, base]] : [C_S3, [s.title, base]];
    crumbs(pre.concat([['Summary', base + '/summary'], [code, '#']]));
    $('#app').innerHTML = LOAD.html('Opening ' + esc(sumTitle(mid, sid, code)));
    const tok = location.hash, here = () => location.hash === tok;   // on a slow Wi-Fi another page may be open when the chapter comes
    LOAD.wait(Promise.all([loadSum(mid, sid, code), mid === PICMOD ? loadPics().catch(() => { }) : 0, loadEss(mid)])).then(([d]) => { if (here()) d ? renderSum(m, s, d, base) : sumIndex(mid, sid); }).catch(e => {
      if (!here()) return; console.warn('EFM2: chapter not opened', e);
      $('#app').innerHTML = '<div class="soonbox"><div><b>This chapter did not load.</b><p>Check your connection, then try again.</p><p><button class="btn go" type="button">Try again</button></p></div></div>';
      $('#app .btn').onclick = () => sumView(mid, sid, code);
    });
  }
  function renderSum(m, s, d, base) {
    const key = d.mod + '-' + d.sub + '-' + d.code;
    const cid = d.ch || d.code;                     // the site chapter (a part like E3 belongs to chapter E)
    const cq = m.q.filter(q => q.ch === cid && q.cat !== 'other'), cs = qStats(cq);
    const units = sumUnits(d.mod, d.sub, m.chapters.filter(c => c.sub === s.id)), i = units.findIndex(c => c.id === d.code), nx = units[i + 1], pv = i > 0 ? units[i - 1] : null;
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
    const svids = chVids(d.mod, d.sub, cid);
    const book = sdecks.length && sdecks[0].u === 'Page';   // History and Art: the prof's booklet, page by page
    const pics = picsOf(key);
    const clip = !!(svids[0] && svids[0].clip);   // our short video opens the chapter; a YouTube lesson stays after the explanations
    const parts = [...(clip ? [['w', 'Video']] : []), ['k', 'Key signs'], ['u', 'Understand'], ['p', 'Describe'], ...(clip ? [] : [['w', 'Video']]), ['v', book ? 'Booklet' : 'Slides'], ['x', 'Exam radar'], ['s', 'Summary'], ['m', 'Mix-ups'], ['c', 'Flashcards'], ['t', 'Test']].filter(x => (x[0] !== 'k' || SIGN.has(d.mod, d.sub + '-' + d.code)) && (x[0] !== 'm' || CONF.has(d.mod, d.sub + '-' + d.code)) && (x[0] !== 'p' || pics.length) && (x[0] !== 'v' || sdecks.length) && (x[0] !== 'w' || svids.length) && (x[0] !== 'x' || !book || radar.length || cq.length));
    const vsec = svids.length ? `<section id="w" class="part${clip ? ' own' : ''}"><h2 class="ph${clip ? ' vh' : ''}">${clip ? `The chapter in ${svids[0].min} minutes` : 'Video lesson'}</h2>${clip ? '' : `<p class="lead">A teacher explains ${d.ch ? 'chapter ' + esc(cid) : 'this chapter'} in English${svids.length > 1 ? ', in ' + svids.length + ' parts' : ''}. The video is not from your prof: when it and the slides differ, the slides win. You can also play it next to the questions with the Video button.</p>`}<div id="vview"></div>${clip ? `<p class="vall"><a href="#/videos/${d.mod}">All the videos</a></p>` : ''}</section>` : '';
    let h = `<article class="sum" style="--ac:${tc(s.color)}">
      <header class="shead"><span class="badge">${esc(d.code)}</span><div class="shead-t">${favBtn('s:' + key, 'Star this chapter')}${finOf(d.mod, cid) ? `<p class="finl">${FINB}<span>This chapter is on the final, ${fmtDate(modMeta(d.mod).date)}.</span> <a href="#/mt/${finOf(d.mod, cid).id}">Train on the final chapters</a></p>` : offFin(d.mod, cid) ? `<p class="finl">${NOFB}<span>This chapter will not be asked, ${fmtDate(modMeta(d.mod).date)}. It stays here to be read.</span></p>` : isFoc(d.mod, cid) ? `<p class="finl">${FOCB}<span>To work on first for the final, ${fmtDate(modMeta(d.mod).date)}, says ${esc(FOC(d.mod).by)}. Not confirmed by the professor.</span></p>` : ''}<h1>${d.title}</h1>
        <p class="src">Source: ${d.src.url ? `<a href="${esc(d.src.url)}" target="_blank" rel="noopener">${esc(d.src.file)}</a>` : esc(d.src.file)}${d.src.pages ? `, pages ${esc(d.src.pages)}` : d.src.slides ? `, ${d.src.slides} slides` : ''}${d.src.note ? ` (${esc(d.src.note)})` : ''}</p>
        ${d.sub_t ? `<p class="subt">${d.sub_t}</p>` : ''}
        <p class="tags">${(d.tags || []).map(tag).join('')}</p></div></header>
      <nav class="snav" aria-label="Parts of the chapter">${parts.map(([id, t], k) => `<a href="#${id}" data-j="${id}"><i>${k + 1}</i> ${t}</a>`).join('')}</nav>
      ${clip ? vsec : SOON[key] ? `<p class="vsn"><b>Video coming soon on YouTube:</b> ${esc(SOON[key])}</p>` : ''}
      ${SIGN.has(d.mod, d.sub + '-' + d.code) ? `<section id="k" class="part"><h2 class="ph">Key signs</h2><p class="lead">In yellow, what tells you the answer at once: learn it by heart. <a href="#/signs/${d.mod}/${d.sub}">All the key signs of this part</a></p><div id="kbox"></div></section>` : ''}
      <section id="u" class="part"><h2 class="ph">Understand it</h2>
        <div class="where">${d.where}</div>
        <div class="figs">${d.figs.map((f, k) => `<figure class="fcard" data-f="${k}">${f}</figure>`).join('')}</div>
        ${slides.length ? `<h3 class="lb">From the course slides</h3><div class="slides">${slides.map(x => `<figure><img ${sharp(`src="${esc(x.img)}"`)} alt="" loading="lazy"><figcaption>${x.cap}</figcaption></figure>`).join('')}</div>` : ''}
        ${(d.chain || []).length ? `<div class="chain"><p class="ct">${d.chain_t}</p><ol>${d.chain.map((c, k) => `<li style="--k:${k}"><span>${c}</span></li>`).join('')}</ol></div>` : ''}
        ${d.story.length ? '<h3 class="lb">The story, one idea at a time</h3>' : ''}
        <div class="story">${d.story.map(([t, x], k) => `<div class="stp"><span class="sn">${k + 1}</span><h4>${t}</h4><p>${x}</p></div>`).join('')}</div>
        ${d.picture || d.cya.length ? `<div class="duo${d.picture && d.cya.length ? '' : ' one'}">${d.picture ? `<div class="pic"><h3 class="lb">Picture it</h3><p>${d.picture}</p></div>` : ''}
          ${d.cya.length ? `<div class="cya"><h3 class="lb">Can you answer?</h3><ol>${d.cya.map(q => `<li>${q}</li>`).join('')}</ol><p class="small">The answers are in the summary below.</p></div>` : ''}</div>` : ''}
        ${(d.prof_said || []).length ? `<div class="prof"><h3 class="lb">${book ? 'In the booklet, the prof stressed' : 'On the slides, the prof stressed'}</h3><ul>${d.prof_said.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}
        <button class="pass ${st.u ? 'on' : ''}" data-pass="u">${st.u ? '✓ Understood' : 'I understood this chapter'}</button>
      </section>
      ${pics.length ? `<section id="p" class="part"><h2 class="ph">Describe the picture</h2><p class="lead">${pics.length > 1 ? pics.length + ' real pictures' : 'One real picture'} of this chapter. Describe aloud what you see, in the order given, then open the answer.</p><div id="pbox"></div></section>` : ''}
      ${clip ? '' : vsec}
      ${sdecks.length ? `<section id="v" class="part"><h2 class="ph">${book ? 'Course booklet' : 'Course slides'}</h2><p class="lead">${book ? "The prof's booklet, page by page, opened at this chapter. Use the arrows, swipe, or the slider." : "The prof's lecture, slide by slide. Use the arrows, swipe, or the slider." + (sdecks.every(x => x.nd) ? '' : ' You can also open it on Drive or download it.')}</p><div id="sview"></div></section>` : ''}
      ${book && !radar.length && !cq.length ? '' : `<section id="x" class="part"><h2 class="ph">Exam radar</h2>
        <p class="lead">What the profs' papers asked on this chapter, most asked first. The bar is the number of past questions on that point.</p>
        ${rsorted.length ? `<ol class="radar">${rsorted.map(r => `<li class="${r.n ? '' : 'nn'}"><span class="rb" style="--w:${r.n ? Math.max(8, Math.round(100 * r.n / rmax)) : 0}%"><b>${r.n ? r.n + '×' : esc(r.tag || 'new')}</b></span><div><p>${r.t}</p>${r.s ? `<span class="rs">${esc(r.s)}</span>` : ''}</div></li>`).join('')}</ol>` : '<p class="small">No hot list for this chapter.</p>'}
        <div class="papers"><b>${cq.length ? `${cq.length} prof exam question${cq.length > 1 ? 's' : ''} on ${d.ch ? 'chapter ' : ''}${esc(cid)}` : 'No prof question on this chapter in the papers we have yet'}</b>
          ${plist.length ? `<p>${plist.map(([p, n]) => `<span class="pp">${esc(p)} <i>${n}</i></span>`).join('')}</p>` : ''}
          ${cq.length ? `<a class="mini" href="${base}/exam/${encodeURIComponent(cid)}">Practise them</a>` : ''}</div>
      </section>`}
      <section id="s" class="part"><h2 class="ph">Summary</h2>
        ${d.goal ? `<p class="goal"><b>After this summary you can</b> ${d.goal}</p>` : ''}
        ${d.hot ? `<div class="hot"><h3 class="lb">Exam hot list</h3><ol>${d.hot.map(x => `<li>${x}</li>`).join('')}</ol></div>` : ''}
        ${keyBox(d.mod, d.sub, d.code)}
        <div class="rbar"><label class="sw"><input type="checkbox" id="recall"><span></span>Recall mode</label><span class="small">Hides the answers: say them aloud from the questions on the left, then tap to check.</span></div>
        <div class="secs">${d.secs.map(x => `<section class="sec"><div class="cue"><span class="num">${x.n}</span>${(x.cue || []).map(q => `<p class="q">${q}</p>`).join('')}${(x.tags || []).map(tag).join('')}</div>
          <div class="bd"><h3>${x.title}</h3>${x.key ? `<p class="key">${x.key}</p>` : ''}<div class="body">${x.body}</div><button class="rev">Tap to check your answer</button></div></section>`).join('')}</div>
        ${(d.extra || []).map(x => `<div class="extra">${x}</div>`).join('')}
        ${d.memo || d.trap ? `<div class="boxes${d.trap && d.memo ? '' : ' one'}">${d.memo ? `<div class="memo"><h3 class="lb">Exam memo</h3>${d.memo}</div>` : ''}${d.trap ? `<div class="trap"><h3 class="lb">Trap, clinic, check</h3>${d.trap}</div>` : ''}</div>` : ''}
        <div class="in3"><h3 class="lb">In 3 lines</h3><p>${d.in3}</p></div>
        <button class="pass ${st.r ? 'on' : ''}" data-pass="r">${st.r ? '✓ I can recall it' : 'I can recall it without looking'}</button>
      </section>
      ${CONF.has(d.mod, d.sub + '-' + d.code) ? `<section id="m" class="part"><h2 class="ph">Don't mix up</h2><p class="lead">What looks alike in this chapter, side by side. Read the tables, then take the mini-quiz.</p><div id="mbox"></div></section>` : ''}
      <section id="c" class="part"><h2 class="ph">Flashcards</h2>
        <p class="lead">${cards.length ? `${cards.length} cards cut from this summary. Find the missing word, tap the card, then say if you knew it.` : 'No cards cut from this summary.'} Add your own with “+ my card”: they come back like the others. Each card comes back on its own day: soon if you missed it, later and later as you know it. <a href="#/cards">Cards due today</a></p><div class="deck" id="deck"></div><div class="myc" id="myc"></div>
      </section>
      <section id="t" class="part test"><h2 class="ph">Test yourself</h2>
        ${cq.length ? `<a class="tbig" href="${base}/exam/${encodeURIComponent(cid)}"><b>${cq.length} prof exam question${cq.length > 1 ? "s" : ""} on ${d.ch ? 'chapter ' : ''}${esc(cid)}</b><span>${cs.ans ? `${cs.ans} done, ${ptsTxt(cs.pts, cs.ans)}` : 'Not started'}</span>${bar(cs, true)}</a>` : `<a class="tbig" href="${base}/practice/${encodeURIComponent(cid)}"><b>AI questions on ${d.ch ? 'chapter ' : ''}${esc(cid)}</b><span>Written in the prof's style, from the slides</span></a>`}${QUICK.link(d.mod, d.sub + '-' + d.code)}${LAB.chLink(d.mod, d.sub + '-' + cid)}
        ${pv || nx ? `<nav class="tpn" aria-label="Other chapters">${pv ? `<a class="tnext tprev" href="${pv.ok ? base + '/summary/' + encodeURIComponent(pv.id) : base + '/summary'}">← Previous: <b>${esc(pv.id)} ${esc(pv.t)}</b>${pv.ok ? '' : ' (summary soon)'}</a>` : ''}${nx ? `<a class="tnext" href="${nx.ok ? base + '/summary/' + encodeURIComponent(nx.id) : base + '/summary'}">Next: <b>${esc(nx.id)} ${esc(nx.t)}</b>${nx.ok ? '' : ' (summary soon)'} →</a>` : ''}</nav>` : ''}
      </section></article>`;
    $('#app').innerHTML = h;
    const app = $('#app');
    // jump links without touching the router
    app.querySelectorAll('[data-j]').forEach(a => a.onclick = e => { e.preventDefault(); $('#' + a.dataset.j).scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    // the steps light up one after the other when they come into view
    const ch = app.querySelector('.chain');
    if (ch) { if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { ch.classList.add('go'); io.disconnect(); } }), { threshold: .4 }); io.observe(ch); } else ch.classList.add('go'); }
    // a table wider than a phone scrolls sideways: it must be reachable with the keyboard
    app.querySelectorAll('.sum table.t, .extra').forEach(t => { if (t.scrollWidth > t.clientWidth + 1) t.tabIndex = 0; });
    // every picture on the same plate, at a readable size, full screen on a tap (figs.js)
    EFM2FIG.dress(app.querySelector('.sum'));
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
    const deckItems = () => cards.map((c, k) => ({ key, k, c })).concat(myCards(key).map(([id]) => ({ key, k: 'm' + id, c: myCard(id) })));
    const redeck = () => { const it = deckItems(); if (it.length) deck($('#deck'), it); else $('#deck').innerHTML = ''; };
    redeck(); myCardsBox($('#myc'), key, redeck);
    bindFav(app.querySelector('.shead'));
    if (pics.length) picBox($('#pbox'), pics, { key });
    SIGN.fill($('#kbox'), d.mod, d.sub, d.code);
    CONF.fill($('#mbox'), d.mod, d.sub, d.code);
    if (svids.length) vidPlayer($('#vview'), svids, 0);
    // a chapter that covers part of a lecture ("slides 37–60") opens the viewer on its first slide
    if (sdecks.length) { const m0 = /(?:slides|pages) (\d+)\s*[–-]/.exec((d.src && d.src.pages ? 'pages ' + d.src.pages : '') || d.sub_t || ''); slideViewer($('#sview'), sdecks, { k: 0, i: m0 ? +m0[1] : 1 }); }
    app.querySelectorAll('.snav a:not([hidden]) i').forEach((x, k) => x.textContent = k + 1);
    if (!notFin(d.mod, cid)) EFM2ESS.mount(app.querySelector('.sum'), key);
  }

  /* ---------- describe the picture (SAM, 21 Dec 2026: "décrire les images", real photos instead of drawings) ----------
     pics/pics.js (written by build/pics/build.py) = window.EFM2_PICS: [{id, ch: summary keys, k: kind, i: image, w, h, q: context,
     n: name of the sign, say: model description, p: [[x, y, r, text]] in % of the image, m: meaning, x: trap, s: {by, lic, u}, b: beyond the slides in}].
     S.pic[id] = {r: 1 described well or 0 missed, t}. Shown as a part of each Semiology summary, and mixed on #/photos. */
  const PICMOD = 'sem1';
  const PICHOW = {
    'X-ray': ['Which film, which side', 'Where is it not normal', 'White or black, even or not, sharp edges or not', 'Are the trachea and the heart in place', 'Name the sign, then the disease'],
    ECG: ['Rate', 'Regular or not', 'A P wave before each QRS', 'QRS narrow or wide', 'ST segment and T wave', 'Name it'],
    Photo: ['Which part of the body', 'Where is the lesion, one side or both', 'Colour, shape, size, edges, how many', 'The skin around it', 'Name the sign, then the disease']
  };
  PICHOW['CT scan'] = PICHOW.MRI = ['Which exam, which cut', 'Which organ, which side', 'Darker or brighter than the tissue around', 'What is pushed or pulled', 'Name the sign, then the disease'];
  PICHOW['Barium X-ray'] = ['What is the white column', 'Is it too wide, too narrow, in the wrong place', 'Smooth or irregular', 'Does it go down', 'Name the sign, then the disease'];
  PICHOW.Endoscopy = ['Which organ', 'Flat, hollow or raised', 'Colour, edges, blood or not', 'The mucosa around, the lumen', 'Name the lesion, then what to do'];
  const picHow = k => PICHOW[k] || PICHOW.Photo;
  const loadPics = () => window.EFM2_PICS ? Promise.resolve() : loadScript('pics/pics.js');
  const picsOf = key => (window.EFM2_PICS || []).filter(p => p.ch.includes(key));
  const picRec = id => (S.pic || {})[id];
  const picRings = p => p.p.map(([x, y, r], k) => `<i class="dpc-r" data-r="${k}" style="left:${x}%;top:${y}%;width:${r * 2}%"><b>${k + 1}</b></i>`).join('');
  // list: the pictures in the order to show; o.key = the chapter of the page (else the link to each picture's chapter is shown)
  function picBox(el, list, o = {}) {
    let i = 0, open = false, run = {}, txt = '';
    const stop = () => { const z = el.querySelector('.dpc-z'); if (z) { z.remove(); document.removeEventListener('keydown', esc1); } };
    const esc1 = e => { if (e.key === 'Escape') stop(); };
    const go = (k, reveal) => { i = k; open = !!reveal; txt = ''; draw(); const t = el.querySelector('.dpc-top'); if (t && t.getBoundingClientRect().top < 110) t.scrollIntoView({ block: 'start' }); };
    function zoom() {
      const p = list[i], z = document.createElement('div');
      z.className = 'dpc-z'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-label', 'Large picture');
      z.innerHTML = `<button class="dpc-zx" type="button" aria-label="Close">×</button><div class="dpc-zs"><div class="dpc-im" style="aspect-ratio:${p.w}/${p.h};--r:${p.w / p.h}"><img src="${esc(p.i)}" alt="">${open ? picRings(p) : ''}</div></div>`;
      el.appendChild(z); document.addEventListener('keydown', esc1);
      const im = z.querySelector('.dpc-im'); im.onclick = () => im.classList.toggle('x2');
      z.onclick = e => { if (!e.target.closest('.dpc-im')) stop(); };
      z.querySelector('.dpc-zx').focus();
    }
    function end() {
      const miss = list.filter(p => run[p.id] === 0), ok = list.filter(p => run[p.id] === 1).length;
      el.innerHTML = `<div class="dpc dpc-end"><p class="dpc-big">${ok} of ${list.length} described well</p>
        <p>${miss.length ? 'Look again at: ' + miss.map(p => esc(p.n)).join(', ') + '.' : ok === list.length ? 'You can describe them all.' : ''}</p>
        <div class="dpc-act">${miss.length ? '<button class="btn go" type="button" data-miss>Do the missed ones again</button>' : ''}<button class="btn" type="button" data-all>Start again</button>${o.key ? '<a class="btn" href="#/photos">All the pictures, mixed</a>' : ''}</div></div>`;
      const m = el.querySelector('[data-miss]'); if (m) m.onclick = () => picBox(el, miss, o);
      el.querySelector('[data-all]').onclick = () => { run = {}; go(0); };
    }
    function draw() {
      const p = list[i], r = picRec(p.id), by = p.b && (o.key ? p.b.includes(o.key) : true);
      const last = i === list.length - 1;
      el.innerHTML = `<div class="dpc${open ? ' open' : ''}">
        <div class="dpc-top"><span>Picture ${i + 1} of ${list.length}</span>${list.length <= 14 ? `<span class="dpc-dots">${list.map((x, k) => { const q = picRec(x.id); return `<button type="button" class="${k === i ? 'on ' : ''}${q ? q.r ? 'ok' : 'no' : ''}" data-k="${k}" aria-label="Picture ${k + 1}${q ? q.r ? ', described well' : ', missed' : ''}"></button>`; }).join('')}</span>` : ''}</div>
        <div class="dpc-g">
          <figure><div class="dpc-im" data-zoom style="aspect-ratio:${p.w}/${p.h};--r:${p.w / p.h};--mw:${Math.max(300, Math.round(p.w * 2.2))}px"><img src="${esc(p.i)}" width="${p.w}" height="${p.h}" alt="${open ? esc(p.say) : esc(p.k) + ' to describe'}">${open ? picRings(p) : ''}</div>
            <div class="dpc-ft"><button class="lk" type="button" data-zoom>Enlarge</button>${open ? '<button class="lk" type="button" data-hide>Hide the circles</button>' : ''}</div></figure>
          <div class="dpc-s"><p class="dpc-k">${esc(p.k)}</p><p class="dpc-q">${esc(p.q)}</p>
          ${open ? `${txt ? `<div class="dpc-me"><b>You wrote</b><p>${esc(txt)}</p></div>` : ''}
            <h3 class="dpc-n" tabindex="-1">${esc(p.n)}${by ? ' <span class="dpc-b">Beyond the slides</span>' : ''}</h3>
            <p class="dpc-say"><b>Say it like this.</b> ${esc(p.say)}</p>
            <ol class="dpc-l">${p.p.map((x, k) => `<li><button type="button" data-r="${k}"><i>${k + 1}</i><span>${esc(x[3])}</span></button></li>`).join('')}</ol>
            <p class="dpc-m"><b>What it suggests</b>${esc(p.m)}</p><p class="dpc-x"><b>Trap</b>${esc(p.x)}</p>
            <div class="dpc-act"><button class="btn go" type="button" data-ok="1">I described it well</button><button class="btn" type="button" data-ok="0">I missed something</button></div>`
          : `<ol class="dpc-how">${picHow(p.k).map(x => `<li>${esc(x)}</li>`).join('')}</ol>
            <textarea class="dpc-t" rows="3" maxlength="800" aria-label="Your description" placeholder="Say it aloud, or write it here"></textarea>
            <div class="dpc-act"><button class="btn go" type="button" data-show>Show the answer</button>${last ? '' : '<button class="lk" type="button" data-skip>Skip</button>'}</div>`}</div>
        </div>
        ${open ? `<p class="dpc-src">${p.s ? `Real picture from a medical article, not from the prof's slides: <a href="${esc(p.s.u)}" target="_blank" rel="noopener">${esc(p.s.by)}</a>, ${esc(p.s.lic)}${p.s.c ? ', cropped' : ''}, via PubMed Central (NLM). Circles added here.` : "Picture from the prof's course. Circles added here."}${o.key ? '' : ` Chapter${p.ch.length > 1 ? 's' : ''}: ${p.ch.map(k => { const [m, s, c] = k.split('-'); return `<a href="${subLink(m, s)}/summary/${encodeURIComponent(c)}">${esc(c)}</a>`; }).join(', ')}.`}</p><div class="fl-at">${FLAG.btn('pic:' + p.id, { m: p.ch[0].split('-')[0], c: p.ch[0].split('-')[2], q: p.k, a: p.n, k: 'Describe the picture', h: '#/photos' })}</div>` : ''}</div>`;
      el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => go(+b.dataset.k));
      el.querySelectorAll('[data-zoom]').forEach(b => b.onclick = zoom);
      const sh = el.querySelector('[data-show]'); if (sh) sh.onclick = () => { txt = el.querySelector('.dpc-t').value.trim(); open = true; draw(); const n = el.querySelector('.dpc-n'); n.focus({ preventScroll: true }); if (n.getBoundingClientRect().top < 130) n.scrollIntoView({ block: 'start' }); };
      const sk = el.querySelector('[data-skip]'); if (sk) sk.onclick = () => go(i + 1);
      const hd = el.querySelector('[data-hide]'); if (hd) hd.onclick = () => { const on = el.querySelector('.dpc').classList.toggle('bare'); hd.textContent = on ? 'Show the circles' : 'Hide the circles'; };
      el.querySelectorAll('.dpc-l button').forEach(b => b.onclick = () => { const on = b.classList.contains('hi'); el.querySelectorAll('.hi').forEach(x => x.classList.remove('hi')); if (!on) { b.classList.add('hi'); el.querySelector(`.dpc-g .dpc-r[data-r="${b.dataset.r}"]`).classList.add('hi'); } });
      el.querySelectorAll('[data-ok]').forEach(b => b.onclick = () => { run[p.id] = +b.dataset.ok; (S.pic = S.pic || {})[p.id] = { r: +b.dataset.ok, t: Date.now() }; save(); sideNav(); last ? end() : go(i + 1); });
    }
    draw();
  }
  let PICF = '';   // the filter of the mixed page: '' all, 'm' the missed ones
  function picView(sid) {
    const m = DATA[PICMOD], mm = modMeta(PICMOD); if (!m) return home();
    if (sid && !m.subs.some(s => s.id === sid)) sid = '';
    setNav('home'); crumbs([C_S3, cMod(mm), ['Describe the picture', '#/photos']]);
    $('#app').innerHTML = LOAD.html('Opening the pictures');
    const tok = location.hash;
    LOAD.wait(loadPics()).then(() => { if (location.hash !== tok) return;
      const inSub = (p, s) => p.ch.some(k => k.startsWith(PICMOD + '-' + s + '-')), all = window.EFM2_PICS.filter(p => !sid || inSub(p, sid));
      const miss = all.filter(p => picRec(p.id) && !picRec(p.id).r), done = all.filter(p => picRec(p.id)).length;
      if (PICF === 'm' && !miss.length) PICF = '';
      // never seen first, then the missed ones, then the known ones; mixed inside each group
      const rank = p => { const r = picRec(p.id); return !r ? 0 : r.r ? 2 : 1; };
      const l = (PICF === 'm' ? miss : all).map(p => [rank(p) + Math.random(), p]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
      const chip = (href, t, n, on) => `<a class="dpc-c${on ? ' on' : ''}" href="${href}"${on ? ' aria-current="true"' : ''}>${esc(t)} <small>${n}</small></a>`;
      $('#app').innerHTML = `<header class="phead" style="--mc:${tc(mm.color)}"><p class="when">${esc(mm.title)} · exam ${fmtDate(mm.date)}</p><h1>Describe the picture</h1><p>Look, describe aloud in the order given, then open the answer. ${done} of ${all.length} done${miss.length ? `, ${miss.length} to see again` : ''}.</p></header>
        <nav class="dpc-cs" aria-label="Which pictures">${chip('#/photos', 'All', window.EFM2_PICS.length, !sid)}${m.subs.map(s => { const n = window.EFM2_PICS.filter(p => inSub(p, s.id)).length; return n ? chip('#/photos/' + s.id, s.title, n, sid === s.id) : ''; }).join('')}${miss.length ? `<button class="dpc-c${PICF === 'm' ? ' on' : ''}" type="button" id="picmiss" aria-pressed="${PICF === 'm'}">Missed <small>${miss.length}</small></button>` : ''}</nav>
        <div id="picbox"></div>`;
      picBox($('#picbox'), l);
      const mb = $('#picmiss'); if (mb) mb.onclick = () => { PICF = PICF === 'm' ? '' : 'm'; picView(sid); };
    }).catch(() => { if (location.hash === tok) $('#app').innerHTML = '<div class="soonbox"><div><b>The pictures did not load.</b><p>Check your connection, then try again.</p><p><button class="btn go" type="button">Try again</button></p></div></div>', $('#app .btn').onclick = () => picView(sid); });
  }

  // "+ my card": write, change or delete my own cards for one chapter (key = summary key)
  function myCardsBox(el, key, changed) {
    let edit = null;   // id being changed, '' for a new card
    function draw() {
      const list = myCards(key);
      el.innerHTML = `${list.length ? `<h3 class="lb">My cards (${list.length})</h3><ul class="myc-l">${list.map(([id, c]) => `<li><span><b>${esc(c.f)}</b><span>${esc(c.a)}</span></span><button class="mini" data-ed="${id}">Change</button><button class="mini" data-del="${id}">Delete</button></li>`).join('')}</ul>` : ''}
        ${edit != null ? `<form class="myc-f"><label>Front: the question<textarea name="f" rows="2" maxlength="400" required>${edit ? esc(S.mc[edit].f) : ''}</textarea></label>
          <label>Back: the answer<textarea name="a" rows="3" maxlength="800" required>${edit ? esc(S.mc[edit].a) : ''}</textarea></label>
          <div><button class="btn go" type="submit">Save the card</button><button class="lk" type="button" data-cancel>Cancel</button></div></form>` : '<button class="btn" type="button" data-add>+ my card</button>'}`;
      const ad = el.querySelector('[data-add]'); if (ad) ad.onclick = () => { edit = ''; draw(); el.querySelector('textarea').focus(); };
      const cn = el.querySelector('[data-cancel]'); if (cn) cn.onclick = () => { edit = null; draw(); };
      el.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { edit = b.dataset.ed; draw(); el.querySelector('textarea').focus(); });
      el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
        if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Sure? Tap again'; return; }
        S.mc[b.dataset.del] = { del: 1, t: Date.now() }; save(); edit = null; draw(); changed(); sideNav(); });
      const f = el.querySelector('form');
      if (f) f.onsubmit = e => { e.preventDefault();
        const fv = f.f.value.trim(), av = f.a.value.trim(); if (!fv || !av) return;
        const id = edit || Date.now().toString(36) + Math.random().toString(36).slice(2, 6), old = (S.mc || {})[id];
        (S.mc = S.mc || {})[id] = { key, f: fv, a: av, t: Date.now(), c0: old && old.c0 || Date.now() };
        save(); edit = null; draw(); changed(); toast('Card saved' + (USER && !USER.guest ? ' in your account' : '')); };
    }
    draw();
  }
  /* ---------- favourites and my own cards ----------
     S.fav[key] = {on: 1 or 0, t}: a starred chapter summary ('s:' + summary key) or flashcard ('c:' + summary key + '#' + card);
     questions keep their star in S.q[id].s. S.mc[id] = {key, f, a, t, c0}: a card I wrote for a chapter (f = front, a = answer).
     Both merge entry by entry, the one changed last wins; a deleted card stays as {del: 1, t} so the delete reaches every device. */
  const isFav = k => !!(S.fav && S.fav[k] && S.fav[k].on);
  function toggleFav(k) { (S.fav = S.fav || {})[k] = { on: isFav(k) ? 0 : 1, t: Date.now() }; save(); return isFav(k); }
  const favBtn = (k, label) => { const on = isFav(k); return `<button class="star${on ? ' on' : ''}" type="button" data-fav="${esc(k)}" aria-pressed="${on}" title="${label}" aria-label="${label}">${on ? '★' : '☆'}</button>`; };
  function bindFav(root, after) {
    root.querySelectorAll('[data-fav]').forEach(b => b.onclick = e => { e.stopPropagation(); e.preventDefault(); const on = toggleFav(b.dataset.fav);
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.textContent = on ? '★' : '☆'; sideNav(); if (after) after(); });
  }
  const favList = pre => Object.keys(S.fav || {}).filter(k => k.startsWith(pre) && isFav(k)).sort((a, b) => S.fav[b].t - S.fav[a].t);
  const myCards = key => Object.entries(S.mc || {}).filter(([, c]) => c && !c.del && (!key || c.key === key)).sort((a, b) => (a[1].c0 || a[1].t) - (b[1].c0 || b[1].t));
  const myCard = id => { const c = (S.mc || {})[id]; return c && !c.del ? { c: 'My card', f: esc(c.f), a: esc(c.a), x: '', mine: id } : null; };
  // a card of a chapter: k = its number in the summary, or 'm' + id for one of mine
  const isMine = k => typeof k === 'string' && k[0] === 'm';
  const cardOf = (d, k) => isMine(k) ? myCard(k.slice(1)) : ((d && d.cards) || [])[k];
  const cardK = k => /^m/.test(k) ? k : +k;

  /* flashcards: a Leitner deck with a review date per card (spaced repetition).
     S.sum[key].fc[k] = box 0–5 (0 = missed, 3+ = known), S.sum[key].fd[k] = when the card comes back (ms).
     A right answer moves the card up one box and away by FC_DAYS[box] days; a miss sends it back to box 0, due again today. */
  const FC_DAYS = [0, 1, 3, 7, 14, 30];
  const fcRec = key => (S.sum && S.sum[key]) || {};
  const fcBox = (key, k) => (fcRec(key).fc || {})[k] || 0;
  const fcSeen = (key, k) => (fcRec(key).fc || {})[k] != null;
  // cards seen before review dates existed: their box, counted from the last change of the chapter
  const fcDue = (key, k) => { const r = fcRec(key), d = (r.fd || {})[k]; return d != null ? d : (r.t || 0) + FC_DAYS[fcBox(key, k)] * 864e5; };
  const dayEnd = () => Date.parse(dayKey(Date.now()) + 'T23:59:59+01:00');
  // every card seen and due by tonight, in every module: [{key, k}], from the saved progress alone (no summary to load)
  function dueCards() {
    const out = [], end = dayEnd();
    for (const [key, r] of Object.entries(S.sum || {})) { if (!r || !r.fc) continue;
      const [mid, sid, code] = key.split('-'); if (!DATA[mid] || !hasSum(mid, sid, code) || notFin(mid, sumCh(mid, sid, code))) continue;
      for (const k0 of Object.keys(r.fc)) { const k = cardK(k0); if (isMine(k) && !myCard(k.slice(1))) continue; if (fcDue(key, k) <= end) out.push({ key, k }); } }
    return out;
  }
  const whenTxt = t => { const g = dayGap(dayKey(Date.now()), dayKey(t)); return g <= 0 ? 'due today' : g === 1 ? 'back tomorrow' : 'back on ' + fmtDay(t) + ' ' + fmtDM(t); };
  // items: [{key, k, c}] with c = the card {c, f, a, x}; one chapter (summary page) or several (Cards due today)
  function deck(el, items, o = {}) {
    let queue = [], cur = null, flipped = false;
    const id = it => it.key + '#' + it.k;
    function build() {
      const now = Date.now(), end = dayEnd();
      const rank = it => !fcSeen(it.key, it.k) ? 1 : fcDue(it.key, it.k) <= end ? 0 : 2;   // due first, then new, then the others by date
      queue = (o.only ? items.filter(it => fcSeen(it.key, it.k) && fcDue(it.key, it.k) <= end) : items.slice())
        .sort((a, b) => rank(a) - rank(b) || (rank(a) === 2 ? fcDue(a.key, a.k) - fcDue(b.key, b.k) : fcBox(a.key, a.k) - fcBox(b.key, b.k)) || items.indexOf(a) - items.indexOf(b));
    }
    const known = () => items.filter(it => fcBox(it.key, it.k) >= 3).length;
    const due = () => items.filter(it => fcSeen(it.key, it.k) && fcDue(it.key, it.k) <= dayEnd()).length;
    function mark(ok) {
      const it = cur, r = S.sum[it.key] = Object.assign({}, S.sum[it.key] || {});
      r.fc = Object.assign({}, r.fc || {}); r.fd = Object.assign({}, r.fd || {});
      const b = ok ? Math.min(5, (r.fc[it.k] || 0) + 1) : 0;
      r.fc[it.k] = b; r.fd[it.k] = ok ? Date.now() + FC_DAYS[b] * 864e5 : Date.now() + 6e5;   // a miss: again in 10 minutes
      r.t = Date.now(); save();
      queue.shift();
      if (!ok) queue.splice(Math.min(3, queue.length), 0, it);
      next();
    }
    function next() {
      if (!queue.length) {
        const all = dueCards().length;
        el.innerHTML = `<div class="fdone"><b>${o.only ? 'All the cards due today are done.' : 'Deck done.'}</b><p>${o.only ? `${items.length} card${items.length > 1 ? 's' : ''} reviewed. Each one comes back on its own day.` : `${known()} of ${items.length} cards known. ${due() ? due() + ' still due today.' : 'Each card comes back on its own day.'}`}</p>
          ${o.only ? '' : '<button class="mini" data-again>Go again</button>' + (o.keep ? '' : '<button class="mini" data-reset>Start from zero</button>')}${!o.only && all ? `<a class="mini" href="#/cards">${all} card${all > 1 ? 's' : ''} due today in all modules</a>` : ''}</div>`;
        const ag = el.querySelector('[data-again]'), rs = el.querySelector('[data-reset]');
        if (ag) ag.onclick = () => { queue = items.slice(); next(); };
        if (rs) rs.onclick = () => { for (const key of new Set(items.map(x => x.key))) { const r = S.sum[key] = Object.assign({}, S.sum[key] || {}); r.fc = {}; r.fd = {}; r.t = Date.now(); } save(); build(); next(); };
        if (o.done) o.done();
        return;
      }
      cur = queue[0]; flipped = false; const c = cur.c, b = fcBox(cur.key, cur.k), seen = fcSeen(cur.key, cur.k);
      const tagT = seen ? `box ${b} · ${whenTxt(fcDue(cur.key, cur.k))}` : 'new card';
      el.innerHTML = `<div class="fmeta"><span>${favBtn('c:' + cur.key + '#' + cur.k, 'Star this card')}</span><span>${o.only ? `${queue.length} left today` : `${known()} of ${items.length} known${due() ? ` · <b>${due()} due today</b>` : ''}`}</span>${o.only ? '' : `<span class="dots">${items.map(x => `<i class="b${Math.min(3, fcBox(x.key, x.k))}${id(x) === id(cur) ? ' cur' : ''}"></i>`).join('')}</span>`}</div>
        <button class="fcardx" aria-live="polite"><span class="fctx">${o.label ? o.label(cur) + ' · ' : ''}${c.c} · ${tagT}</span><span class="ff">${c.f}</span><span class="fb"><b class="fa">${c.a}</b><span class="fx">${c.x}</span></span><span class="fhint">Tap to see the answer</span></button>
        <div class="fbtn"><button class="again" disabled>I missed it</button><button class="got" disabled>I knew it${b < 5 ? ` · back in ${FC_DAYS[Math.min(5, b + 1)]} d` : ''}</button></div>`;
      const card = el.querySelector('.fcardx'), [ag, gt] = el.querySelectorAll('.fbtn button');
      card.onclick = () => { flipped = !flipped; card.classList.toggle('flip', flipped); ag.disabled = gt.disabled = !flipped; };
      ag.onclick = () => mark(false); gt.onclick = () => mark(true);
      bindFav(el);
    }
    build(); next();
  }
  /* ---------- Cards due today: the flashcards of every module whose review day has come ---------- */
  function cardsView() {
    setNav('cards'); crumbs([['Cards due today', '#/cards']]);
    const list = dueCards(), keys = [...new Set(list.map(x => x.key))];
    const head = n => `<header class="phead"><p class="when">Flashcards · ${fmtDay(Date.now())} ${fmtDM(Date.now())}</p><h1>Cards due today</h1>
      <p>${n ? `${n} card${n > 1 ? 's' : ''} from ${keys.length} chapter${keys.length > 1 ? 's' : ''} come back today. A card you knew comes back after 1, 3, 7, 14, then 30 days; a card you missed comes back the same day.` : 'No card is due today. Cards come back on their day once you have seen them in a summary (part Flashcards).'}</p></header>`;
    if (!list.length) { $('#app').innerHTML = head(0) + `<p><a class="btn" href="#/">Back home</a></p>`; return; }
    $('#app').innerHTML = head(list.length) + LOAD.html('Opening your cards');
    LOAD.wait(Promise.all(keys.map(key => { const [mid, sid, code] = key.split('-'); return loadSum(mid, sid, code).catch(() => null); }))).then(ds => {
      if (!location.hash.startsWith('#/cards')) return;
      const items = [], by = {};
      keys.forEach((key, i) => { const d = ds[i]; if (!d) return; by[key] = d;
        list.filter(x => x.key === key && cardOf(d, x.k)).forEach(x => items.push({ key, k: x.k, c: cardOf(d, x.k) })); });
      if (!items.length && ds.some(d => !d)) {   // no connection: the cards are due, they did not come
        $('#app').innerHTML = head(list.length) + '<div class="soonbox"><div><b>The cards did not load.</b><p>Check your connection, then try again.</p><p><button class="btn go" type="button">Try again</button></p></div></div>';
        $('#app .btn').onclick = cardsView; return;
      }
      const color = key => { const [mid, sid] = key.split('-'), m = DATA[mid]; return tc((m.subs.find(s => s.id === sid) || {}).color || modMeta(mid).color); };
      let h = head(items.length) + `<div class="cdk" id="cdk"><div class="deck" id="deck"></div></div>
        <h2 class="sec">By chapter</h2><ul class="chl cdl">${keys.filter(k => by[k]).map(key => { const [mid, sid, code] = key.split('-'), d = by[key], n = items.filter(x => x.key === key).length;
          return `<li style="--cc:${color(key)}"><a href="${subLink(mid, sid)}/summary/${encodeURIComponent(code)}"><span class="code">${esc(code)}</span><span class="t">${d.title}<small class="pdf">${esc(modMeta(mid).short)}</small></span><span class="n">${n} due</span></a></li>`; }).join('')}</ul>`;
      $('#app').innerHTML = h;
      const box = $('#cdk');
      // the colour of the card follows its chapter
      deck($('#deck'), items, { only: true, label: it => { box.style.setProperty('--ac', color(it.key)); const [mid, , code] = it.key.split('-'); return esc(modMeta(mid).short) + ' ' + esc(code); },
        done: () => { box.style.setProperty('--ac', 'var(--acc)'); sideNav(); } });
    });
  }

  /* ---------- the final exam trainer (SAM, 21 Dec 2026): 50 questions in 60 min, in the parts of the module ----------
     4 fixed papers per module (final-sets.js), new ones drawn from the whole bank, and papers on one part only.
     What may come and how many questions each chapter gets: finals.js. */
  const finPart = (mid, id) => FIN.partOf(mid, id) || { t: '', subs: [] };
  // a fixed paper written again (its date: at) is a new paper: a mark of the version before is kept, but it does not count as done
  const finAt = (mid, k) => ((FIN.SETS[mid] || [])[+k - 1] || {}).at || '', finTook = (mid, k) => S.ex.filter(e => e.mod === mid && e.fx === k);
  const finDone = (mid, k) => finTook(mid, k).filter(e => (e.fv || '') === finAt(mid, k));
  const finAny = mid => S.ex.filter(e => e.mod === mid && e.fx);
  function finLink(mid, big) {
    const mm = modMeta(mid), cf = FIN.CFG[mid]; if (!cf) return '';
    const l = finAny(mid), best = l.length ? Math.max(...l.map(e => pct(e.p, e.n))) : 0;
    return `<a class="fxlk${big ? ' big' : ''}" href="#/final/${mid}"><span class="fxi" aria-hidden="true">${EVI.doc}</span><span class="fxt"><b>${big ? esc(mm.short) + ' · final' : 'Final'} exam training</b><span>${FIN.N} questions in ${FIN.MIN} min${cf.length > 1 ? ', ' + cf.map(p => esc(p.t) + ' ' + p.n).join(' · ') : ''}${l.length ? `. ${l.length} done, best ${best / 5} / 20` : ''}</span></span><span class="go">Train</span></a>`;
  }
  // how much a question is wanted in a new paper: never seen first, then the missed ones; not the ones of these last days
  function finWant(mid) {
    const fixed = new Set((FIN.SETS[mid] || []).filter((s, i) => !finDone(mid, String(i + 1)).length).flatMap(s => s.ids)), now = Date.now();
    return q => {
      const r = S.q[q.id], w = fixed.has(q.id) ? .35 : 1;   // kept for the fixed papers not taken yet
      if (!r || !r.a) return 3 * w;
      const d = (now - (r.t || 0)) / 864e5;
      return w * (r.p != null && r.p < 1 ? 2.4 : 1) * (d < 1 ? .05 : d < 3 ? .6 : 1);
    };
  }
  // the questions answered these last 24 hours stay out of a new paper, as long as their chapter has enough others
  function finToday(qs) {
    const now = Date.now(), by = {}, out = new Set(), last = new Set(SESS && SESS.fx ? SESS.ids : []);   // last: the blank ones of the paper just taken too
    for (const q of qs) if (FIN.usable(q)) { const r = S.q[q.id], c = by[q.sub + '|' + q.ch] = by[q.sub + '|' + q.ch] || { t: [], n: 0 }; if (last.has(q.id) || (r && r.a && now - (r.t || 0) < 864e5)) c.t.push(q.id); else c.n++; }
    for (const c of Object.values(by)) if (c.n >= 8) c.t.forEach(id => out.add(id));
    return out;
  }
  function finGo(mid, k) {
    const m = DATA[mid], mm = modMeta(mid), all = m.q.concat(m.gq, m.cq);
    let set, name;
    if (/^[0-9]$/.test(k)) {
      const s = (FIN.SETS[mid] || [])[+k - 1]; if (!s) return;
      // a question taken off the site since: the part keeps the others
      let at = 0; const parts = s.parts.map(([p, n]) => { const x = s.ids.slice(at, at + n).filter(id => QBY[id]); at += n; return [p, x]; });
      set = { ids: parts.flatMap(x => x[1]), parts: parts.map(x => [x[0], x[1].length]) }; name = 'Final exam ' + k;
    } else {
      const part = k.startsWith('p-') ? k.slice(2) : null;
      set = FIN.draw(mid, all, { part, weight: finWant(mid), avoid: finToday(all) }); name = part ? 'Final training · ' + finPart(mid, part).t : 'Final exam · new';
    }
    if (!set.ids.length) return;
    const n = set.ids.length;
    startSession(mid, set.ids, 'exam', `Exam · ${name} · ${mm.short}`, Math.round(FIN.MIN * n / FIN.N), '#/final/' + mid, prefs(mid).ev !== false, { k, v: finAt(mid, k) || undefined, pt: set.parts.map(([p, x]) => ({ p, n: x })) });
  }
  function finIndex() {
    setNav('home'); crumbs([['Final exam training', '#/final']]);
    const l = MODS.filter(x => DATA[x.id] && FIN.CFG[x.id]);
    $('#app').innerHTML = `<header class="phead"><h1>Final exam training</h1><p>Papers like the real finals: ${FIN.N} questions in ${FIN.MIN} minutes, on every chapter of the exam. Pick a module; they are in exam order.</p></header>
      <div class="fxall">${l.map(x => `<div style="--mc:${tc(x.color)}"><p class="when">${fmtDate(x.date)}${daysLeft(x.date) > 0 ? ` · ${nDays(daysLeft(x.date))} left` : ''}</p>${finLink(x.id, true)}</div>`).join('')}</div>`;
  }
  function finView(mid) {
    const m = DATA[mid], mm = modMeta(mid), cf = FIN.CFG[mid]; if (!m || !cf) return finIndex();
    setNav('home'); crumbs(m.subs.length > 1 ? [C_S3, cMod(mm), ['Final exam', '#/final/' + mid]] : [C_S3, [mm.title, '#/s3/' + mid], ['Final exam', '#/final/' + mid]]);
    const p = prefs(mid), all = m.q.concat(m.gq, m.cq), can = new Set(FIN.chapters(mid));
    const bank = all.filter(q => can.has(q.ch) && FIN.usable(q)), np = bank.filter(FIN.isProf).length, nv = bank.filter(q => q.v).length, seen = bank.filter(q => (S.q[q.id] || {}).a).length;
    const top = l => l.reduce((x, e) => pct(e.p, e.n) > pct(x.p, x.n) ? e : x);
    const mark = (l, old) => { if (!l.length) return `<em class="fxs">Not taken yet${old && old.length ? `<small>best ${fp(top(old).p)} / ${top(old).n} on the paper before the update</small>` : ''}</em>`; const b = top(l), z = l[l.length - 1];
      return `<em class="fxs ok">Best ${fp(b.p)} / ${b.n}<small>${l.length > 1 ? `taken ${l.length} times, last ${fp(z.p)} / ${z.n}` : 'on ' + fmtDM(z.t)}</small></em>`; };
    const dl = daysLeft(mm.date), noP = !np;
    let h = `<header class="phead" style="--mc:${tc(mm.color)}"><p class="when">${esc(mm.title)} · exam ${fmtDate(mm.date)}, 11:00${dl > 0 ? ` · ${dl} day${dl > 1 ? 's' : ''} left` : ''}</p><h1>Final exam training</h1>
      <p>${FIN.N} questions in ${FIN.MIN} minutes, like the real final${cf.length > 1 ? `, in ${cf.length} parts, with the real number of questions in each` : ''}. Every chapter of the exam can come.</p></header>`;
    if (SESS && !SESS.done && SESS.mode === 'exam' && SESS.fx && SESS.mod === mid) h += `<a class="resume" href="#/q"><span><b>Exam not finished</b><span>${esc(SESS.title.replace(/^Exam · /, ''))}, question ${SESS.i + 1} of ${SESS.ids.length}</span></span><span class="go">Continue</span></a>`;
    h += mkLine(mid);
    if (cf.length > 1) h += `<ol class="fxparts" aria-label="The parts of the exam">${cf.map((x, i) => { const sb = m.subs.find(y => y.id === x.subs[0]); return `<li style="--pc:${tc((sb || {}).color || mm.color)};flex:${x.n}"><b>${x.n}</b><span>${esc(x.t)}</span></li>`; }).join('')}</ol>`;
    const F0 = FOC(mid), fp0 = F0 && cf.find(x => x.subs.includes(F0.sub));   // the chapters to work on first, and their questions in one paper
    const foc = fp0 && Object.assign({ t: fp0.t, n: fp0.n, k: Math.round(F0.ch.reduce((t, c) => t + fp0.ch[c], 0) * fp0.n / Object.values(fp0.ch).reduce((a, b) => a + b, 0)) }, F0);
    const sets = FIN.SETS[mid] || [], next = sets.findIndex((s, i) => !finDone(mid, String(i + 1)).length);
    h += `<h2 class="sec">The exams</h2>${(sets[0] || {}).at ? `<p class="lead">New papers since ${fmtDate(sets[0].at.slice(0, 10))}: every ${foc ? 'lecture' : 'chapter'} of the exam is in each one, with about the same number of questions per lecture${foc ? `, except in ${esc(foc.t)}: ${foc.k} questions out of ${foc.n} are on ${esc(foc.what)}. ${esc(foc.by[0].toUpperCase() + foc.by.slice(1))} says to work on them first; the professor has not confirmed it` : ''}.</p>` : ''}<div class="fxsets" style="--mc:${tc(mm.color)}">${sets.map((s, i) => {
      const qs = s.ids.map(id => QBY[id]).filter(Boolean), pr = qs.filter(FIN.isProf).length, va = qs.filter(q => q.v && !(q.sub === 'art' && /^hm/.test(q.v))).length, vs = qs.filter(q => q.sub === 'art' && /^hm/.test(q.v || '')).length, nc = qs.filter(q => q.nc).length, ai = qs.length - pr - va - vs - nc;
      // the prof questions, the close copies of real questions (q.v), the other AI questions, the tests without a known author (q.nc);
      // before the mock of 2 Jan 2027 no real paper of Art & Medicine was known: some of its questions copy the form of the History ones, which is said (vs)
      const mix = [pr && `${pr} prof question${pr > 1 ? 's' : ''}${i ? '' : ', the most repeated first'}`, va && `${va} close copies of prof questions`, vs && `${vs} Art questions written like his real History ones`, ai && `${ai} AI`, nc && `${nc} from practice tests`].filter(Boolean).join(', ');
      return `<button type="button" class="fxset${i === next ? ' next' : ''}" data-fx="${i + 1}"><b>Exam ${i + 1}</b><span>${i ? (!pr && !va ? 'Other questions, same chapters' : `Other questions: ${mix}`) : noP || !pr ? 'The most likely one' : `The most likely one: ${mix}`}</span>${mark(finDone(mid, String(i + 1)), finTook(mid, String(i + 1)))}</button>`; }).join('')}
      <button type="button" class="fxset new" data-fx="new"><b>New exam</b><span>A different paper each time, drawn from ${bank.length} questions. The ones you have never seen and the ones you missed come first.</span>${mark(finDone(mid, 'new'))}</button></div>`;
    if (cf.length > 1) h += `<h2 class="sec">One part only</h2><p class="lead">${FIN.N} questions on one part of the exam, new ones each time.</p><div class="fxone">${cf.map(x => { const sb = m.subs.find(y => y.id === x.subs[0]);
      return `<button type="button" class="fxset one" data-fx="p-${x.id}" style="--mc:${tc((sb || {}).color || mm.color)}"><b>${esc(x.t)}</b><span>${esc(x.by)}</span>${mark(finDone(mid, 'p-' + x.id))}</button>`; }).join('')}</div>`;
    const off = (FIN.OFF[mid] || []).map(c => chapter(m, c)).filter(c => c && c.t);
    // two halves of a lecture that share one question of a paper: one line for both
    const rowsOf = x => { const tot = Object.values(x.ch).reduce((a, b) => a + b, 0), of = w => w * x.n / tot, done = new Set();
      return Object.entries(x.ch).map(([c, w]) => {
        if (done.has(c)) return '';
        const l = (x.one || []).find(l => l.includes(c) && of(l.reduce((t, k) => t + x.ch[k], 0)) < 2 - 1e-9) || [c]; l.forEach(k => done.add(k));
        const v = of(l.reduce((t, k) => t + x.ch[k], 0));
        return `<tr><td>${l.map(k => `<span class="code">${esc(k)}</span> ${esc(chapter(m, k).t)}${finOf(mid, k) ? '' : finB(mid, k)}`).join('<br>')}</td><td>about ${v < 1.25 ? 1 : Math.round(v)}${l.length > 1 ? ', on one of the two' : ''}</td></tr>`; }).join(''); };
    h += `<div class="fxopt"><span>Exam style</span><label class="chip ${p.ev !== false ? 'on' : ''}"><input type="radio" name="fxev" data-ev="1"${p.ev !== false ? ' checked' : ''}>Evalbox, like the real exam</label><label class="chip ${p.ev === false ? 'on' : ''}"><input type="radio" name="fxev" data-ev="0"${p.ev === false ? ' checked' : ''}>One by one</label></div>
      <details class="fxhow"><summary>How these exams are made</summary>
        <p>${noP ? `No past paper of ${esc(cf[0].by)} has been found, so every question is written from the booklet.` : `The bank has ${np} questions of the profs (past papers and class tests) and ${bank.filter(q => !FIN.isProf(q) && !q.nc).length} written by AI in their style${nv ? `, ${nv} of them close copies of a real question (same type, same length, another point of the course)` : ''}${bank.some(q => q.nc) ? `, plus ${bank.filter(q => q.nc).length} from practice tests whose author is not confirmed` : ''}. You have done ${seen} of them.${nv ? ' A paper takes the prof questions with a sure correction first, then these copies.' : ''}`} Every ${foc ? 'lecture' : 'chapter'} of the exam is in every paper, with about the same number of questions per lecture${foc ? ` (more on ${esc(foc.what)}, see above)` : ''}${noP ? '' : ', and the questions look like the ones of the real papers (length, number of right options, few patient cases)'}. It is a training based on that: nobody knows the real paper.</p>
        <table><thead><tr><th>Chapter</th><th>Questions per exam</th></tr></thead><tbody>${cf.map(x => (cf.length > 1 ? `<tr class="gp"><th colspan="2">${esc(x.t)}</th></tr>` : '') + rowsOf(x)).join('')}</tbody></table>
        ${off.length ? `<p><b>Never asked here, not on the exam:</b> ${off.map(c => esc(c.id + ' ' + c.t)).join(' · ')}.</p>` : ''}</details>`;
    $('#app').innerHTML = h;
    document.querySelectorAll('[data-fx]').forEach(b => b.onclick = () => finGo(mid, b.dataset.fx));
    document.querySelectorAll('[name=fxev]').forEach(b => b.onchange = () => { p.ev = b.dataset.ev === '1'; save(); finView(mid); });
  }
  // a training kept part by part for the predicted mark: [part, questions, points, questions never done before, their points]
  function finParts() {
    let at = 0;
    return SESS.fx.pt.map(x => {
      const o = [x.p, x.n, 0, 0, 0];
      for (const id of SESS.ids.slice(at, at + x.n)) { const p = points(QBY[id], SESS.perm[id] || [], SESS.sel[id] || []); o[2] += p; if (!(S.q[id] && S.q[id].a)) { o[3]++; o[4] += p; } }
      at += x.n; return o;
    });
  }
  // the result of a paper, part by part, and the chapters to work on
  function finResult(seq) {
    const fx = SESS.fx, m = DATA[SESS.mod], by = {}; let at = 0;
    const rows = fx.pt.map(x => { const l = seq.slice(at, at + x.n); at += x.n; const pts = l.reduce((t, v) => t + (v || 0), 0); return { x, pts, n: l.length }; });
    SESS.ids.forEach((id, k) => { const q = QBY[id]; if (!q) return; const c = by[q.ch] = by[q.ch] || { q, n: 0, p: 0 }; c.n++; c.p += seq[k] || 0; });
    const weak = Object.values(by).filter(c => c.p < c.n * .6).sort((a, b) => (b.n - b.p) - (a.n - a.p)).slice(0, 8);
    return `<section class="evcard fxres"><h3 class="evhd"><span class="evic">${EVI.shapes}</span>${rows.length > 1 ? 'Part by part' : 'Chapters to work on'}</h3>
      ${rows.length > 1 ? `<ul class="fxr">${rows.map(r => { const sb = m.subs.find(y => y.id === finPart(SESS.mod, r.x.p).subs[0]); return `<li style="--pc:${tc((sb || {}).color)}"><span>${esc(finPart(SESS.mod, r.x.p).t)}</span><i><u style="width:${pct(r.pts, r.n)}%"></u></i><b>${fp(r.pts)} / ${r.n}</b></li>`; }).join('')}</ul>` : ''}
      ${weak.length ? `${rows.length > 1 ? '<h4>Chapters to work on</h4>' : ''}<ul class="fxw">${weak.map(c => { const k = chSums(SESS.mod, c.q.sub, c.q.ch)[0]; return `<li><a href="${k && chReady(SESS.mod, c.q.sub, c.q.ch) ? subLink(SESS.mod, c.q.sub) + '/summary/' + encodeURIComponent(k) : subLink(SESS.mod, c.q.sub)}"><span class="code">${esc(c.q.ch)}</span><span>${esc(chapter(m, c.q.ch).t)}</span><b>${fp(c.p)} / ${c.n}</b></a></li>`; }).join('')}</ul>` : '<p class="small">No weak chapter in this paper.</p>'}${mkLine(SESS.mod)}</section>`;
  }

  /* ---------- the predicted mark of each final (SAM, 21 Dec 2026): predict.js does the sum, #/mark shows it ----------
     The AI questions of a module must be loaded (their chapter is in their file): the page loads them; the home page shows
     the last marks worked out on this device (efm2-mark) and works them out again in the background when answers are newer.
     S.cc = { module: { v: mark of the continuous assessment out of 20, t } }: typed by the person, never written in the site. */
  const MK = 'efm2-mark', mkUid = () => (USER && USER.uid) || 'guest';
  const mkLive = () => MODS.filter(mm => DATA[mm.id] && FIN.CFG[mm.id] && Date.now() < Date.parse(mm.date));
  function mkLearned(mid) {
    const st = (S.cal && S.cal.st) || {}, it = new Set(((S.cal && S.cal.it) || []).filter(x => x.x === 1).map(x => x.k)), m = DATA[mid];
    return id => {
      const c = chapter(m, id), k = [id, chBase(id)].map(x => `L|${mid}|${x}`), sums = chSums(mid, c.sub, id);
      return k.some(x => st[x] === 1 || st[x] === 3 || it.has(x)) || (sums.length > 0 && sums.every(x => ((S.sum || {})[mid + '-' + c.sub + '-' + x] || {}).u));
    };
  }
  function mkRead() { try { const c = JSON.parse(localStorage.getItem(MK) || 'null'); return c && c.u === mkUid() && c.m ? c.m : {}; } catch (e) { return {}; } }
  function markOf(mid) {
    const m = DATA[mid], now = Date.now();
    const x = PRE.predict(mid, m.q.concat(m.gq, m.cq, m.tq || []), { q: S.q, ex: S.ex, log: S.log, learned: mkLearned(mid), mem: r => strength(r, now), now });
    if (extraOk(mid)) { const c = mkRead(); c[mid] = x.ok ? { v: x.mark, lo: x.lo, hi: x.hi, t: now } : { t: now }; try { localStorage.setItem(MK, JSON.stringify({ u: mkUid(), m: c })); } catch (e) { } }
    return x;
  }
  // the meter: 0 to 20, the likely range as a band, the mark as a line, a small tick at 10
  const mkMeter = (v, lo, hi) => `<span class="mkm" role="img" aria-label="Predicted ${v} out of 20, likely between ${lo} and ${hi}"><i class="mkb" style="left:${lo * 5}%;width:${Math.max(2, (hi - lo) * 5)}%"></i><i class="mkv" style="left:${v * 5}%"></i><i class="mk10"></i></span>`;
  function mkLine(mid) {
    if (!PRE || !FIN.CFG[mid] || !extraOk(mid)) return '';
    const x = markOf(mid); if (!x.ok) return '';
    return `<a class="mkln" href="#/mark/${mid}"><span>Predicted mark for the final, if it was today</span><b>${x.mark} / 20</b></a>`;
  }
  // the card of the Progress page: the last marks known, one line a module
  function markCard() {
    if (!PRE) return '';
    const c = mkRead(), l = mkLive(); if (!l.length) return '';
    const some = l.some(mm => c[mm.id] && c[mm.id].v != null);
    return `<section class="mkhome" id="mkhome"><div class="mkh-t"><h2>My predicted marks</h2><a href="#/mark">${some ? 'Details' : 'Open'}</a></div>
      ${some ? `<ul>${l.map(mm => { const x = c[mm.id] || {}; return `<li><a href="#/mark/${mm.id}"><span>${esc(mm.short)}</span>${x.v != null ? mkMeter(x.v, x.lo, x.hi) + `<b>${x.v}<small> / 20</small></b>` : '<em>not enough answers yet</em>'}</a></li>`; }).join('')}</ul><p class="small">If the exams were today. The band is the likely range.</p>`
        : '<p class="small">Answer questions or take a final exam training, and your likely mark in each module shows here.</p>'}</section>`;
  }
  // answers newer than the marks shown (this device or another): worked out again once the page is drawn
  function markFresh() {
    const on = () => $('#mkhome') || $('#hmstage');
    if (!PRE || !on()) return;
    const c = mkRead(), n = Object.values(S.q).filter(r => r && r.a); if (!n.length && !S.ex.length) return;
    const last = Math.max(+S.r0 || 0, ...S.ex.map(e => e.t || 0), n.reduce((t, r) => Math.max(t, r.t || 0), 0)), day = dayKey(Date.now());
    const old = mkLive().filter(mm => { const x = c[mm.id]; return !x || x.t <= last || dayKey(x.t) !== day; });
    if (!old.length) return;
    setTimeout(async () => {
      for (const mm of old) { if (!on()) return; try { await needMod(mm.id); } catch (e) { return; } }   // offline: the last marks stay
      if (!on()) return;
      old.forEach(mm => markOf(mm.id)); const el = $('#mkhome'); if (el) el.outerHTML = markCard(); else HOME.marks();
    }, 1200);
  }
  const mkCC = mid => { const x = (S.cc || {})[mid]; return x && x.v != null && x.v >= 0 && x.v <= 20 ? +x.v : null; };
  function mkFinal(mid, x) {
    const cc = mkCC(mid); if (cc == null) return `<span class="small">Type it to see your module mark (assessment ${PRE.CC * 100}&nbsp;%, final ${100 - PRE.CC * 100}&nbsp;%).</span>`;
    const nd = PRE.need(cc, 10), t = Math.round(PRE.total(cc, x.ok ? x.raw * 20 : 0) * 10) / 10;
    return `${x.ok ? `<b>Module mark: about ${t} / 20</b>` : ''}<span class="small">You need ${nd} / 20 at the final to reach 10 in the module.</span>`;
  }
  function markView(focus) {
    setNav('stats'); crumbs([['Predicted marks', '#/mark']]);
    const l = MODS.filter(mm => DATA[mm.id] && FIN.CFG[mm.id]), CONF = ['Rough guess', 'Fair', 'Good'];
    let h = `<header class="phead"><h1>My predicted marks</h1><p>What you would get at each final if it was today, from your final exam trainings first, then your QCM answers. It goes up as you revise.</p></header><div class="mks">`;
    const X = {};
    for (const mm of l) {
      const m = DATA[mm.id], dl = daysLeft(mm.date), x = X[mm.id] = markOf(mm.id), nx = x.chs ? x.chs.filter(c => c.gain >= .1).slice(0, 4) : [], left = x.chapters - x.started;
      h += `<article class="mk" id="mk-${mm.id}" style="--mc:${tc(mm.color)}"><header><h2><a href="#/s3/${mm.id}">${esc(mm.title)}</a></h2><span>${fmtDate(mm.date)}${dl > 0 ? ` · ${dl} day${dl > 1 ? 's' : ''} left` : ''}</span></header>`;
      if (!x.ok) h += `<p class="mk0"><b>Not enough answers yet</b><span>${x.answers} question${x.answers === 1 ? '' : 's'} done on the chapters of the exam. The mark shows from 25, or after one final exam training.</span></p>`;
      else h += `<div class="mk-n"><p class="mk-v"><b>${x.mark}</b><small> / 20</small></p><p class="mk-r"><b>Likely between ${x.lo} and ${x.hi}</b><span><i class="mkc c${x.conf}">${CONF[x.conf]}</i> from ${x.papers ? `${x.papers} final training${x.papers > 1 ? 's' : ''} and ` : ''}${x.answers} questions${x.papers ? '' : ', no final training yet'}</span></p></div>
        <div class="mk-m">${mkMeter(x.mark, x.lo, x.hi)}<span class="mk-s" aria-hidden="true"><i>0</i><i>10</i><i>20</i></span></div>
        ${left > 0 && x.known < .95 && x.startedMark != null ? `<p class="mk-l">${left} of ${x.chapters} chapters not started: they count as almost lost. On the ones you have worked on, you are at about <b>${x.startedMark} / 20</b>.</p>` : ''}
        ${x.parts.length > 1 ? `<ul class="fxr">${x.parts.map(p => { const sb = m.subs.find(y => y.id === p.sub) || {}; return `<li style="--pc:${tc(sb.color || mm.color)}"><span>${esc(p.t)}</span><i><u style="width:${Math.round(100 * p.p)}%"></u></i><b>${Math.round(p.p * 40) / 2} / 20</b></li>`; }).join('')}</ul>` : ''}
        ${nx.length ? `<h3>Where you can win the most</h3><ul class="fxw">${nx.map(c => { const ch = chapter(m, c.ch), k = chSums(mm.id, ch.sub, c.ch)[0]; return `<li><a href="${k ? subLink(mm.id, ch.sub) + '/summary/' + encodeURIComponent(k) : subLink(mm.id, ch.sub)}"><span class="code">${esc(c.ch)}</span><span>${esc(ch.t)}<small>${c.started ? (c.n ? `${c.n} question${c.n > 1 ? 's' : ''} done, about ${Math.round(100 * c.p)} % of the points` : 'learned, no question done yet') : 'not started'}</small></span><b>+${(Math.round(c.gain * 10) / 10).toFixed(1)}</b></a></li>`; }).join('')}</ul>` : ''}`;
      const cc = mkCC(mm.id);
      h += `<div class="mk-cc"><label>My CC mark <input type="text" inputmode="decimal" maxlength="5" size="5" data-cc="${mm.id}" value="${cc == null ? '' : cc}" placeholder="–" autocomplete="off"> / 20</label><p data-ccr="${mm.id}">${mkFinal(mm.id, x)}</p></div>
        <a class="btn${x.papers ? '' : ' go'}" href="#/final/${mm.id}">Final exam training</a></article>`;
    }
    h += `</div><details class="fxhow"><summary>How the mark is worked out</summary>
      <p><b>The final exam trainings lead.</b> A training of these last days weighs more than all your QCM together; it counts half as much after 5 days. A fixed exam taken again does not count, because you know its questions.</p>
      <p><b>Then your QCM, chapter by chapter.</b> Your first answer to a question counts, not the ones after you saw the correction. Each chapter weighs what it weighs in the final. Questions you already did help only as much as each prof reuses old questions.</p>
      <p><b>Chapters not started</b> count about 1 point in 5, what you get by guessing. The "+" next to a chapter is what it would add to your mark if you got 85 % of its points.</p>
      <p><b>It is an estimate, not a promise.</b> The real mark should fall in the range about 8 times out of 10, if the exam is as hard as the questions here. It has not been compared with real marks yet.</p></details>`;
    $('#app').innerHTML = h;
    document.querySelectorAll('[data-cc]').forEach(b => {
      b.oninput = () => {
        const mid = b.dataset.cc, t = b.value.trim().replace(',', '.'), v = t === '' ? null : +t, bad = v != null && !(v >= 0 && v <= 20);
        b.setAttribute('aria-invalid', bad ? 'true' : 'false');
        if (bad) { document.querySelector(`[data-ccr="${mid}"]`).innerHTML = '<span class="small">A mark between 0 and 20.</span>'; return; }
        (S.cc = S.cc || {})[mid] = { v, t: Date.now() }; save();
        document.querySelector(`[data-ccr="${mid}"]`).innerHTML = mkFinal(mid, X[mid]);
      };
    });
    if (focus) { const el = document.getElementById('mk-' + focus); if (el) el.scrollIntoView(); }
  }

  /* ---------- values to remember (Biochemistry, Physiology 2): the few that a paper asked without giving the normal range, or that
     the prof stressed, lit up first; every other normal value and formula stays folded below (sheets.js, SAM 25 Dec 2026) ---------- */
  const SHEETS = window.EFM2_SHEETS || {}, sheetOf = mid => (SHEETS[mid] || []).filter(x => !notFin(mid, sumCh(mid, x.sub, x.ch)));
  const keyVals = c => c.items.filter(x => x.k);
  const keyCard = (x, foot) => `<li class="kv${x.f ? ' f' : ''}"><b>${esc(x.t)}</b><p>${x.v.split(' · ').map(v => `<span><mark>${esc(v.replace(/(\d) (?=[a-zA-Z%°])/g, '$1\u00a0').replace(/([<>±]) /g, '$1\u00a0'))}</mark></span>`).join('')}</p><small>${[x.w ? esc(x.w[0].toUpperCase() + x.w.slice(1)) : '', x.s ? 'Came up in: ' + esc(x.s.join(', ')) : ''].filter(Boolean).join('. ')}</small>${foot || ''}</li>`;
  // the box at the top of a chapter summary
  const keyBox = (mid, sid, code) => { const c = sheetOf(mid).find(x => x.sub === sid && x.ch === code), k = c ? keyVals(c) : [];
    return k.length ? `<div class="kvbox"><h3 class="lb">Value${k.length > 1 ? 's' : ''} to remember</h3><ul class="kvs">${k.map(x => keyCard(x)).join('')}</ul><p class="small"><a href="#/sheet/${mid}">All the values to remember</a></p></div>` : ''; };
  function sheetView(mid) {
    const m = DATA[mid], mm = modMeta(mid), l = sheetOf(mid); if (!m || !l.length) return home();
    setNav('home'); crumbs(m.subs.length > 1 ? [C_S3, cMod(mm), ['Values to remember', '#/sheet/' + mid]] : [C_S3, [mm.title, '#/s3/' + mid], ['Values to remember', '#/sheet/' + mid]]);
    const nk = l.reduce((t, c) => t + keyVals(c).length, 0), rest = l.map(c => ({ sub: c.sub, ch: c.ch, items: c.items.filter(x => !x.k) })).filter(c => c.items.length), nr = rest.reduce((t, c) => t + c.items.length, 0);
    let h = `<header class="phead" style="--mc:${tc(mm.color)}"><p class="when">${esc(mm.title)} · exam ${fmtDate(mm.date)}</p><h1>Values to remember</h1>
      <p>Only the ${nk} values worth learning: those that came up in the papers, class tests and TD we have, or that the prof stressed. Learn these, not the whole list of normal values.</p>
      ${mid === 'bioc' ? '<p>In the June 2023 exam, the normal range was printed next to each lab result. It is not confirmed for this year.</p>' : ''}
      <p class="shp"><button class="btn go" type="button" id="shprint">Print this page</button></p></header>`;
    for (const s of m.subs) {
      const cs = l.filter(x => x.sub === s.id && keyVals(x).length); if (!cs.length) continue;
      if (m.subs.length > 1) h += `<h2 class="sec">${esc(s.title)}</h2>`;
      h += `<ul class="kvs" style="--cc:${tc(s.color)}">${cs.map(c => keyVals(c).map(x => keyCard(x, `<a href="${subLink(mid, s.id)}/summary/${encodeURIComponent(c.ch)}"><span class="code">${esc(c.ch)}</span>${esc(sumTitle(mid, s.id, c.ch))}</a>`)).join('')).join('')}</ul>`;
    }
    h += offLine(mid) + `<details class="shall"><summary>The other normal values and formulas <small>${nr}, only to look at</small></summary>
      <p class="small">From the course summaries, chapter by chapter. When two chapters or two profs differ, each value is given where it was taught.</p>`;
    for (const s of m.subs) {
      const cs = rest.filter(x => x.sub === s.id); if (!cs.length) continue;
      if (m.subs.length > 1) h += `<h2 class="sec">${esc(s.title)}</h2>`;
      h += `<div class="shv" style="--cc:${tc(s.color)}">${cs.map(c => {
        const title = sumTitle(mid, s.id, c.ch), vals = c.items.filter(x => !x.f), fs = c.items.filter(x => x.f);
        return `<section class="sh-ch"><h3><a href="${subLink(mid, s.id)}/summary/${encodeURIComponent(c.ch)}"><span class="code">${esc(c.ch)}</span>${esc(title)}</a></h3>
          ${vals.length ? `<table class="sh-t"><tbody>${vals.map(x => `<tr><th scope="row">${esc(x.t)}</th><td>${esc(x.v)}</td></tr>`).join('')}</tbody></table>` : ''}
          ${fs.map(x => `<p class="sh-f"><b>${esc(x.t)}</b><span>${esc(x.v)}</span></p>`).join('')}</section>`; }).join('')}</div>`;
    }
    h += `</details><p class="small sh-foot">EFM2 revision · ${esc(mm.title)} · values from the course summaries.</p>`;
    $('#app').innerHTML = h;
    $('#shprint').onclick = () => window.print();
  }

  /* ---------- the morning sheet: what to know and the traps of each chapter, to read again the morning of the exam (eve.js) ---------- */
  const EVE = window.EFM2_EVE || { ch: {}, note: {} };
  const eveOf = mid => ((EVE.ch || {})[mid] || []).filter(x => !notFin(mid, sumCh(mid, x.sub, x.ch)));
  function eveView(mid) {
    if (!mid) { const nx = MODS.find(m => daysLeft(m.date) >= 0 && eveOf(m.id).length) || MODS.find(m => eveOf(m.id).length); if (!nx) return home(); location.replace('#/eve/' + nx.id); return; }
    const m = DATA[mid], mm = modMeta(mid), l = eveOf(mid); if (!m || !l.length) return home();
    setNav('home'); crumbs(m.subs.length > 1 ? [C_S3, cMod(mm), ['The morning sheet', '#/eve/' + mid]] : [C_S3, [mm.title, '#/s3/' + mid], ['The morning sheet', '#/eve/' + mid]]);
    const n = {}; asked(mid).forEach(r => { n[r.c.sub + '|' + r.c.id] = r.n; });
    const dl = daysLeft(mm.date), nk = l.reduce((t, c) => t + c.k.length, 0), nt = l.reduce((t, c) => t + c.t.length, 0);
    const top = l.filter(c => n[c.sub + '|' + c.ch]).sort((a, b) => n[b.sub + '|' + b.ch] - n[a.sub + '|' + a.ch]).slice(0, 6);
    let trapsOnly = false; try { trapsOnly = localStorage.getItem('efm2-evet') === '1'; } catch (e) { }
    let h = `<header class="phead" style="--mc:${tc(mm.color)}"><p class="when">${esc(mm.title)} · exam ${fmtDate(mm.date)}, 11:00${dl > 0 ? ` · ${dl} day${dl > 1 ? 's' : ''} left` : dl === 0 ? ' · today' : ''}</p><h1>The morning sheet</h1>
      <p>Read it again the morning of the exam: for each chapter, what you must know (${nk} lines) and the traps to avoid (${nt}). Every line comes from the course summaries of this site; tap a chapter to open it.</p>
      <p class="shp evact"><button class="btn go" type="button" id="shprint">Print this page</button><label class="evtog"><input type="checkbox" id="evtraps"${trapsOnly ? ' checked' : ''}> Traps only</label>${sheetOf(mid).some(c => keyVals(c).length) ? `<a class="btn" href="#/sheet/${mid}">Values to remember</a>` : ''}</p></header>`;
    if (top.length) h += `<section class="evtop"><h2>Asked most by the profs</h2><p>${top.map(c => `<a href="#ev-${esc(c.sub)}-${esc(c.ch)}" data-evj="ev-${esc(c.sub)}-${esc(c.ch)}"><span class="code">${esc(c.ch)}</span>${esc(sumTitle(mid, c.sub, c.ch))}<small>${n[c.sub + '|' + c.ch]} q</small></a>`).join('')}</p></section>`;
    h += `<div class="evall${trapsOnly ? ' tonly' : ''}" id="evall">`;
    for (const s of m.subs) {
      const cs = l.filter(x => x.sub === s.id); if (!cs.length) continue;
      const note = ((EVE.note || {})[mid] || {})[s.id];
      if (m.subs.length > 1 || note) h += `<h2 class="sec">${esc(s.title)} <small>${esc(s.prof)}</small></h2>${note ? `<p class="lead evnote">${note}</p>` : ''}`;
      const F0 = FOC(mid); if (F0 && F0.sub === s.id) h += `<p class="lead evnote">Read first: ${esc(F0.what)}, with the label Priority. ${esc(F0.by[0].toUpperCase() + F0.by.slice(1))} said so, the professor has not confirmed it.</p>`;
      h += `<div class="evv" style="--cc:${tc(s.color || mm.color)}">${cs.map(c => { const k = n[s.id + '|' + c.ch];
        return `<section class="ev-ch" id="ev-${esc(s.id)}-${esc(c.ch)}"><h3><a href="${subLink(mid, s.id)}/summary/${encodeURIComponent(c.ch)}"><span class="code">${esc(c.ch)}</span><span class="t">${esc(sumTitle(mid, s.id, c.ch))}${isFoc(mid, sumCh(mid, s.id, c.ch)) ? FOCB : ''}</span>${k ? `<em class="evn" title="${k} questions in past papers and class tests">${k} q</em>` : ''}</a></h3>
          <ul class="ev-k">${c.k.map(x => `<li>${x}</li>`).join('')}</ul>
          ${c.t.length ? `<ul class="ev-t">${c.t.map(x => `<li><span class="k">Trap</span>${x}</li>`).join('')}</ul>` : ''}</section>`; }).join('')}</div>`;
    }
    h += `</div>${offLine(mid)}<p class="small sh-foot">EFM2 revision · ${esc(mm.title)} · the morning sheet, from the course summaries. When a line is not clear, open its chapter.</p>`;
    $('#app').innerHTML = h;
    $('#shprint').onclick = () => window.print();
    $('#evtraps').onchange = e => { $('#evall').classList.toggle('tonly', e.target.checked); try { localStorage.setItem('efm2-evet', e.target.checked ? '1' : '0'); } catch (x) { } };
    // the chips jump to their chapter without changing the page address
    document.querySelectorAll('[data-evj]').forEach(a => a.onclick = e => { e.preventDefault(); const t = document.getElementById(a.dataset.evj); if (t) t.scrollIntoView({ block: 'start' }); });
  }

  /* ---------- My favourites: starred questions, chapters and cards, and my own cards ---------- */
  const sumTitle = (mid, sid, k) => { const c = DATA[mid].chapters.find(x => x.id === k && x.sub === sid); return c ? c.t : ((SUMPARTS[mid + '-' + sid] || {})[k] || [])[1] || k; };
  const subColor = (mid, sid) => tc(((DATA[mid].subs.find(s => s.id === sid)) || {}).color || modMeta(mid).color);
  function favView() {
    setNav('fav'); crumbs([['My favourites', '#/fav']]);
    const qs = Object.entries(S.q).filter(([id, r]) => r && r.s && QBY[id]).map(([id]) => QBY[id]);
    const okKey = key => { const [m, sd, c] = key.split('-'); return DATA[m] && hasSum(m, sd, c); };
    const chs = favList('s:').map(k => k.slice(2)).filter(okKey);
    const cks = favList('c:').map(k => { const [key, k0] = k.slice(2).split('#'); return { key, k: cardK(k0) }; }).filter(x => okKey(x.key) && (!isMine(x.k) || myCard(x.k.slice(1))));
    const mine = myCards().filter(([, c]) => okKey(c.key)), mineBy = {};
    mine.forEach(([, c]) => { mineBy[c.key] = (mineBy[c.key] || 0) + 1; });
    let h = `<header class="phead"><h1>My favourites</h1><p>${qs.length + chs.length + cks.length ? 'What you starred, to find it again before the exam.' : 'Nothing starred yet.'} Tap ☆ on a question, on a chapter summary or on a flashcard to keep it here.</p></header>`;
    // questions, by module, in exam order
    const byMod = MODS.map(mm => ({ mm, l: qs.filter(q => q.mod === mm.id) })).filter(x => x.l.length);
    h += `<h2 class="sec">Questions <small>${qs.length}</small></h2>`;
    h += byMod.length ? `<ul class="chl favq">${byMod.map(({ mm, l }) => { const cs = [...new Set(l.map(q => q.ch))];
      return `<li style="--cc:${tc(mm.color)}"><div><span class="code">${esc(RAIL[mm.id] || mm.short)}</span><span class="t">${esc(mm.title)}<small class="pdf">${cs.map(esc).join(', ')}</small></span><span class="n">${l.length} starred</span><button class="btn go" data-fq="${mm.id}">Practise them</button></div></li>`; }).join('')}</ul>`
      : '<p class="small">No starred question. In a QCM, tap ☆ next to the question.</p>';
    h += `<h2 class="sec">Chapters <small>${chs.length}</small></h2>`;
    h += chs.length ? `<ul class="chl favc">${chs.map(key => { const [m, sd, c] = key.split('-');
      return `<li style="--cc:${subColor(m, sd)}"><div><a class="fav-a" href="${subLink(m, sd)}/summary/${encodeURIComponent(c)}"><span class="code">${esc(c)}</span><span class="t">${esc(sumTitle(m, sd, c))}<small class="pdf">${esc(modMeta(m).short)}</small></span></a>${favBtn('s:' + key, 'Unstar this chapter')}</div></li>`; }).join('')}</ul>`
      : '<p class="small">No starred chapter. On a chapter summary, tap ☆ next to its title.</p>';
    h += `<h2 class="sec">Cards <small>${cks.length}</small></h2>${cks.length ? '<div class="cdk" id="cdk"><div class="deck" id="deck"></div></div>' : '<p class="small">No starred card. On a flashcard, tap ☆ at its top.</p>'}`;
    h += `<h2 class="sec">My cards <small>${mine.length}</small></h2>`;
    h += mine.length ? `<ul class="chl favm">${Object.entries(mineBy).map(([key, n]) => { const [m, sd, c] = key.split('-');
      return `<li style="--cc:${subColor(m, sd)}"><a href="${subLink(m, sd)}/summary/${encodeURIComponent(c)}"><span class="code">${esc(c)}</span><span class="t">${esc(sumTitle(m, sd, c))}<small class="pdf">${esc(modMeta(m).short)}</small></span><span class="n">${n} card${n > 1 ? 's' : ''}</span></a></li>`; }).join('')}</ul>`
      : '<p class="small">No card of yours yet. In a chapter summary, part Flashcards, tap “+ my card”.</p>';
    $('#app').innerHTML = h;
    bindFav($('#app'), () => setTimeout(favView, 250));
    document.querySelectorAll('[data-fq]').forEach(b => b.onclick = () => { const mid = b.dataset.fq;
      startSession(mid, shuffle(qs.filter(q => q.mod === mid).map(q => q.id)), 'practice', 'Starred · ' + modMeta(mid).title, 0, '#/fav'); });
    if (!cks.length) return;
    const keys = [...new Set(cks.map(x => x.key))];
    Promise.all(keys.map(key => { const [m, sd, c] = key.split('-'); return loadSum(m, sd, c).catch(() => null); })).then(ds => {
      if (!location.hash.startsWith('#/fav') || !$('#deck')) return;
      const items = []; keys.forEach((key, i) => cks.filter(x => x.key === key).forEach(x => { const c = cardOf(ds[i], x.k); if (c) items.push({ key, k: x.k, c }); }));
      const box = $('#cdk'), color = key => { const [m, sd] = key.split('-'); return subColor(m, sd); };
      if (items.length) deck($('#deck'), items, { keep: true, label: it => { box.style.setProperty('--ac', color(it.key)); const [m, , c] = it.key.split('-'); return esc(modMeta(m).short) + ' ' + esc(c); } });
    });
  }

  function soonView(mid, sid, kind) {
    const m = DATA[mid], mm = modMeta(mid); if (!m) return semView();
    const s = m.subs.find(x => x.id === sid) || m.subs[0];
    setNav('home');
    const pre = m.subs.length > 1 ? [C_S3, cMod(mm), [s.title, subLink(mid, s.id)]] : [C_S3, [s.title, subLink(mid, s.id)]];
    const pk = kind === 'cases' ? PK.cas : PK.gen;
    crumbs(pre.concat([[kind === 'summary' ? 'Summary' : pk.t, '#']]));
    if (kind !== 'summary' && !extraOk(mid)) {   // they exist, they did not come
      $('#app').innerHTML = `<header class="phead sub" style="--mc:${tc(s.color)}"><h1>${pk.long}</h1><p>${esc(s.title)}, ${esc(s.prof)}</p></header><div class="soonbox"><div><b>These questions did not load.</b><p>Check your connection, then try again.</p><p><button class="btn go" type="button">Try again</button></p></div></div>`;
      $('#app .btn.go').onclick = () => { delete _xf[mid]; route(); }; return;
    }
    const chs = m.chapters.filter(c => c.sub === s.id);
    $('#app').innerHTML = `<header class="phead sub" style="--mc:${tc(s.color)}"><h1>${kind === 'summary' ? 'Course summary' : pk.long}</h1><p>${esc(s.title)}, ${esc(s.prof)}</p></header>
      <div class="soonbox">${kind === 'summary' ? IC.book : IC.spark}<div><b>${kind === 'summary' ? 'The interactive summaries are the next step.' : 'They are being written, chapter by chapter.'}</b>
      <p>${kind === 'summary' ? 'Each chapter will open here, built from the best parts of your printed guides, with the source lecture written on it.' : 'They are written from the slides of each chapter, in the way the prof asks, and kept apart from the real exam questions.'}</p>
      <a class="btn pri" href="${subLink(mid, s.id)}/exam">Do the prof exam questions now</a></div></div>
      <h2 class="sec">What will be here</h2><ul class="chl">${chs.map(c => `<li style="--cc:${tc(s.color)}"><span class="code">${esc(c.id)}</span><span class="t">${esc(c.t)}</span><span class="n">soon</span></li>`).join('')}</ul>`;
  }

  function modView(mid, fixedSub, onlyCh, prac, mt) {
    if (!DATA[mid]) return home();
    // practice modes: the same screen over the AI questions (prac 'gen') or the clinical cases (prac 'cas')
    if (prac === true) prac = 'gen';
    const m = prac ? Object.assign({}, DATA[mid], { q: prac === 'cas' ? DATA[mid].cq : prac === 'td' ? DATA[mid].tq : DATA[mid].gq }) : DATA[mid];
    const pk = PK[prac] || PK.gen, ppath = prac ? '/' + pk.path : '/exam';
    setNav('home');
    const mm = MODS.find(x => x.id === mid) || {};
    const p = mt ? mtprefs(mt) : prac ? gprefs(mid, prac) : prefs(mid);
    const again = () => modView(mid, fixedSub, null, prac, mt);
    const inMt = q => !mt || mt.chs.includes(q.ch);
    const fs = fixedSub && m.subs.find(x => x.id === fixedSub);
    if (fs && p.sub !== fs.id) { p.sub = fs.id; p.chs = null; }
    if (onlyCh === 'priority') { onlyCh = null; const l = m.chapters.filter(c => c.sub === p.sub && isFoc(mid, c.id)).map(c => c.id); p.chs = l.length ? l : null; save(); history.replaceState(null, '', subLink(mid, p.sub) + ppath); }
    // a chapter without any question yet: show the whole sub-module instead of an empty list
    const emptyCh = onlyCh && m.chapters.some(c => c.id === onlyCh && c.sub === p.sub) && !m.q.some(q => q.ch === onlyCh) ? chapter(m, onlyCh) : null;
    if (emptyCh) { p.chs = null; save(); history.replaceState(null, '', subLink(mid, p.sub) + ppath); }
    if (onlyCh && !emptyCh && m.chapters.some(c => c.id === onlyCh && c.sub === p.sub)) {
      p.chs = [onlyCh];
      if (!m.q.some(q => q.ch === onlyCh && p.cats.includes(q.cat))) p.cats = [...new Set(p.cats.concat(m.q.filter(q => q.ch === onlyCh).map(q => q.cat)))];
      save(); history.replaceState(null, '', subLink(mid, p.sub) + ppath); }
    const back = mt ? '#/mt/' + mt.id : fs ? subLink(mid, fs.id) + ppath : '#/m/' + mid;
    if (mt) crumbs([C_S3, cMod(mm), [mt.short, back]]);
    else if (fs) crumbs((m.subs.length > 1 ? [C_S3, cMod(mm), [fs.title, subLink(mid, fs.id)]] : [C_S3, [fs.title, subLink(mid, fs.id)]]).concat([[prac ? pk.t : 'Exam questions', back]]));
    else crumbs([C_S3, cMod(mm), ['All questions', back]]);
    // SAM (20 Dec 2026): an option mixes the prof questions and the AI questions of the same chapters; each question
    // says at its top whether it is a prof or an AI question. Prof page: the AI questions are added; AI page: the prof ones
    // (with the sources and keys chosen on the prof page)
    const canMix = !prac || prac === 'gen', mixOn = canMix && !!p.mix;
    const other = !canMix ? [] : prac ? DATA[mid].q : DATA[mid].gq;
    const op = prac ? Object.assign({}, p, { cats: prefs(mid).cats, ks: prefs(mid).ks }) : Object.assign({}, p, { cats: ['gen'], ks: ['gen'] });
    const chOrd = {}; m.chapters.forEach((c, i) => chOrd[c.id] = i);
    const all = mixOn ? m.q.concat(other.filter(q => op.cats.includes(q.cat) && op.ks.includes(q.ks))) : m.q;
    let pool = filtered(m, p, true);
    if (mixOn) pool = pool.concat(filtered(m, op, true, other)).map((q, i) => [q, i]).sort((x, y) => (chOrd[x[0].ch] - chOrd[y[0].ch]) || (x[1] - y[1])).map(x => x[0]);
    const nOther = canMix ? other.filter(q => (p.sub === 'all' || q.sub === p.sub) && inMt(q) && op.cats.includes(q.cat) && op.ks.includes(q.ks)).length : 0;
    const chsAll = m.chapters.filter(c => (p.sub === 'all' || c.sub === p.sub) && (!mt || mt.chs.includes(c.id)));
    // nothing chosen yet: every chapter, without the ones that are not on the final
    const offHere = mt ? [] : chsAll.filter(c => notFin(mid, c.id)), sel = new Set(p.chs || chsAll.filter(c => !offHere.includes(c)).map(c => c.id));
    const sel2 = pool.filter(q => sel.has(q.ch));
    const chip = (grp, val, label, on, n) => `<label class="chip ${on ? 'on' : ''}"><input type="checkbox" data-${grp}="${val}" ${on ? 'checked' : ''}>${label}${n != null ? ` <span class="small">${n}</span>` : ''}</label>`;
    const radio = (val, label) => `<label class="chip ${p.which === val ? 'on' : ''}"><input type="radio" name="which" data-which="${val}" ${p.which === val ? 'checked' : ''}>${label}</label>`;
    const inSub = q => (p.sub === 'all' || q.sub === p.sub) && inMt(q);
    const scope = (fs ? m.q.filter(q => q.sub === fs.id) : m.q).filter(q => (sel.has(q.ch) || (!mt && !notFin(mid, q.ch))) && p.cats.includes(q.cat) && p.ks.includes(q.ks));
    const v = vit(scope), now = Date.now();
    const dueIds = scope.filter(q => isDue(S.q[q.id], now)).map(q => q.id);
    const cnt = (f) => m.q.filter(f).length;
    let h = mt ? `<header class="phead" style="--mc:${tc(mm.color)}"><p class="when">${esc(m.title)} · ${esc(mt.short)}</p><h1>${esc(mt.title)}</h1><p>${esc(mt.what)}. Only the questions of these chapters.</p></header>`
      : fs ? `<header class="phead sub" style="--mc:${tc(fs.color)}"><p class="when">${esc(mm.title)} · exam ${fmtDate(mm.date)}</p><h1>${prac ? pk.long : 'Prof exam questions'}</h1><p>${prac === 'td' ? 'The tutorials done in class with ' + esc([...new Set(m.q.filter(q => q.sub === fs.id).flatMap(q => (q.src[0] || '').split(' · ')[2] ? q.src[0].split(' · ')[2].split(' / ') : []))].join(' and ') || fs.prof) + ', case by case: the results come one step at a time, as in the TD' : prac === 'cas' ? 'Patients built on the slides of ' + esc(fs.prof) + ': read the case, then answer its questions' : prac ? 'Written by AI from the slides of ' + esc(fs.prof) + ', in the way the prof asks. Apart from the real exam questions' : esc(fs.title) + ', ' + esc(fs.prof)}</p></header>`
      : `<header class="phead" style="--mc:${tc(mm.color)}"><p class="when">${fmtDate(mm.date)}, 11:00${daysLeft(mm.date) > 0 ? ` · ${nDays(daysLeft(mm.date))} left` : daysLeft(mm.date) === 0 ? ' · today' : ''}</p><h1>${esc(m.title)}</h1><p>${m.subs.map(s => esc(s.title) + ', ' + esc(s.prof)).join('; ')}</p></header>`;
    // a midterm page also opens the AI questions and the clinical cases of its chapters
    if (mt) { const xs = []; for (const s of m.subs) for (const k of ['gen', 'cas']) { const n = DATA[mid][k === 'cas' ? 'cq' : 'gq'].filter(q => q.sub === s.id && mt.chs.includes(q.ch)).length; if (n) xs.push(`<a class="btn ghost" href="${subLink(mid, s.id)}/${PK[k].path}">${esc(PK[k].t)} · ${esc(s.title)} <span class="small">${n}</span></a>`); }
      if (xs.length) h += `<div class="mtx">${xs.join('')}</div>`; }
    if (!fs && !mt) h += `<div class="tabs" role="tablist">${[['all', 'All']].concat(m.subs.map(s => [s.id, s.title])).map(([id, t]) => `<button role="tab" aria-selected="${p.sub === id}" class="${p.sub === id ? 'on' : ''}" data-sub="${id}">${esc(t)}</button>`).join('')}</div>`;
    // the launch panel: your vitals on these questions, one main button
    const which = { all: '', new: 'new only', bad: 'my mistakes', star: 'starred', due: 'to review' }[p.which];
    const fsum = [`${offHere.length && !p.chs ? 'every chapter of the final' : sel.size === chsAll.filter(c => all.some(q => q.ch === c.id)).length ? 'all chapters' : sel.size + ' chapter' + (sel.size > 1 ? 's' : '')}`, which, mixOn ? (prac ? '+ prof questions' : '+ AI questions') : '', p.order === 'rand' ? 'shuffled' : '', p.bal !== false ? 'exam: same number per chapter' : ''].filter(Boolean).join(' · ');
    const live = SESS && !SESS.done && SESS.mod === mid && (!(fs || mt) || SESS.back === back);
    // SAM (27 Dec 2026): a short set with the answer after each question, not always every question of the page
    const sizes = [10, 20, 30, 50].filter(n => n < sel2.length), pn = sizes.includes(p.pn) ? p.pn : 0, hotQ = prac ? { ids: [] } : mostAsked(sel2), hotIds = hotQ.ids;
    h += `<section class="launch">
      <div class="lv"><div class="lv-big"><span class="lv-n${v.ans ? '' : ' dim'}">${v.mem}<small>%</small></span><span class="lv-l">in memory</span></div>
        <dl class="lv-s"><div><dt>Done</dt><dd>${v.ans}<small>/${v.n}</small></dd></div><div><dt>Points</dt><dd>${v.ans ? fp(v.pts) + '<small>/' + v.ans + '</small>' : '—'}</dd></div><div class="${v.due ? 'warn' : ''}"><dt>To review</dt><dd>${v.due}</dd></div></dl></div>
      <div class="la">
        ${live ? `<a class="btn go" href="#/q">Continue <span class="small">${SESS.i + 1}/${SESS.ids.length}</span></a>` : ''}
        ${!mt && fs && prac !== 'td' && prac !== 'cas' ? `<a class="btn${live ? '' : ' go'}" href="${PASS.link(mid, fs.id, p.chs && p.chs.length && p.chs.length < 6 ? chsAll.filter(c => sel.has(c.id)).map(c => c.id) : null)}">New questions, never the same</a>` : ''}
        ${sizes.length ? `<div class="la-n"><span id="lan">How many questions, with the answer after each one</span><div class="seg" role="group" aria-labelledby="lan">${sizes.concat(0).map(n => `<button type="button" data-pn="${n}" class="${n === pn ? 'on' : ''}" aria-pressed="${n === pn}">${n || 'All'}</button>`).join('')}</div></div>` : ''}
        <button class="btn ${live || (!mt && fs && prac !== 'td' && prac !== 'cas') ? '' : 'go'}" data-go="practice" ${sel2.length ? '' : 'disabled'}>Start · ${pn || sel2.length} question${(pn || sel2.length) === 1 ? '' : 's'}</button>
        ${hotIds.length > 4 ? `<button class="btn hotb" data-hot="1"><b>×${hotQ.min}+</b> The ${hotIds.length} questions that come back the most</button>` : ''}
        <div class="la2">${dueIds.length ? `<button class="lk" data-due="1">Review the ${dueIds.length} fading</button>` : ''}<button class="lk" data-go="exam" ${sel2.length ? '' : 'disabled'}>${examLbl(p, sel2.length)}</button></div>
        <p class="lsum">${esc(fsum)} · <a href="#/radar/${mid}">Most asked chapters</a></p></div>
    </section>`;
    if (emptyCh) h += `<p class="nomatch">${esc(emptyCh.id)} ${esc(emptyCh.t)} has no ${prac === 'td' ? 'TD' : prac === 'cas' ? 'clinical case' : prac ? 'AI' : 'prof'} question yet. Here are the other chapters.</p>`;
    else if (!sel2.length) h += `<p class="nomatch">No question matches your choices. <button class="lk" data-reset="1">Show all the questions</button></p>`;
    // options, folded: sources, key, which questions, order, exam length
    h += `<details class="opts-box" ${p.open ? 'open' : ''} id="fbox"><summary>Options</summary><div class="ob">
      ${prac ? '' : `<div class="og"><span class="ol">Sources</span><div>${Object.entries(CAT).filter(([k]) => !['gen', 'cas', 'td'].includes(k)).map(([k, v]) => chip('cat', k, v, p.cats.includes(k), cnt(q => q.cat === k && inSub(q)))).join('')}</div></div>
      <div class="og"><span class="ol">Answer key</span><div>${Object.entries(KS).filter(([k]) => k !== 'gen' && k !== 'td').map(([k, v]) => chip('ks', k, v[1], p.ks.includes(k), cnt(q => q.ks === k && inSub(q)))).join('')}</div></div>`}
      ${canMix && nOther ? `<div class="og"><span class="ol">Mix</span><div><label class="chip ${mixOn ? 'on' : ''}"><input type="checkbox" data-mix="1" ${mixOn ? 'checked' : ''}>${prac ? 'Add the prof exam questions' : 'Add the AI questions'} <span class="small">${nOther}</span></label><span class="small">Each question says at its top: prof or AI.</span></div></div>` : ''}
      <div class="og"><span class="ol">Questions</span><div>${radio('all', 'All')}${radio('new', 'New')}${radio('due', 'To review')}${radio('bad', 'My mistakes')}${radio('star', '★ Starred')}</div></div>
      <div class="og"><span class="ol">Order</span><div><label class="chip ${p.order === 'course' ? 'on' : ''}"><input type="radio" name="ord" data-order="course" ${p.order === 'course' ? 'checked' : ''}>Course order</label><label class="chip ${p.order === 'rand' ? 'on' : ''}"><input type="radio" name="ord" data-order="rand" ${p.order === 'rand' ? 'checked' : ''}>Shuffled</label></div></div>
      <div class="og"><span class="ol">Why?</span><div><label class="chip ${WHY.first() ? 'on' : ''}"><input type="checkbox" data-why="1" ${WHY.first() ? 'checked' : ''}>Say it out loud first</label><span class="small">After your answer, some questions ask you why. The correction opens when you have answered out loud.</span></div></div>
      <div class="og"><span class="ol">Exam mode</span><div><select id="exn" class="pick" aria-label="Number of questions">${[10, 20, 40, 60].map(n => `<option value="${n}" ${p.n == n ? 'selected' : ''}>${n} questions</option>`).join('')}<option value="0" ${p.n == 0 ? 'selected' : ''}>all questions</option></select>
        <select id="exm" class="pick" aria-label="Time">${[15, 30, 60].map(n => `<option value="${n}" ${p.min == n ? 'selected' : ''}>${n} min</option>`).join('')}</select>
        <label class="chip ${p.bal !== false ? 'on' : ''}"><input type="checkbox" data-bal="1" ${p.bal !== false ? 'checked' : ''}>Same number per chapter</label><span class="small">No correction until the end.${p.bal !== false ? ' 40 questions on 10 chapters = 4 each; a chapter with fewer gives its share to the others.' : ''}</span></div></div>
      <div class="og"><span class="ol">Exam style</span><div><label class="chip ${p.ev !== false ? 'on' : ''}"><input type="radio" name="evs" data-ev="1" ${p.ev !== false ? 'checked' : ''}>Evalbox, like the real exam</label><label class="chip ${p.ev === false ? 'on' : ''}"><input type="radio" name="evs" data-ev="0" ${p.ev === false ? 'checked' : ''}>One by one</label>
        <span class="small">${p.ev !== false ? 'All the questions in one long list, with one clock for the whole exam. You can change any answer until you submit.' : 'One question on the screen at a time. You can go back and change any answer until you submit.'}</span></div></div>
      ${prac ? '' : `<div class="og leg"><span class="ol">Badges</span><div class="small"><p><span class="ks off">Official key</span> the prof's key. <span class="ks sl">Checked on the slides</span> no official key, answer from the course. <span class="ks warn">⚠ Uncertain</span> key disputed: read the note.</p>
        <p>Every question has 4 options; when the paper had 5, a wrong one was left out. Some questions have several right answers: tick all of them.</p></div></div>`}
    </div></details>`;
    // the TD page: one line per tutorial, done in the order of the class
    if (prac === 'td') {
      const tds = []; for (const q of all) { if (p.sub !== 'all' && q.sub !== p.sub) continue; let t = tds.find(x => x.k === q.src[0]); if (!t) tds.push(t = { k: q.src[0], qs: [] }); t.qs.push(q); }
      h += `<section class="tdl"><h2 class="sec">The tutorials</h2><ul class="chl">${tds.map((t, i) => { const [n, tt, pr] = t.k.split(' · '), st = qStats(t.qs), nc = new Set(t.qs.filter(q => q.tdc).map(q => q.tdc)).size;
        return `<li style="--cc:${tc(fs ? fs.color : mm.color)}"><a href="#" data-td="${i}"><span class="code">${esc(n.replace('TD ', 'TD'))}</span><span class="t">${esc(tt)}${t.qs.every(q => notFin(mid, q.ch)) ? NOFB : ''}<small>${esc(pr || '')}</small></span><span class="n">${nc ? nc + ' patient' + (nc > 1 ? 's' : '') + ', ' : ''}${t.qs.length} q${st.ans ? ' · ' + ptsTxt(st.pts, st.ans) : ''}</span></a></li>`; }).join('')}</ul></section>`;
      setTimeout(() => $('#app').querySelectorAll('[data-td]').forEach(a => a.onclick = e => { e.preventDefault(); const t = tds[+a.dataset.td]; startSession(mid, t.qs.map(q => q.id), 'practice', t.k.split(' · ').slice(0, 2).join(' · '), 0, back); }));
    }
    // chapters to include (a button picks just the chapters on the final, when there are some here)
    const finIds = mt && mt.fin ? [] : chsAll.filter(c => finOf(mid, c.id) && all.some(q => q.ch === c.id)).map(c => c.id);
    const focIds = mt ? [] : chsAll.filter(c => isFoc(mid, c.id) && all.some(q => q.ch === c.id)).map(c => c.id);
    h += `<section class="chbox"><div class="chh"><b>Chapters</b><span class="sp"></span>${finIds.length || offHere.length ? `<button class="lk finbtn" data-fin="1">Only the final ones</button>` : ''}${focIds.length ? `<button class="lk finbtn" data-foc="1" title="To work on first, says ${esc(FOC(mid).by)}">Only the priority ones</button>` : ''}<button class="lk" data-all="1">All</button><button class="lk" data-none="1">None</button></div><ul class="chs" role="group" aria-label="Chapters to include">`;
    let lastSub = null;
    for (const c of chsAll) {
      const qs = all.filter(q => q.ch === c.id);
      const n = pool.filter(q => q.ch === c.id).length;
      const s = sub(m, c.sub);
      if (p.sub === 'all' && c.sub !== lastSub) { h += `<li class="grp" role="heading" aria-level="3" style="--cc:${tc(s.color)}">${esc(s.title)} · ${esc(s.prof)}</li>`; lastSub = c.sub; }
      const cv = vit(qs), on = sel.has(c.id);
      h += `<li class="${qs.length ? '' : 'off'}${on && qs.length ? ' on' : ''}${finOf(mid, c.id) && !(mt && mt.fin) ? ' fin' : notFin(mid, c.id) ? ' nofin' : ''}" data-ch="${c.id}" style="--cc:${tc(s.color)}" role="checkbox" aria-checked="${on}" tabindex="${qs.length ? 0 : -1}"><span class="tick" aria-hidden="true"></span><span class="code">${esc(c.id)}</span><span class="t">${esc(c.t)}${mt && mt.fin ? '' : finB(mid, c.id)}</span>
        <span class="n">${qs.length && !n ? 'off in Options' : qs.length ? `${n} q${cv.ans ? ` · <i class="mm" style="--m:${cv.mem}%"></i>${cv.mem}%` : ''}` : 'none yet'}</span></li>`;
    }
    h += `</ul></section>`;
    $('#app').innerHTML = h;
    const app = $('#app');
    $('#fbox').ontoggle = e => { p.open = e.target.open; save(); };
    app.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => { p.sub = b.dataset.sub; p.chs = null; save(); again(); });
    app.querySelectorAll('[data-cat]').forEach(b => b.onchange = () => { const v = b.dataset.cat; p.cats = b.checked ? [...new Set([...p.cats, v])] : p.cats.filter(x => x !== v); save(); again(); });
    app.querySelectorAll('[data-ks]').forEach(b => b.onchange = () => { const v = b.dataset.ks; p.ks = b.checked ? [...new Set([...p.ks, v])] : p.ks.filter(x => x !== v); save(); again(); });
    app.querySelectorAll('[data-which]').forEach(b => b.onchange = () => { p.which = b.dataset.which; save(); again(); });
    app.querySelectorAll('[data-mix]').forEach(b => b.onchange = () => { p.mix = b.checked; save(); again(); });
    app.querySelectorAll('[data-pn]').forEach(b => b.onclick = () => { p.pn = +b.dataset.pn; save(); again(); const x = $(`#app [data-pn="${b.dataset.pn}"]`); if (x) x.focus({ preventScroll: true }); });
    app.querySelectorAll('[data-why]').forEach(b => b.onchange = () => { WHY.setFirst(b.checked); again(); });
    app.querySelectorAll('[data-bal]').forEach(b => b.onchange = () => { p.bal = b.checked; save(); again(); });
    app.querySelectorAll('[data-ev]').forEach(b => b.onchange = () => { p.ev = b.dataset.ev === '1'; save(); again(); });
    app.querySelectorAll('[data-order]').forEach(b => b.onchange = () => { p.order = b.dataset.order; save(); again(); });
    app.querySelectorAll('li[data-ch]').forEach(li => li.onclick = (e) => {
      if (li.classList.contains('off')) return;
      const cur = new Set(sel);
      const id = li.dataset.ch; cur.has(id) ? cur.delete(id) : cur.add(id);
      p.chs = [...cur]; save(); again();
    });
    app.querySelectorAll('li[data-ch]').forEach(li => li.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); li.click(); } });
    const db = app.querySelector('[data-due]');
    if (db) db.onclick = () => startSession(mid, dueIds, 'practice', 'Review · ' + m.title + (fs ? ' · ' + fs.title : ''), 0, back);
    const hb = app.querySelector('[data-hot]');
    if (hb) hb.onclick = () => startSession(mid, pn ? hotIds.slice(0, pn) : hotIds, 'practice', 'Most asked · ' + m.title + (fs && m.subs.length > 1 ? ' · ' + fs.title : ''), 0, back);
    app.querySelector('[data-all]').onclick = () => { p.chs = offHere.length ? chsAll.map(c => c.id) : null; save(); again(); };
    const fb = app.querySelector('[data-fin]');
    if (fb) fb.onclick = () => { p.chs = offHere.length ? null : finIds.slice(); save(); again(); };
    const fo = app.querySelector('[data-foc]');
    if (fo) fo.onclick = () => { p.chs = focIds.slice(); save(); again(); };
    const rs = app.querySelector('[data-reset]');
    if (rs) rs.onclick = () => { const d = prac ? { cats: [prac], ks: prac === 'td' ? ['td', 'sl', 'warn'] : ['gen'] } : { cats: ['exam', 'class', 'bank', 'set'].concat(mt ? ['other'] : []), ks: ['off', 'sl', 'warn'] }; Object.assign(p, d, { chs: mt ? mt.def.slice() : null, which: 'all' }); save(); again(); };
    app.querySelector('[data-none]').onclick = () => { p.chs = []; save(); again(); };
    app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => {
      const exam = b.dataset.go === 'exam';
      p.n = +$('#exn').value; p.min = +$('#exm').value; save();
      let ids = sel2.map(q => q.id);
      if (exam) { ids = p.n && p.bal !== false ? balanced(ids, p.n) : byCase(ids); if (p.n) ids = cutCases(ids, p.n); }
      else { if (pn) ids = fewer(ids, pn); if (p.order === 'rand') ids = byCase(ids); }
      startSession(mid, ids, exam ? 'exam' : 'practice', (exam ? 'Exam · ' : '') + (mixOn ? 'Prof + AI · ' : prac ? pk.t + ' · ' : '') + (mt ? mt.short : m.title + (p.sub !== 'all' ? ' · ' + sub(m, p.sub).title : '')), exam ? examMin(p, ids.length) : 0, back, exam && p.ev !== false);
    });
  }

  // shuffle, but the questions of one TD patient stay together and in order (each one gives new results)
  function byCase(ids) {
    const g = [], at = {};
    for (const id of ids) { const k = (QBY[id] && QBY[id].tdc) || id; if (!(k in at)) { at[k] = g.length; g.push([]); } g[at[k]].push(id); }
    return shuffle(g).flat();
  }
  // n questions out of ids, in the order of ids: never seen or missed last time first, then the others; the same number per
  // chapter when it can. The questions of one patient stay together: the last one that does not fit is left out.
  function fewer(ids, n) {
    const units = new Map();
    for (const id of ids) { const q = QBY[id], k = q.tdc || (q.case ? q.ch + q.case : id); if (!units.has(k)) units.set(k, { ch: q.ch, ids: [] }); units.get(k).ids.push(id); }
    const todo = u => u.ids.some(id => { const r = S.q[id]; return !r || !r.a || !r.l; });
    const all = shuffle([...units.values()]), got = new Set(), per = {}; let tot = 0;
    for (const tier of [all.filter(todo), all.filter(u => !todo(u))]) for (;;) {
      const fit = tier.filter(u => !got.has(u) && tot + u.ids.length <= n); if (!fit.length) break;
      const u = fit.reduce((a, b) => (per[b.ch] || 0) < (per[a.ch] || 0) ? b : a);
      got.add(u); per[u.ch] = (per[u.ch] || 0) + u.ids.length; tot += u.ids.length;
    }
    if (!tot && all.length) got.add(all[0]);   // every patient has more questions than asked
    const keep = new Set([...got].flatMap(u => u.ids));
    return ids.filter(id => keep.has(id));
  }
  // the exam asked for (10, 20, 40, 60 or all, in 15, 30 or 60 min) and what there really is: fewer questions get
  // the same pace, rounded up to 5 min (40 questions in 60 min → 29 questions in 45 min)
  function examMin(p, real) { return p.n && real < p.n ? Math.max(5, Math.ceil(p.min * real / p.n / 5) * 5) : p.min; }
  function examLbl(p, have) {
    const real = p.n ? Math.min(p.n, have) : have;
    return `Exam, ${real} question${real === 1 ? '' : 's'} in ${examMin(p, real)} min${p.n && have < p.n ? ` <span class="small" style="margin-left:.35em">(all there are)</span>` : ''}`;
  }
  // SAM (20 Dec 2026): an exam of n questions takes the same number from each chapter (40 on 10 chapters = 4 each).
  // A chapter with fewer questions gives what it lacks to the others; when the 'per chapter' share is not whole, the
  // extra questions go to chapters drawn at random. With the prof and AI questions mixed, each chapter's share is split
  // half and half when it can. A TD patient's questions stay together. The exam comes out shuffled.
  function balanced(ids, n) {
    const units = [], at = {};
    for (const id of ids) { const q = QBY[id]; if (!q) continue; const k = q.tdc || id; if (!(k in at)) { at[k] = units.length; units.push({ ch: q.ch, ai: q.cat === 'gen' || q.cat === 'cas', ids: [] }); } units[at[k]].ids.push(id); }
    const chs = {};
    for (const u of shuffle(units)) { const c = chs[u.ch] = chs[u.ch] || { have: 0, quota: 0, side: [[], []] }; c.side[u.ai ? 1 : 0].push(u); c.have += u.ids.length; }
    const keys = shuffle(Object.keys(chs));
    let left = Math.min(n, keys.reduce((t, k) => t + chs[k].have, 0));
    while (left > 0) {
      const open = keys.filter(k => chs[k].quota < chs[k].have);
      if (!open.length) break;
      const share = Math.floor(left / open.length);
      if (!share) { for (const k of open.slice(0, left)) { chs[k].quota++; left--; } break; }
      for (const k of open) { const c = chs[k], g = Math.min(share, c.have - c.quota); c.quota += g; left -= g; }
    }
    const out = [], rest = [];
    for (const k of keys) {
      const c = chs[k]; let got = 0, s = Math.random() < .5 ? 0 : 1;
      while (got < c.quota && (c.side[0].length || c.side[1].length)) {
        if (!c.side[s].length) s = 1 - s;
        const sd = c.side[s], j = sd.findIndex(u => got + u.ids.length <= c.quota);
        if (j < 0) { if (!c.side[1 - s].some(u => got + u.ids.length <= c.quota)) break; s = 1 - s; continue; }
        const u = sd.splice(j, 1)[0]; out.push(u); got += u.ids.length; s = 1 - s;
      }
      rest.push(...c.side[0], ...c.side[1]);
    }
    // a TD patient too big for a share: fill the exam up with what is left
    let tot = out.reduce((t, u) => t + u.ids.length, 0);
    for (const u of shuffle(rest)) { if (tot >= n) break; if (tot + u.ids.length <= n) { out.push(u); tot += u.ids.length; } }
    return shuffle(out).flatMap(u => u.ids);
  }
  function cutCases(ids, n) {
    const out = [];
    for (let i = 0; i < ids.length && out.length < n; ) { const k = QBY[ids[i]] && QBY[ids[i]].tdc; let j = i + 1; if (k) while (j < ids.length && QBY[ids[j]].tdc === k) j++; out.push(...ids.slice(i, j)); i = j; }
    return out;
  }
  const cap = t => t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
  // who wrote the question, at the top of every question (SAM, 20 Dec 2026: to know what matters when prof and AI are mixed)
  const WHO = { exam: ['prof', 'Prof question', 'real exam'], class: ['prof', 'Prof question', 'class test'], bank: ['prof', 'Prof question', "prof's training bank"], td: ['prof', 'Prof question', 'TD correction'],
    set: ['prof', 'Prof question', "the prof's question set"], nc: ['oth', 'Practice test', 'author not confirmed'], other: ['oth', 'Mock or student question', 'not from the prof'], gen: ['ai', 'AI question', "written by AI in the prof's style"], cas: ['ai', 'AI clinical case', 'written by AI from the slides'] };
  // q.v = the real prof question that an AI question copies (build/ai/var)
  const whoOf = q => MOCK.who(q) || (q.nc && WHO.nc) || (q.v ? ['ai', 'AI question', q.sub === 'art' ? 'written like the real History questions' : 'close copy of a real prof question'] : WHO[q.cat]) || WHO.other;
  function whoTag(q, short) {
    const w = whoOf(q);
    return short ? `<span class="who ${w[0]} s">${w[0] === 'ai' ? 'AI' : w[0] === 'prof' ? 'Prof' : 'Other'}</span>` : `<div class="who ${w[0]}"><b>${w[1]}</b><span>${w[2]}</span></div>`;
  }
  // the order of the options: at random every time a question comes, no setting (SAM, 30 Dec 2026). Numbers move too; only
  // "all of the above" stays at the end, or it would make no sense. Never the order of the last time on this device, and
  // the right answers never all in the same places again. In a duel: another order for each duel, the same for every player.
  const ENDS = /^\W*(all|none|both) of (the (above|following)|these)\W*$/i, OKEY = 'efm2-ord';
  let _ord = null, _ordT = null;
  const ordOf = () => { if (!_ord) { try { _ord = JSON.parse(localStorage.getItem(OKEY) || 'null'); } catch (e) { } if (!_ord || typeof _ord !== 'object') _ord = {}; } return _ord; };
  function permOf(q, du) {
    const all = q.o.map((_, k) => k), end = all.filter(k => ENDS.test(q.o[k])), base = all.filter(k => !end.includes(k));
    if (du) return DUEL.order(du, q.id, base).concat(end);
    const M = ordOf(), old = String(M[q.id] || ''), spots = s => q.a.map(o => s.indexOf(o)).sort().join('');
    const move = base.some(k => q.a.includes(k)) && base.some(k => !q.a.includes(k));   // the right answers can change places
    let p = shuffle(base).concat(end);
    if (old.length === p.length) for (let n = 0; n < 40 && (p.join('') === old || move && spots([...old].map(Number)) === spots(p)); n++) p = shuffle(base).concat(end);
    M[q.id] = p.join('');
    if (!_ordT) _ordT = setTimeout(() => { _ordT = null; try { localStorage.setItem(OKEY, JSON.stringify(M)); } catch (e) { } }, 0);
    return p;
  }
  // practice opened again: the questions without an answer and without a tick get a new order. An exam stays as it is.
  let _qIn = false;
  function mixAgain() {
    if (_qIn || DEMO || !SESS || SESS.mode !== 'practice' || SESS.done || SESS.rv) return;
    for (const id of SESS.ids) if (QBY[id] && !SESS.chk[id] && !(SESS.sel[id] || []).length) SESS.perm[id] = permOf(QBY[id]);
    try { localStorage.setItem(SKEY, JSON.stringify(SESS)); } catch (e) { }   // not saveSess(): a newer session of another device must still win
  }
  // ev: an exam in the Evalbox style (a preparation page, then every question in one list): SAM, 20 and 28 Dec 2026
  let _over = 0;
  function startSession(mid, ids, mode, title, min, back, ev, fx, more) {
    // an exam still running is not thrown away by one tap
    const X = SESS, dn = X && X.mode === 'exam' && !X.done && (!X.ev || X.go) && !(X.dur && evLeft() <= 0) ? X.ids.filter(id => (X.sel[id] || []).length).length : 0;
    if (dn && Date.now() - _over > 8000) { _over = Date.now(); return toast(`You are in the middle of an exam: ${X.title.replace(/^Exam · /, '')}, ${dn} of ${X.ids.length} answered. Tap again to drop it and start this one.`, true); }
    _over = 0;
    title = title.split(' · ').filter((x, i, a) => a.indexOf(x) === i).join(' · ');
    ids = ids.filter(id => QBY[id]);   // a question taken off the site since
    const perm = {};
    for (const id of ids) perm[id] = permOf(QBY[id], more && more.du);
    SESS = { mod: mid, ids, i: 0, mode, title, perm, sel: {}, chk: {}, start: Date.now(), made: Date.now(), dur: min ? min * 60000 : 0, done: false, hint: prefs(mid).hint, back: back || (SESS && SESS.back) || '#/m/' + mid };
    if (ev && mode === 'exam') Object.assign(SESS, { ev: 1, go: 0, cm: {} });
    if (more) Object.assign(SESS, more);   // du: the duel this exam belongs to
    if (fx) SESS.fx = fx;   // a paper of the final exam trainer: { k: which paper, pt: [{ p: part, n: questions }] }
    saveSess(); _qIn = true;
    // the end screens are shown at #/q too: setting the same hash fires no hashchange, so draw the question directly
    if (location.hash === '#/q') route(); else location.hash = '#/q';
  }

  /* ---------- the question screen, drawn like the Evalbox exam app (SAM, 20 Dec 2026) ----------
     Evalbox (the exam platform of the faculty): a blue bar with the exam clock, options as wide rows with a check box.
     The exam itself is one long list, "Question 2 / 30", with every question under the other (SAM, 28 Dec 2026, from the
     real Evalbox; before, the site showed one question at a time with its own countdown). Any answer can be changed until
     Submit, and the exam is submitted as it is when the clock reaches 0. Before: a preparation page; after: the result.
     SESS.ev = 1 for an exam in the Evalbox style: go (started), i (the last question touched), cm {id: comment},
     away (times the exam window was left), red (the red screen is on). The list is evList; qView draws one question. */
  const EVI = {
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h12a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 16 15.5H9l-4 3.5v-3.5H4A1.5 1.5 0 0 1 2.5 14V7A1.5 1.5 0 0 1 4 5.5z"/><path d="M20.5 9v7.5h-1.5v2.5l-3-2.5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.7 2.7L16.3 9.5"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg>',
    note: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4.5" width="16" height="15" rx="2"/><path d="M8 9.5h8M8 13h8M8 16.5h5"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
    quit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',
    doc: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M9 8.5h6M9 12h6M9 15.5h4"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.4"/></svg>',
    shapes: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l3.5 6h-7z"/><rect x="4.5" y="13.5" width="6" height="6" rx="1"/><circle cx="16.5" cy="16.5" r="3"/></svg>',
    cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4M9 14.5l2 2 4-4"/></svg>',
    hash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 4 8 20M16 4l-1.5 16M5 9h15M4 15h15"/></svg>',
    timer: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.5" r="7"/><path d="M12 10v3.5M10 3.5h4M18.5 7l1.2-1.2"/></svg>',
    rocket: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 4.5c2.5-1 5-1 5-1s0 2.5-1 5L12 15l-3-3z"/><path d="M9 12 6 11.5 8.5 8.5l3 .5M12 15l.5 3 3-2.5-.5-3"/><path d="M7 17c-1 .3-2 1.5-2 2 .5 0 1.7-1 2-2"/><circle cx="15.5" cy="8.5" r="1.3"/></svg>',
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.5 12 5l8 6.5M6.5 10v9h11v-9"/></svg>',
    redo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2-5"/><path d="M5 4.5V8h3.5"/></svg>',
    sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M5.6 18.4l1.6-1.6M16.8 7.2l1.6-1.6"/>',
    eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.6"/></svg>',
    light: '<svg viewBox="0 0 48 72" aria-hidden="true"><rect x="6" y="2" width="36" height="58" rx="7" fill="#2b2f33"/><rect x="21" y="60" width="6" height="10" fill="#2b2f33"/><circle cx="24" cy="17" r="11" fill="#5b2420"/><path d="M21 12.5v8.5M24 11v9M27 12v8.5M20 20c1 3 7 3 8 0" stroke="#c0392b" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="24" cy="44" r="11" fill="#9bd08b"/><circle cx="24" cy="38.5" r="2" fill="#fff"/><path d="M24 41l-2.5 5 2 1.2-1 4.3M24 41.5l2.4 3.6 2.5.4M23.5 47l2.5 4.5" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>',
  };
  const isEv = s => !!(s && s.mode === 'exam' && s.ev);
  const hms = ms => { const t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return [h, m, s].map(x => String(x).padStart(2, '0')).join(':'); };
  const mss = ms => { const t = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  // the exam number and the reference, as Evalbox prints them (from the time the exam was made)
  const evNo = s => String(s.made || s.start || 0).slice(-5);
  function evRef(s) {
    const d = new Date(s.made || s.start || Date.now()), p = x => String(x).padStart(2, '0');
    return `${p(d.getFullYear() % 100)}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}-${s.ids.length}-${evNo(s)}`;
  }
  const evLeft = () => SESS.dur ? SESS.start + SESS.dur - Date.now() : Infinity;
  // a final exam paper: the part of the exam this question belongs to
  function partTag(i) {
    const fx = SESS && SESS.fx; if (!fx || fx.pt.length < 2) return '';
    let k = 0, end = fx.pt[0].n; while (i >= end && k < fx.pt.length - 1) end += fx.pt[++k].n;
    return `<span class="fxpt">Part ${k + 1} of ${fx.pt.length} · ${esc(finPart(SESS.mod, fx.pt[k].p).t)}</span>`;
  }
  // the badge at the top of the question: who wrote it (prof or AI), in the place of Evalbox's QUESTION badge
  // the same question in the other papers, in other words (repeats.js): each one with its right options, closed at first
  function againHtml(q, fam) {
    const l = q.v || !fam ? [] : fam[2].filter(id => id !== q.id && QBY[id]).map(id => QBY[id]);
    return l.length ? `<details class="agn"><summary>Asked again in other words · ${l.length} question${l.length > 1 ? 's' : ''}</summary><ul>${l.map(x => `<li><span class="small">${esc(x.src.join(' + '))}</span><b>${esc(x.q)}</b>${x.a.map(i => `<span class="agn-r">✓ ${esc(x.o[i])}</span>`).join('')}</li>`).join('')}</ul></details>` : '';
  }
  // in how many papers a question was asked, with the same words or with others (repeats.js): "×8" on top of the question, in gold
  // from 6 papers (SAM, 1 Jan 2027: the questions that come nearly all the time must stand out)
  const timesOf = q => q.v || q.cat === 'gen' || q.cat === 'cas' ? 1 : Math.max(q.n || 1, ((FIN.again && FIN.again(q)) || [])[1] || 1);
  const timesLv = n => n >= 6 ? 3 : n >= 3 ? 2 : n > 1 ? 1 : 0;
  function timesTag(q) {
    const n = timesOf(q), lv = timesLv(n);
    return lv ? `<span class="rpt r${lv}" title="Asked in ${n} papers, with the same words or with others"><b>×${n}</b><span>${['', 'asked twice', 'comes back often', 'comes back very often'][lv]}</span></span>` : '';
  }
  // the questions asked in 6 papers or more (3 in a module where fewer than 20 reach 6): the most asked first, and two versions of one question far from each other
  function mostAsked(l) {
    const min = l.filter(q => timesOf(q) > 5).length < 20 ? 3 : 6, seen = {}, x = l.filter(q => timesOf(q) >= min).map((q, i) => { const f = FIN.again && FIN.again(q), k = f ? f[0] : q.id; return { q, i, n: timesOf(q), k }; }).sort((a, b) => b.n - a.n || a.i - b.i);
    x.forEach(o => { o.r = seen[o.k] = (seen[o.k] || 0) + 1; });
    return { min, ids: x.sort((a, b) => a.r - b.r || b.n - a.n || a.i - b.i).map(o => o.q.id) };
  }
  function evBadge(q) {
    const w = whoOf(q);
    return `<div class="evq-h who ${w[0]}"><span class="evbadge">${EVI.chat}${esc(w[1])}</span><span class="evsub">${esc(w[2])}</span>${partTag(SESS.i)}${timesTag(q)}</div>`;
  }
  // the Evalbox preparation page: what the exam is, then Start or Quit
  function evPrep() {
    const s = SESS, n = s.ids.length, min = Math.round(s.dur / 60000);
    crumbs([C_S3, [s.title.replace(/^Exam · /, ''), s.back || '#/m/' + s.mod], ['Exam', '#/q']]);
    document.body.classList.add('evfocus');
    $('#app').innerHTML = `<div class="evx prep">
      <header class="evh"><a class="evb" href="${s.back || '#/m/' + s.mod}" aria-label="Back to the questions">${EVI.prev}</a>
        <div class="evh-t"><b>Exam preparation</b><span>Read the information before you start</span></div></header>
      <section class="evcard">
        <div class="evtype"><span class="evic">${EVI.doc}</span><b>Assessment type: Secured exam</b></div>
        <div class="evchips"><span>${EVI.doc}Exam no. ${evNo(s)}</span><span>${EVI.note}${n} question${n > 1 ? 's' : ''}</span><span>${EVI.hash}Ref: ${evRef(s)}</span></div>
        <div class="evchips"><span class="open"><i></i>QCM open</span></div>
        ${s.fx && s.fx.pt.length > 1 ? `<ol class="fxprep">${s.fx.pt.map((x, i) => `<li><b>Part ${i + 1}</b><span>${esc(finPart(s.mod, x.p).t)}</span><small>${x.n} questions</small></li>`).join('')}</ol>` : ''}
        <div class="evrules"><div class="evlight">${EVI.light}</div><div>
          <p>Max. attempts: 1</p><p>Subject: ${esc(s.title.replace(/^Exam · /, ''))}</p>
          ${min ? `<p class="evmax"><b>Max. duration: ${min >= 60 ? Math.floor(min / 60) + 'h' + (min % 60 ? String(min % 60).padStart(2, '0') : '') : min + ' min'}</b><span>At the end of this time, the exam is submitted with what you ticked</span></p>` : ''}</div>
          <ul class="evhow"><li>All the questions are in one list. You can go up and down and change any answer until you submit.</li>
            <li>Tick every option you think is right: there can be one or several. The correction comes at the end.</li>
            <li>Leaving the exam window turns the screen red, as in the real exam.</li></ul>
          <p class="evok">${EVI.check}You are officially connected to the exam</p></div>
        <div class="evgo"><button class="evbtn pri" id="evgo">${EVI.play}START</button><a class="evbtn red" href="${s.back || '#/m/' + s.mod}" id="evquit">${EVI.quit}QUIT</a></div>
      </section></div>`;
    $('#evgo').onclick = () => { SESS.go = 1; SESS.start = Date.now(); saveSess(); qView(); };
    $('#evquit').onclick = () => { if (!SESS.go) { SESS = null; saveSess(); } };
    $('#evgo').focus({ preventScroll: true });
  }
  // the clinical case (or the TD text) over a question, and its figure
  function caseHtml(q) {
    const more = (q.more || []).map(x => `<p class="tdm${x.new ? ' new' : ''}">${x.new ? '<i>New</i>' : ''}${esc(x.t)}</p>`).join('');
    return `${q.case ? `<div class="case${q.td ? ' tdcase' : ''}"><b>${q.td ? esc(q.td) : 'Clinical case'}</b> ${esc(q.case)}${more}</div>` : q.td ? `<div class="case tdcase"><b>${esc(q.td)}</b>${more}</div>` : ''}
      ${q.fig ? `<div class="fig"><img src="${esc(q.fig)}" alt="Picture of the question"></div>` : ''}`;
  }
  // the exam: every question in one list. Drawn once; a tick changes only its own row, so the page never moves
  let _evOn = null;
  function evList() {
    const s = SESS, N = s.ids.length, app = $('#app');
    if (_evOn !== s || !$('#evl')) {
      for (const id of s.ids) if (!Array.isArray(s.perm[id]) || s.perm[id].length !== QBY[id].o.length) { s.perm[id] = permOf(QBY[id], s.du); s.sel[id] = []; }
      const bk = s.back || '#/m/' + s.mod, title = s.title.replace(/^Exam · /, ''), sw = !!(window.EFM2SW && EFM2SW.shown());
      crumbs([C_S3, [title, bk], ['Exam', '#/q']]);
      const cards = s.ids.map((id, k) => {
        const q = QBY[id], sel = s.sel[id] || [], w = whoOf(q), part = partTag(k), cm = (s.cm || {})[id] || '';
        return `${part && part !== (k ? partTag(k - 1) : '') ? `<h2 class="evl-p">${part}</h2>` : ''}<section class="qcard evc evl-q" id="evq${k}" data-k="${k}" data-ex aria-labelledby="evt${k}">
          <header class="evl-h who ${w[0]}"><b id="evt${k}">Question ${k + 1}<small> / ${N}</small></b><span>Multiple choice</span><span class="evbadge">${esc(w[1])}</span></header>
          ${caseHtml(q)}<div class="stem">${stemHtml(q.q)}</div>
          <ul class="opts" role="group" aria-label="The ${q.o.length} options of question ${k + 1}">${s.perm[id].map((o, d) => `<li class="opt${sel.includes(d) ? ' sel' : ''}" data-o="${d}" role="checkbox" tabindex="0" aria-checked="${sel.includes(d)}"><span class="cb" aria-hidden="true"></span><span class="L">${LET[d]}</span><span class="ot">${esc(q.o[o])}</span></li>`).join('')}</ul>
          <button class="evl-c" type="button" data-cm aria-expanded="${!!cm}">${EVI.note}<span>Comment</span></button>
          <div class="evcm${cm ? ' open' : ''}"><label for="evcmt${k}">Your comment on this question <span class="small">· shown with the correction</span></label><textarea id="evcmt${k}" class="txt" rows="3" placeholder="A doubt, a word you did not know…">${esc(cm)}</textarea></div>
        </section>`;
      }).join('');
      app.innerHTML = `<div class="evx ev">
        <header class="evh"><a class="evb" href="${bk}" aria-label="Leave the exam (the clock keeps running)">${EVI.prev}</a>
          <button class="evp qpos" type="button" data-grid aria-expanded="false" title="Go to a question">${EVI.hash}<span class="qp-n">${N}<small> questions</small></span></button>
          <span class="evh-n qtitle">${esc(title)}</span><span class="sp"></span>
          <button class="evi cbtn swq${sw ? ' on' : ''}" data-swq="1" type="button" title="Show or hide the stopwatch" aria-pressed="${sw}">${EVI.timer}<span class="hide-s">Stopwatch</span></button>
          ${s.dur ? `<span class="evp qv">${EVI.clock}<span class="qv-n" id="timer" role="timer">${hms(evLeft())}</span></span>` : ''}
          <div class="qgrid" id="gridbox"><div class="grid">${s.ids.map((id, k) => `<button type="button" data-go="${k}">${k + 1}</button>`).join('')}</div></div></header>
        <div class="evl" id="evl">${cards}</div>
        <div class="nav evnav"><div class="in"><span class="evl-n"><b id="evn"></b><small> / ${N} answered</small><i class="evl-b" aria-hidden="true"><i id="evnb"></i></i></span><button class="evbtn pri" type="button" data-submit>${EVI.check}<span>Submit the exam</span></button></div></div></div>`;
      _evOn = s;
      evCount(); evBind(app);
      // back in an exam already begun: at the last question touched
      const at = s.i ? $('#evq' + s.i) : null;
      if (at) at.scrollIntoView({ block: 'start' }); else window.scrollTo(0, 0);
      closeCourse();
    }
    evRed();
    if (!s.dur) return;
    const t = () => {
      const el = $('#timer'); if (!el || SESS !== s) return clearInterval(_tick);
      const left = evLeft();
      if (left <= 0) { clearInterval(_tick); return submitExam(true); }
      el.textContent = hms(left); el.closest('.qv').classList.toggle('low', left < 300000);
    };
    t(); if (!s.done) _tick = setInterval(t, 1000);
  }
  // how many are answered: the bar at the bottom and the numbers of the map
  function evCount() {
    let n = 0;
    SESS.ids.forEach((id, k) => {
      const on = !!(SESS.sel[id] || []).length, b = $(`#gridbox [data-go="${k}"]`); if (on) n++;
      if (b) { b.classList.toggle('ans', on); b.setAttribute('aria-label', `Question ${k + 1}, ${on ? 'answered' : 'not answered'}`); }
    });
    $('#evn').textContent = n; $('#evnb').style.width = (100 * n / SESS.ids.length).toFixed(1) + '%';
  }
  function evBind(app) {
    const l = $('#evl'), at = el => +el.closest('.evl-q').dataset.k;
    const tick = (k, d) => {
      const id = SESS.ids[k], li = $(`#evq${k} .opt[data-o="${d}"]`), sel = SESS.sel[id] || []; if (!li) return;
      const on = !sel.includes(d);
      SESS.sel[id] = on ? sel.concat(d) : sel.filter(x => x !== d); SESS.i = k; saveSess();
      li.classList.toggle('sel', on); li.setAttribute('aria-checked', String(on)); evCount();
    };
    const map = on => { $('#gridbox').classList.toggle('open', on); $('[data-grid]').setAttribute('aria-expanded', String(on)); };
    l.onclick = e => {
      const o = e.target.closest('.opt'), c = e.target.closest('[data-cm]');
      if (o) tick(at(o), +o.dataset.o);
      else if (c) { const b = c.nextElementSibling, on = b.classList.toggle('open'); c.setAttribute('aria-expanded', String(on)); if (on) b.querySelector('textarea').focus(); }
    };
    // on an option: space ticks it; 1 to 4 or A to D tick an option of the same question
    l.onkeydown = e => {
      const o = e.target.closest('.opt'); if (!o || e.altKey || e.ctrlKey || e.metaKey) return;
      const k = e.key.toLowerCase(), d = k === ' ' ? +o.dataset.o : k.length === 1 ? Math.max('1234'.indexOf(k), 'abcd'.indexOf(k)) : -1;
      if (d >= 0) { e.preventDefault(); tick(at(o), d); }
    };
    l.oninput = e => {
      if (e.target.tagName !== 'TEXTAREA') return;
      const id = SESS.ids[at(e.target)], v = e.target.value; SESS.cm = SESS.cm || {};
      if (v.trim()) SESS.cm[id] = v; else delete SESS.cm[id];
      clearTimeout(_cmT); _cmT = setTimeout(saveSess, 400);
    };
    $('[data-grid]').onclick = () => map(!$('#gridbox').classList.contains('open'));
    $('#gridbox').onclick = e => { const b = e.target.closest('[data-go]'); if (!b) return; map(false); $('#evq' + b.dataset.go).scrollIntoView({ block: 'start' }); };
    app.querySelector('[data-submit]').onclick = () => submitExam(false);
  }
  // the red screen: Evalbox turns the screen red when the candidate leaves the exam window
  function evRed() {
    if (!SESS.red || $('#evred')) return;
    const n = SESS.away || 1;
    $('#app').insertAdjacentHTML('beforeend', `<div class="evred" id="evred" role="alertdialog" aria-modal="true" aria-labelledby="evredt"><div><p class="evred-k">Alert</p><h2 id="evredt">You left the exam window</h2><p>In the real exam on Evalbox, leaving the window turns the screen red and the supervisor is told at once. You left it ${n} time${n > 1 ? 's' : ''}; it will be written on your result.</p><button class="evbtn" id="evback">Back to the exam</button></div></div>`);
    const b = $('#evback'); b.onclick = () => { SESS.red = 0; saveSess(); $('#evred').remove(); }; b.focus({ preventScroll: true });
  }
  function evAway() {
    if (!isEv(SESS) || SESS.done || !SESS.go || !location.hash.startsWith('#/q')) return;
    if (document.visibilityState === 'hidden') { SESS.away = (SESS.away || 0) + 1; SESS.red = 1; saveSess(); }
    else if ($('#evl')) evRed();
  }
  document.addEventListener('visibilitychange', evAway);

  let _tick, _qShown = null, _cmT = null;
  function qView() {
    clearInterval(_tick);
    if (!SESS || !SESS.ids.length) { document.body.classList.remove('evfocus'); location.hash = '#/'; return; }
    setNav('q');
    const ev = isEv(SESS);
    document.body.classList.toggle('evfocus', ev && !SESS.done);
    document.body.classList.add('qmode');
    if (ev && !SESS.done && !SESS.go) return evPrep();
    if (SESS.mode === 'exam' && SESS.done) return examResult();
    if (SESS.mode === 'practice' && SESS.done) { crumbs([C_S3, [SESS.title.replace(/^(Review|Mistakes|Practice) · /, ''), SESS.back || '#/m/' + SESS.mod]]); return summary(); }
    // Evalbox: the clock ran out while the page was closed
    if (ev && evLeft() <= 0) return submitExam(true);
    if (ev) { if (SESS.ids.some(x => !QBY[x])) { SESS.ids = SESS.ids.filter(x => QBY[x]); SESS.i = 0; saveSess(); return qView(); } return evList(); }
    const id = SESS.ids[SESS.i], q = QBY[id];
    if (!q) { SESS.ids = SESS.ids.filter(x => QBY[x]); SESS.i = 0; saveSess(); return qView(); }
    if (!Array.isArray(SESS.perm[id]) || SESS.perm[id].length !== q.o.length) { SESS.perm[id] = permOf(q, SESS.du); SESS.sel[id] = []; saveSess(); }
    const m = DATA[q.mod], s = sub(m, q.sub), c = chapter(m, q.ch), fam = q.v ? null : FIN.again && FIN.again(q), hot = timesLv(timesOf(q)) === 3;
    const perm = SESS.perm[id];
    const sel = SESS.sel[id] || [];
    const checked = SESS.mode === 'practice' ? !!SESS.chk[id] : SESS.done;
    SIGN.warm(q.mod); TRAP.warm(q.mod);   // the line "The trap" of the correction
    const rec = S.q[id] || {};
    const bk = SESS.back || '#/m/' + q.mod;
    const N = SESS.ids.length, prc = SESS.mode === 'practice';
    crumbs([C_S3, [SESS.title.replace(/^(Exam|Review|Mistakes) · /, ''), bk], [SESS.mode === 'exam' ? 'Exam' : 'Question ' + (SESS.i + 1), '#/q']]);
    const doneIds = SESS.ids.filter(x => prc ? SESS.chk[x] : (SESS.sel[x] || []).length);
    const nPts = prc ? doneIds.reduce((t, x) => t + points(QBY[x], SESS.perm[x], SESS.sel[x] || []), 0) : 0;
    if (SESS.fresh) { SESS.fresh = null; saveSess(); }
    const title = SESS.title.replace(/^(Exam|Review|Mistakes|Practice) · /, '');
    const hasV = chVids(q.mod, q.sub, q.ch).length, hasC = chDecks(q.mod, q.sub, q.ch).length;
    // the blue bar: where you are, the clock (exam) or the points (practice), the tools
    const right = SESS.mode === 'exam'
      ? `<span class="evp qv amber">${EVI.clock}<span class="qv-n" id="timer">${SESS.dur ? mss(evLeft()) : doneIds.length + '/' + N}</span><span class="qv-l">${SESS.dur ? 'left' : 'answered'}</span></span>`
      : `<span class="evp qv"><span class="qv-n">${doneIds.length ? fp(nPts) + '<small>/' + doneIds.length + '</small>' : '—'}</span><span class="qv-l">points</span></span>`;
    let h = `<div class="evx ${prc ? 'prac' : 'free'}${checked ? ' done' : ''}">
      <header class="evh"><a class="evb" href="${bk}" aria-label="Back to the questions">${EVI.prev}</a>
        <button class="evp qpos" data-grid="1" aria-expanded="${SESS.grid ? 'true' : 'false'}" title="Every question of the session">${EVI.chat}<span class="qp-n">${SESS.i + 1}<small> / ${N}</small></span><span class="qp-l">${SESS.mode === 'exam' ? 'Exam' : 'Question'}</span></button>
        <span class="evh-n qtitle">${esc(title)}</span><span class="sp"></span>
        ${hasV ? `<button class="evi cbtn ${paneOf() === 'v' ? 'on' : ''}" data-vid="1" title="Watch a video lesson on this chapter next to the question">${IC.play}<span class="hide-s">Video</span></button>` : ''}
        ${hasC ? `<button class="evi cbtn ${paneOf() === 's' ? 'on' : ''}" data-course="1" title="Open the lecture slides next to the question">${IC.book}<span class="hide-s">Course</span></button>` : ''}
        <button class="evi cbtn swq${window.EFM2SW && EFM2SW.shown() ? ' on' : ''}" data-swq="1" type="button" title="Show or hide the stopwatch" aria-pressed="${window.EFM2SW && EFM2SW.shown() ? 'true' : 'false'}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V10M10 3.5h4M12 3.5v3M18.2 6.8l1.3-1.3"/></svg><span class="hide-s">Stopwatch</span></button>
        <button class="evi star${rec.s ? ' on' : ''}" title="Star this question" aria-pressed="${rec.s ? 'true' : 'false'}" data-star="1">${rec.s ? '★' : '☆'}</button>
        ${right}</header>
      <div class="evbar" aria-hidden="true"><i style="width:${(100 * doneIds.length / N).toFixed(1)}%"></i></div>`;
    // every question of the session (practice and free exam), opened from the position button
    h += `<div class="qgrid${SESS.grid ? ' open' : ''}" id="gridbox"><div class="grid">${SESS.ids.map((x, k) => {
      let cls = k === SESS.i ? 'cur ' : '';
      if (prc && SESS.chk[x]) { const p = points(QBY[x], SESS.perm[x], SESS.sel[x] || []); cls += p === 1 ? 'ok' : p ? 'half' : 'bad'; }
      else if (!prc && (SESS.sel[x] || []).length) cls += 'ans';
      return `<button class="${cls}" data-go="${k}" aria-label="Question ${k + 1}">${k + 1}</button>`;
    }).join('')}</div></div>`;
    h += `<div class="qcard evc${checked ? ' done' : ''}${hot ? ' hotq' : ''}"${SESS.mode === 'exam' && !checked ? ' data-ex' : ''} style="--cc:${tc(s.color)}">
      ${caseHtml(q)}
      <div class="evq">${evBadge(q)}
        <div class="qmeta"><span class="tag ch">${esc(c.id)} · ${esc(c.t)}</span>${q.src.map(x => `<span class="tag ${q.cat}">${esc(x)}</span>`).join('')}</div>
        <div class="stem">${stemHtml(q.q)}</div></div>
      <p class="hint evsel">${checked ? 'Correction' : 'Select one or more answers'}</p>
      <ul class="opts" role="group" aria-label="The ${q.o.length} options">`;
    perm.forEach((o, d) => {
      let cls = sel.includes(d) ? 'sel' : '', mk = '';
      if (checked) {
        const good = q.a.includes(o), was = sel.includes(d);
        cls = good && was ? 'ok' : (!good && was ? 'bad' : (good ? 'miss' : 'no'));
        mk = good ? '<span class="mk ok" aria-label="right answer">✓</span>' : (was ? '<span class="mk bad" aria-label="wrong">✗</span>' : '');
      }
      h += `<li class="opt ${cls}" data-o="${d}" role="checkbox" tabindex="${checked ? -1 : 0}" aria-checked="${sel.includes(d)}"${checked ? ' aria-disabled="true"' : ''}><span class="cb" aria-hidden="true"></span><span class="L">${LET[d]}</span><span class="ot">${esc(q.o[o])}</span>${mk}</li>`;
    });
    h += '</ul>';
    // the hint (why.js): before the answer, never in an exam
    if (prc && !checked) h += WHY.hint(id, (SESS.hn || {})[id]);
    // the comment written on this question during an exam in the Evalbox style
    if (SESS.cm && SESS.cm[id]) h += `<div class="evcm open ro"><b>Your comment during the exam</b><p>${esc(SESS.cm[id])}</p></div>`;
    if (checked) {
      const pt = points(q, perm, sel), good = pt === 1, half = pt === .5;
      const right = perm.map((o, d) => q.a.includes(o) ? LET[d] : null).filter(Boolean).join(' ');
      const seen = rec.a ? `You have answered it ${rec.a} time${rec.a > 1 ? 's' : ''}, ${rec.c || 0} right.` : '';
      h += `<div class="verdict ${good ? 'ok' : half ? 'half' : 'bad'}"><span class="vi" aria-hidden="true">${good ? '✓' : half ? '½' : '✗'}</span><div><b>${good ? 'Right · 1 point' : half ? 'Half a point · one right option missing' : !sel.length ? 'No answer · 0 points' : sel.some(d => !q.a.includes(perm[d])) ? 'A wrong option ticked · 0 points' : 'Too many right options missing · 0 points'}</b><span>Answer ${right}</span></div><span class="sp"></span><span class="ks ${KS[q.ks][0]}">${q.mod === 'hist' && q.ks === 'gen' ? 'Written by AI · answer checked in the booklet' : KS[q.ks][1]}</span></div>${SESS.du ? DUEL.pickLine(SESS.du, q, perm) : ''}${WHY.box(id, (SESS.wy || {})[id])}<div class="expl" data-wyc${WHY.shut(id, (SESS.wy || {})[id]) ? ' hidden' : ''}>
        ${SIGN.note(q)}${TRAP.note(q, perm)}
        ${q.e ? `<p>${tokens(cap(q.e), perm)}</p>` : ''}${q.w ? `<ul class="why">${perm.map((o, d) => `<li class="${q.a.includes(o) ? 'ok' : 'no'}"><b>${LET[d]}</b><span class="wm">${q.a.includes(o) ? '✓' : '✗'}</span><span>${tokens(q.w[o], perm)}</span></li>`).join('')}</ul>` : ''}${q.pts ? `<ul class="pts">${q.pts.map(x => `<li>${tokens(x, perm)}</li>`).join('')}</ul>` : ''}${q.ref ? `<p class="small">${tokens(cap(q.ref), perm)}</p>` : ''}
        ${q.pc && q.pc.length ? `<div class="tdkey"><b>The TD correction</b>${q.pc.map(x => `<p>${esc(x)}</p>`).join('')}</div>` : ''}
        ${q.ad ? `<div class="ad">${esc(q.ad)}</div>` : ''}${againHtml(q, fam)}
        <div class="small src">${q.cat === 'td' ? esc(q.src[0]) : esc(s.title) + ' · ' + esc(s.prof)} · ${esc(c.id)} ${esc(c.t)}${seen ? ' · ' + seen : ''}</div>
        ${slideBtn(q)}
      </div>`;
    }
    h += `<div class="fl-at">${FLAG.bank(q, perm)}</div>`;
    h += '</div>';
    const last = SESS.i === N - 1;
    const B = (attr, cls, icon, txt, after) => `<button class="evbtn ${cls}" ${attr}>${after ? '' : icon}<span>${txt}</span>${after ? icon : ''}</button>`;
    let main;
    if (SESS.mode === 'exam') main = last ? B('data-submit="1"', 'pri', EVI.check, 'Submit exam') : B('data-next="1"', 'pri', EVI.next, 'Next', 1);
    else if (!checked) main = B('data-check="1"', 'pri', EVI.check, 'Check');
    else main = last ? B('data-finish="1"', 'pri', EVI.check, 'Finish') : B('data-next="1"', 'pri', EVI.next, 'Next', 1);
    const bar = `<button class="evbtn grey ico" data-prev="1" ${SESS.i ? '' : 'disabled'} aria-label="Previous question">${EVI.prev}</button><span class="sp"></span>${SESS.mode === 'exam' && !last ? B('data-submit="1"', 'grey', '', 'Submit') : ''}${main}`;
    h += `<div class="nav evnav"><div class="in">${bar}</div></div></div>`;
    // with the keyboard, the option (or the star) in focus keeps it when the question is drawn again
    const fo = document.activeElement, fk = _qShown === id && fo && fo.closest('#app') && fo.matches(':focus-visible') ? (fo.matches('.opt') ? `.opt[data-o="${fo.dataset.o}"]` : fo.matches('[data-star]') ? '[data-star]' : '') : '';
    $('#app').innerHTML = h;
    if (fk && !(checked && fk[0] === '.')) { const b = $('#app ' + fk); if (b) b.focus({ preventScroll: true }); }
    // a new question starts at the top; ticking an option or checking keeps the page where it is (phones jumped to the top at each tap)
    if (_qShown !== id) window.scrollTo(0, 0);
    _qShown = id;
    const app = $('#app');
    const on = (sel, f) => app.querySelectorAll(sel).forEach(b => b.onclick = f);
    if (!checked) app.querySelectorAll('.opt').forEach(li => { li.onclick = () => toggle(+li.dataset.o); li.onkeydown = e => { if (e.key === ' ') { e.preventDefault(); toggle(+li.dataset.o); } }; });
    app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { SESS.i = +b.dataset.go; saveSess(); qView(); });
    on('[data-grid]', e => { SESS.grid = !SESS.grid; saveSess(); $('#gridbox').classList.toggle('open', SESS.grid); e.currentTarget.setAttribute('aria-expanded', String(!!SESS.grid)); });
    on('[data-check]', check); on('[data-next]', next); on('[data-prev]', prev); on('[data-finish]', finish); on('[data-submit]', () => submitExam(false));
    WHY.bind(app, (k, v) => { const f = k === 'h' ? 'hn' : 'wy'; (SESS[f] = SESS[f] || {})[id] = v ? 1 : 0; saveSess(); });
    on('[data-star]', () => { const r = S.q[id] = S.q[id] || {}; r.s = !r.s; r.ts = Date.now(); save(); qView(); });
    on('[data-course]', () => { if (paneOf() === 's') ytPause(document.getElementById('course')); SESS.course = paneOf() === 's' ? false : 's'; saveSess(); coursePanel(q, SESS.course); panelBtns(); });
    on('[data-vid]', () => { SESS.course = paneOf() === 'v' ? false : 'v'; saveSess(); coursePanel(q, SESS.course); panelBtns(); });
    on('[data-ref]', e => { const x = slideRefs(q)[+e.currentTarget.dataset.ref]; if (paneOf() !== 's' || !document.getElementById('course')) { SESS.course = 's'; saveSess(); coursePanel(q, 's'); panelBtns(); } gotoSlide(x); });
    coursePanel(q, paneOf());
    if (SESS.mode === 'exam' && SESS.dur) {
      const t = () => {
        const el = $('#timer'); if (!el) return clearInterval(_tick);
        const left = evLeft();
        if (left <= 0) { clearInterval(_tick); submitExam(true); return; }
        el.textContent = mss(left);
        el.closest('.qv').classList.toggle('low', left < 300000);
      };
      t(); _tick = setInterval(t, 1000);
    }
  }
  function isRight(q, perm, sel) {
    if (!q) return false;
    const chosen = sel.map(d => perm[d]).sort().join(','), good = q.a.slice().sort().join(',');
    return chosen === good;
  }
  // SAM's scoring (13 Dec 2026): every right option and no wrong one = 1 point; no wrong option but one right option
  // missing = half a point (2 of 3, or 1 of 2); a wrong option ticked, more missing, or nothing ticked = 0
  function points(q, perm, sel) {
    if (!q || !sel.length) return 0;
    const chosen = sel.map(d => perm[d]);
    if (chosen.some(o => !q.a.includes(o))) return 0;
    const miss = q.a.length - new Set(chosen).size;
    return miss <= 0 ? 1 : miss === 1 && q.a.length >= 2 ? .5 : 0;
  }
  const SCORING = 'Points: all the right options and no wrong one = 1 · one right option missing, no wrong one = ½ · a wrong option ticked = 0.';
  function toggle(d) {
    const id = SESS.ids[SESS.i];
    const sel = SESS.sel[id] || [];
    const q = QBY[id];
    SESS.sel[id] = sel.includes(d) ? sel.filter(x => x !== d) : sel.concat(d);
    saveSess(); qView();
  }
  function record(id, ok, p) {
    const r = S.q[id] = S.q[id] || {};
    r.p = p != null ? p : ok ? 1 : 0;   // points of the last answer: 1, 0.5 or 0
    r.a = (r.a || 0) + 1; r.c = (r.c || 0) + (ok ? 1 : 0); r.l = ok ? 1 : 0; r.t = Date.now();
    r.k = ok ? (r.k || 0) + 1 : 0;   // right answers in a row: memory fades slower
    if (r.f == null) { r.f = ok ? 1 : 0; if (r.p === .5) r.fp = .5; }   // the first answer (fp: half a point), for the predicted mark
    countAnswer();
    const log = S.log = S.log || []; log.push([r.t, id, ok ? 1 : 0]); if (log.length > 2000) log.splice(0, log.length - 2000);
  }
  function check() {
    const id = SESS.ids[SESS.i];
    SESS.chk[id] = true; SESS.fresh = id;
    const p = points(QBY[id], SESS.perm[id], SESS.sel[id] || []);
    record(id, p === 1, p); PASS.answered(SESS);
    save(); saveSess(); qView();
    const v = document.querySelector('.verdict');
    if (v) {
      const nav = document.querySelector('.nav'), cp = document.getElementById('course');
      const low = innerHeight - (nav ? nav.offsetHeight : 0) - (cp && cp.getBoundingClientRect().width > innerWidth * 0.9 ? cp.offsetHeight : 0);
      const r = v.getBoundingClientRect(), wy = document.querySelector('.wy'), end = wy ? wy.getBoundingClientRect().bottom : r.bottom;   // the "Why?" and its button come into view too
      if (end > low - (wy ? 21 : 40)) window.scrollBy({ top: Math.min(r.top - 90, end - low + (wy ? 34 : 160)), behavior: 'smooth' });
    }
  }
  function next() { if (SESS.i < SESS.ids.length - 1) { SESS.i++; saveSess(); qView(); } }
  function prev() { if (SESS.i > 0) { SESS.i--; saveSess(); qView(); } }
  function finish() { SESS.done = true; saveSess(true); summary(); }
  function submitExam(auto) {
    if (!auto && !confirmTwice()) return;
    let ok = 0, pts = 0;
    const pt = SESS.fx ? finParts() : null;   // before record(): it still knows which questions are new
    for (const id of SESS.ids) { const sl = SESS.sel[id] || [], p = points(QBY[id], SESS.perm[id], sl); if (p === 1) ok++; pts += p; if (sl.length) record(id, p === 1, p); }   // a question left blank is not saved as a mistake
    SESS.done = true; SESS.score = ok; SESS.pts = pts; SESS.i = 0; SESS.end = Date.now(); SESS.red = 0;
    S.ex.push(Object.assign({ mod: SESS.mod, t: Date.now(), n: SESS.ids.length, ok, p: pts, title: SESS.title }, SESS.fx ? Object.assign({ fx: SESS.fx.k, pt }, SESS.fx.v ? { fv: SESS.fx.v } : {}) : {}, SESS.mk ? { mk: SESS.mk } : {}));
    if (SESS.du) DUEL.done(SESS);
    save(); saveSess(true); examResult();
  }
  let _cf = 0, _cfT = null;
  function confirmTwice() {
    const un = SESS.ids.filter(id => !(SESS.sel[id] || []).length).length;
    if (Date.now() - _cf < 4000) return true;
    _cf = Date.now();
    const b = document.querySelector('[data-submit]');
    if (b) { const h = b.dataset.h || (b.dataset.h = b.innerHTML); b.textContent = un ? `${un} unanswered · tap again` : 'Sure? Tap again'; clearTimeout(_cfT); _cfT = setTimeout(() => { if (b.isConnected) b.innerHTML = h; }, 4000); }
    return false;
  }
  function examResult() {
    clearInterval(_tick); closeCourse();
    document.body.classList.remove('evfocus');
    crumbs([C_S3, [SESS.title.replace(/^Exam · /, ''), SESS.back || '#/m/' + SESS.mod]]);
    // a question left blank scores 0 like a wrong one, but it is shown apart (—) and is not a mistake to redo
    const blank = id => !(SESS.sel[id] || []).length;
    const seq = SESS.ids.map(id => blank(id) ? null : points(QBY[id], SESS.perm[id], SESS.sel[id] || []));
    const bad = SESS.ids.filter((id, k) => seq[k] !== null && seq[k] < 1).length;
    const used = SESS.end && SESS.start ? SESS.end - SESS.start : 0;
    const info = [[EVI.doc, 'Reference', evRef(SESS)], [EVI.shapes, 'Exam type', SESS.ev ? 'Secured exam · Evalbox style' : 'Exam · one by one'],
      [EVI.cal, 'Date taken', new Date(SESS.start || Date.now()).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })]];
    if (used) info.push([EVI.clock, 'Time used', hms(used) + (SESS.dur ? ' of ' + hms(SESS.dur) : '')]);
    if (SESS.away) info.push([EVI.eye, 'Exam window left', SESS.away + ' time' + (SESS.away > 1 ? 's' : '') + ' (red screen)']);
    const ncm = Object.keys(SESS.cm || {}).length;
    let h = endMon(SESS.title.replace(/^Exam · /, ''), seq, SCORING, { exam: 1, mid: SESS.du ? DUEL.result(SESS.du) : '', info, back: SESS.back || '#/m/' + SESS.mod }) + `
      <p class="saved" id="savest" role="status"></p>${SESS.fx ? finResult(seq) : ''}
      <section class="evnext"><span class="evic soft">${EVI.rocket}</span><h2>Next steps</h2><p>What do you want to do now?</p>
        <div class="evcards"><button class="evcard2 a" id="rev"><span class="evic">${EVI.eye}</span><b>Review the answers</b><span>The correction of every question${ncm ? `, with your ${ncm} comment${ncm > 1 ? 's' : ''}` : ''}</span></button>
        ${bad ? `<button class="evcard2 b" id="redo"><span class="evic">${EVI.redo}</span><b>Redo the ${bad} mistake${bad > 1 ? 's' : ''}</b><span>Practice ${bad > 1 ? 'them' : 'it'} now, with the correction</span></button>` : ''}
        <a class="evcard2 c" href="${SESS.back || '#/m/' + SESS.mod}"><span class="evic">${EVI.home}</span>${SESS.fx ? '<b>Another final exam</b><span>Back to the exam papers of this module</span>' : SESS.mk ? '<b>The mock exams</b><span>Back to the papers and their correction</span>' : SESS.du ? '<b>The duel</b><span>The scores, side by side</span>' : '<b>Back to the questions</b><span>The question bank of this module</span>'}</a></div></section>
      <h2 class="evlh">Every question</h2>
      <ul class="endlist">`;
    SESS.ids.forEach((id, k) => {
      const q = QBY[id] || { q: '(question removed)' }, p = seq[k];
      h += `<li data-k="${k}" class="${p === null ? 'blank' : p === 1 ? 'ok' : p ? 'half' : 'bad'}" tabindex="0"><span class="code">${k + 1}</span><span class="t">${q.cat ? whoTag(q, 1) : ''}${esc(q.q)}</span><span class="mk" ${p === null ? 'title="Left blank"' : ''}>${p === null ? '—' : p === 1 ? '✓' : p ? '½' : '✗'}</span></li>`;
    });
    h += '</ul></div>';
    $('#app').innerHTML = h; savedNote(); if (SESS.du) DUEL.bindSend($('#du-res'), SESS.du);
    const review = k => { const s = SESS; startReview(s, k); };
    $('#rev').onclick = () => review(0);
    document.querySelectorAll('li[data-k]').forEach(li => { li.onclick = () => review(+li.dataset.k); li.onkeydown = e => { if (e.key === 'Enter') review(+li.dataset.k); }; });
    if ($('#redo')) $('#redo').onclick = () => {
      const bad = SESS.ids.filter(id => !blank(id) && !isRight(QBY[id], SESS.perm[id], SESS.sel[id] || []));
      if (!bad.length) return;
      startSession(SESS.mod, bad, 'practice', 'Mistakes · ' + SESS.title.replace(/^Exam · /, ''), 0);
    };
  }
  function startReview(s, k) {
    // turn the finished exam into a read-only practice view with corrections
    SESS = Object.assign({}, s, { mode: 'practice', rv: 1, i: k, done: false, title: 'Review · ' + s.title.replace(/^Exam · /, '') });
    SESS.chk = {}; for (const id of SESS.ids) SESS.chk[id] = true;
    saveSess(); location.hash = '#/q'; qView();
  }
  /* end of a session, as Evalbox shows it: "finished" card, the result (points out of the number of questions, and the
     same mark out of 20), the counts, the exam information. seq: the points of each question (1, 0.5 or 0; null = left blank) */
  function endMon(title, seq, note, o = {}) {
    const n = seq.length, pts = seq.reduce((t, x) => t + (x || 0), 0), full = seq.filter(x => x === 1).length, half = seq.filter(x => x === .5).length, blank = seq.filter(x => x === null).length, zero = n - full - half - blank;
    const parts = [`${full} fully right (1 point)`].concat(half ? [`${half} with one right option missing (½)`] : [], zero ? [`${zero} wrong (0)`] : [], blank ? [`${blank} left blank (0)`] : []);
    const p = pct(pts, n), lv = !n ? '' : p >= 60 ? 'hi' : p >= 40 ? 'mid' : 'lo';
    const on20 = n ? Math.round(pts / n * 200) / 10 : 0;
    const tile = (cls, ic, v, l) => `<div class="${cls}"><i>${ic}</i><b>${v}</b><span>${l}</span></div>`;
    return `<div class="evx res"><header class="evh"><a class="evb" href="${o.back || (SESS && SESS.back) || '#/'}" aria-label="Back to the questions">${EVI.prev}</a>
        <div class="evh-t"><b>Results</b><span>QCM: ${esc(title)}</span></div></header>
      <section class="evcard evdone"><span class="evic big">${EVI.check}</span><h2>${o.exam ? 'Exam finished' : 'Session finished'}</h2><p class="evpill">${o.exam ? 'Your participation has been recorded' : 'Your answers are saved'}</p><i class="evrule"></i></section>
      <section class="evcard endmon ${lv}"><h3 class="evhd"><span class="evic">${EVI.doc}</span>Your result</h3>
        <div class="evscore"><span class="em-p">${fp(pts)}<small> / ${n}</small><span class="em-u">points</span></span><span class="ev20">${n ? `${String(on20).replace(/\.0$/, '')} / 20` : ''}</span></div>
        <div class="evtiles">${tile('t-ok', '✓', full, 'Right')}${half ? tile('t-half', '½', half, 'Half point') : ''}${tile('t-bad', '✗', zero, 'Wrong')}${blank ? tile('t-blank', '—', blank, 'Blank') : ''}${tile('t-tot', '#', n, 'Total')}</div>
        <p class="em-d">${parts.join(' · ')}</p>
        <div class="em-strip">${rhythm(seq, { h: 54 })}</div>${note ? `<p class="em-note">${esc(note)}</p>` : ''}</section>
      ${o.mid || ''}${o.info ? `<section class="evcard evinfo"><h3 class="evhd"><span class="evic">${EVI.info}</span>Exam information</h3><ul>${o.info.map(([ic, k, v]) => `<li><span class="evic soft">${ic}</span><span><small>${esc(k)}</small><b>${esc(v)}</b></span></li>`).join('')}</ul></section>` : ''}`;
  }
  function summary() {
    closeCourse();
    // the correction of an exam read to the end (rv): a question left blank stays a blank, not a mistake to redo
    const ids = SESS.ids.filter(id => SESS.chk[id]), blank = id => !!SESS.rv && !(SESS.sel[id] || []).length;
    const seq = ids.map(id => blank(id) ? null : points(QBY[id], SESS.perm[id], SESS.sel[id] || []));
    const bad = ids.filter((id, k) => seq[k] !== null && !isRight(QBY[id], SESS.perm[id], SESS.sel[id] || []));
    $('#app').innerHTML = endMon(SESS.title, seq, (ids.length < SESS.ids.length ? `${SESS.ids.length - ids.length} question${SESS.ids.length - ids.length > 1 ? 's' : ''} left unanswered. ` : '') + SCORING) + `
      <p class="saved" id="savest" role="status"></p>
      <section class="evnext"><span class="evic soft">${EVI.rocket}</span><h2>Next steps</h2><p>What do you want to do now?</p><div class="evcards">
        ${bad.length ? `<button class="evcard2 b" id="redo"><span class="evic">${EVI.redo}</span><b>Redo the ${bad.length} mistake${bad.length > 1 ? 's' : ''} now</b><span>Until every answer is right</span></button>` : ''}
        <a class="evcard2 ${SESS.ps ? 'a' : 'c'}" href="${SESS.back || '#/m/' + SESS.mod}"><span class="evic">${SESS.ps ? EVI.rocket : EVI.home}</span>${SESS.ps ? '<b>Next pass</b><span>Other questions on the same chapter</span>' : '<b>Back to the questions</b><span>The question bank of this module</span>'}</a></div></section></div>`;
    savedNote();
    const r = $('#redo');
    if (r) r.onclick = () => startSession(SESS.mod, bad, 'practice', 'Mistakes · ' + SESS.title, 0);
  }

  /* ---------- progress: a monitoring station ---------- */
  // chapters to treat first: little in memory, many prof questions, exam soon
  // chapters never put in a plan or in Treat next: papers of former profs (SAM, 17 Dec 2026)
  const NOPLAN = { sem1: ['OLD', 'RX', 'CX'], phy2: ['X0'] };
  // every chapter still to work on before its exam: need = prof questions not in memory now (never done, wrong, or faded).
  // A chapter on the final comes before the others of its module (finFirst); the chapters of former profs are left out.
  function chapterNeeds() {
    const out = [];
    for (const mm of MODS) {
      const m = DATA[mm.id], dl = daysLeft(mm.date); if (!m || Date.now() >= Date.parse(mm.date)) continue;
      const skip = NOPLAN[mm.id] || [];
      for (const c of m.chapters) {
        if (skip.includes(c.id) || notFin(mm.id, c.id)) continue;
        const qs = m.q.filter(q => q.ch === c.id && q.cat !== 'other'); if (!qs.length) continue;
        const v = vit(qs), s = sub(m, c.sub), need = qs.length * (1 - v.mem / 100), w = finOf(mm.id, c.id) ? 2 : isFoc(mm.id, c.id) ? 1.5 : 1;
        const why = !v.ans ? `not started, ${qs.length} prof question${qs.length > 1 ? 's' : ''}` : v.due ? `${v.due} fading, ${v.mem}% in memory` : v.ans < v.n ? `${v.n - v.ans} not done yet, ${ptsTxt(v.pts, v.ans)}` : ptsTxt(v.pts, v.ans);
        out.push({ mm, m, c, s, qs, v, need, w, fin: w === 2, dl, score: need * w * (1 + 12 / (dl + 4)), why });
      }
    }
    return out;
  }
  // in a list sorted by score, each module keeps its places but its chapters on the final take the first of them
  function finFirst(list) {
    const out = list.slice();
    for (const mid of new Set(list.map(t => t.mm.id))) {
      const at = [], mine = [];
      list.forEach((t, k) => { if (t.mm.id === mid) { at.push(k); mine.push(t); } });
      mine.sort((x, y) => (y.fin - x.fin) || (y.score - x.score)).forEach((t, k) => { out[at[k]] = t; });
    }
    return out;
  }
  // Treat next (Progress page): the same needs, most urgent first
  function triage() { return finFirst(chapterNeeds().filter(t => t.need >= .5).sort((x, y) => y.score - x.score)); }
  function treat(t, n) {
    const now = Date.now(), r = id => S.q[id];
    const ids = t.qs.map(q => q.id), first = ids.filter(id => isDue(r(id), now)).concat(ids.filter(id => !(r(id) && r(id).a)));
    const rest = ids.filter(id => !first.includes(id));
    startSession(t.mm.id, first.concat(rest).slice(0, n || 20), 'practice', t.m.title + ' · ' + t.c.id + ' ' + t.c.t, 0, subLink(t.mm.id, t.c.sub) + '/exam');
  }

  /* ---------- Progress: revision time, the curve of right answers, every mock exam ---------- */
  function historyHtml() {
    const T = timeByDay(), today = dayKey(Date.now()), log = answerLog();
    const days = []; for (let k = 13; k >= 0; k--) days.push(dayKey(Date.now() - k * 864e5));
    const sum = o => Object.values(o || {}).reduce((a, v) => a + v, 0);
    const tot = Object.values(T).reduce((a, o) => a + sum(o), 0), week = days.slice(-7).reduce((a, d) => a + sum(T[d]), 0);
    // answers and right answers per day
    const A = {}; for (const [t, , ok] of log) { const d = dayKey(t), a = A[d] = A[d] || [0, 0]; a[0]++; a[1] += ok ? 1 : 0; }
    if (!tot && !log.length) return '';
    const W = 560, H = 150, P = { l: 42, r: 8, t: 12, b: 26 }, iw = W - P.l - P.r, ih = H - P.t - P.b, bw = iw / days.length;
    const mins = days.map(d => Math.round(sum(T[d]) / 60)), top = Math.max(30, Math.ceil(Math.max(...mins) / 30) * 30);
    const y = v => P.t + ih - ih * v / top;
    const lab = d => { const t = Date.parse(d + 'T12:00:00+01:00'); return fmtDay(t) + ' ' + new Date(t).getUTCDate(); };
    let bars = `<svg class="hx-c" viewBox="0 0 ${W} ${H}" role="img" aria-label="Revision time, the last 14 days">`;
    for (const g of [0, top / 2, top]) bars += `<line x1="${P.l}" x2="${W - P.r}" y1="${y(g).toFixed(1)}" y2="${y(g).toFixed(1)}" class="gl"/><text x="${P.l - 6}" y="${(y(g) + 4).toFixed(1)}" text-anchor="end" class="ax">${g ? (g >= 60 && g % 60 === 0 ? g / 60 + ' h' : g + "'") : '0'}</text>`;
    days.forEach((d, k) => {
      const x = P.l + k * bw, v = mins[k], hh = ih * v / top;
      bars += `<g><title>${lab(d)}: ${v ? hm(sum(T[d])) : 'no time'}${A[d] ? ', ' + A[d][0] + ' answers' : ''}</title><rect x="${x}" y="${P.t}" width="${bw}" height="${ih}" class="hit"/>${v ? `<path class="bar${d === today ? ' now' : ''}" d="M${(x + 3).toFixed(1)} ${(P.t + ih).toFixed(1)}V${(P.t + ih - hh + Math.min(4, hh)).toFixed(1)}q0 -${Math.min(4, hh).toFixed(1)} ${Math.min(4, hh).toFixed(1)} -${Math.min(4, hh).toFixed(1)}H${(x + bw - 3 - Math.min(4, hh)).toFixed(1)}q${Math.min(4, hh).toFixed(1)} 0 ${Math.min(4, hh).toFixed(1)} ${Math.min(4, hh).toFixed(1)}V${(P.t + ih).toFixed(1)}z"/>` : ''}
        ${k % 2 === 1 || days.length < 8 ? `<text x="${(x + bw / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle" class="ax${d === today ? ' b' : ''}">${d === today ? 'today' : lab(d)}</text>` : ''}</g>`;
    });
    bars += '</svg>';
    // the curve: share of right answers per day, on the days with 5 answers or more (the last 30 days)
    const cd = []; for (let k = 29; k >= 0; k--) { const d = dayKey(Date.now() - k * 864e5); if (A[d] && A[d][0] >= 5) cd.push([k, d, Math.round(100 * A[d][1] / A[d][0])]); }
    let curve = '';
    if (cd.length >= 2) {
      const x = k => P.l + iw - iw * k / 29, yy = v => P.t + ih - ih * v / 100;
      curve = `<svg class="hx-c" viewBox="0 0 ${W} ${H}" role="img" aria-label="Share of right answers per day, the last 30 days">`;
      for (const g of [0, 50, 100]) curve += `<line x1="${P.l}" x2="${W - P.r}" y1="${yy(g)}" y2="${yy(g)}" class="gl"/><text x="${P.l - 6}" y="${yy(g) + 4}" text-anchor="end" class="ax">${g}%</text>`;
      curve += `<path class="ln" d="${cd.map(([k, , v], i) => (i ? 'L' : 'M') + x(k).toFixed(1) + ' ' + yy(v).toFixed(1)).join('')}"/>`;
      curve += cd.map(([k, d, v]) => `<g><title>${lab(d)}: ${v}% right, ${A[d][0]} answers</title><circle cx="${x(k).toFixed(1)}" cy="${yy(v).toFixed(1)}" r="12" class="hit"/><circle cx="${x(k).toFixed(1)}" cy="${yy(v).toFixed(1)}" r="4" class="dot"/></g>`).join('');
      const l = cd[cd.length - 1];
      curve += `<text x="${Math.min(W - P.r, x(l[0]) + 0).toFixed(1)}" y="${(yy(l[2]) - 10).toFixed(1)}" text-anchor="end" class="ax b">${l[2]}%</text>`;
      curve += `<text x="${P.l}" y="${H - 8}" class="ax">${fmtDM(Date.now() - 29 * 864e5)}</text><text x="${W - P.r}" y="${H - 8}" text-anchor="end" class="ax">today</text></svg>`;
    }
    // this week by module
    const wm = {}; days.slice(-7).forEach(d => Object.entries(T[d] || {}).forEach(([m, v]) => { wm[m] = (wm[m] || 0) + v; }));
    const wmax = Math.max(1, ...Object.values(wm));
    const mrows = MODS.filter(mm => wm[mm.id]).map(mm => [mm.short, wm[mm.id], tc(mm.color)]).concat(wm.gen ? [['Home, progress, cards', wm.gen, 'var(--muted)']] : []);
    const tbl = days.slice().reverse().filter(d => sum(T[d]) || A[d]).map(d => `<tr><td>${lab(d)} ${fmtDM(Date.parse(d + 'T12:00:00+01:00')).split(' ')[1]}</td><td>${sum(T[d]) ? hm(sum(T[d])) : '—'}</td><td>${A[d] ? A[d][0] : 0}</td><td>${A[d] ? pct(A[d][1], A[d][0]) + '%' : '—'}</td></tr>`).join('');
    return `<section class="hx"><div class="sec-h"><h2>Time and progress</h2><p>Time counts while the site is open and you use it (it stops after 90 s without a tap or a scroll), on all your devices.</p></div>
      <div class="hx-g">
        <div class="hx-k"><div><span class="svn s">${hm(sum(T[today]))}</span><span class="svl">today</span></div><div><span class="svn s">${hm(week)}</span><span class="svl">last 7 days</span></div><div><span class="svn s">${hm(tot)}</span><span class="svl">since the start</span></div></div>
        <figure class="hx-f"><figcaption>Revision time, the last 14 days</figcaption>${bars}</figure>
        ${mrows.length ? `<div class="hx-m"><p class="hx-t">This week, by module</p><ul>${mrows.map(([n, v, c]) => `<li style="--cc:${c}"><span>${esc(n)}</span><span class="hx-b"><i style="width:${Math.max(3, 100 * v / wmax).toFixed(1)}%"></i></span><b>${hm(v)}</b></li>`).join('')}</ul></div>` : ''}
        <figure class="hx-f">${curve ? `<figcaption>Right answers per day, the last 30 days (days with 5 answers or more)</figcaption>${curve}` : '<figcaption>Right answers per day</figcaption><p class="small">The curve appears after two days with 5 answers or more.</p>'}</figure>
      </div>
      ${tbl ? `<details class="hx-d"><summary>See the numbers</summary><table><thead><tr><th>Day</th><th>Time</th><th>Answers</th><th>Right</th></tr></thead><tbody>${tbl}</tbody></table></details>` : ''}</section>`;
  }
  function examsHtml() {
    if (!S.ex.length) return '';
    const rows = S.ex.slice().reverse().map(e => { const p = e.p != null ? e.p : e.ok, mm = modMeta(e.mod);
      return `<tr style="--cc:${tc(mm.color)}"><td>${fmtDay(e.t)} ${fmtDM(e.t)}<small>${casa({ hour: '2-digit', minute: '2-digit' }, e.t)}</small></td><td><i class="hx-dot"></i>${esc(mm.short)}<small>${esc((e.title || '').replace(/^Exam · /, ''))}</small></td><td><b>${fp(p)}</b>/${e.n}<small>${pct(p, e.n)}%</small></td></tr>`; }).join('');
    return `<section class="hx hx-ex"><div class="sec-h"><h2>Every mock exam</h2><p>${S.ex.length} exam${S.ex.length > 1 ? 's' : ''} in exam mode, newest first, with the points as at the faculty.</p></div>
      <div class="hx-w"><table><thead><tr><th>When</th><th>Module</th><th>Points</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
  }

  /* ---------- the plan of the day: what to do today so that every module is ready on its exam day ---------- */
  // days are counted in Casablanca time: 'YYYY-MM-DD'
  // one formatter for every call (a new one each time made the calendar take a second to draw), and a small memory
  const _dkF = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca', year: 'numeric', month: '2-digit', day: '2-digit' }), _dkM = new Map();
  const dayKey = t => { t = typeof t === 'string' ? Date.parse(t) : +t; let k = _dkM.get(t); if (k === undefined) { if (_dkM.size > 4000) _dkM.clear(); k = _dkF.format(t); _dkM.set(t, k); } return k; };
  const dayGap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  // Each module spreads what is left (its need) evenly over the days until its exam: need ÷ days left = today's share.
  // Inside a module, the share goes to its chapters by score (final chapters first, then the most to do), 5 to 20 a chapter.
  // The plan is fixed at the first visit of the day (S.plan), so answering does not move the goal; it is saved with the account.
  function makePlan() {
    const today = dayKey(Date.now()), items = [];
    const needs = chapterNeeds();
    for (const mm of MODS) {
      const chs = needs.filter(t => t.mm.id === mm.id && t.need >= .5); if (!chs.length) continue;
      const days = Math.max(1, dayGap(today, dayKey(mm.date)));
      let left = Math.ceil(chs.reduce((a, t) => a + t.need, 0) / days);
      for (const t of chs.sort((x, y) => (y.fin - x.fin) || (y.need - x.need))) {
        if (left <= 0) break;
        const n = Math.min(20, t.qs.length, Math.max(Math.min(5, Math.ceil(t.need)), Math.min(Math.ceil(t.need), left)));
        items.push({ m: mm.id, c: t.c.id, n }); left -= n;
      }
    }
    return { d: today, t: Date.now(), items };
  }
  function todayPlan() {
    const today = dayKey(Date.now());
    // the account is not read yet (slow network): show a plan, but fix it only once the saved progress is known
    let plan = S.plan;
    if (!plan || plan.d !== today || !Array.isArray(plan.items)) { plan = makePlan(); if (!USER || !USER.uid || ACCT === USER.uid) { S.plan = plan; save(); } }
    // done today: the prof questions of the chapter answered since midnight (Casablanca, UTC+1 in winter)
    const since = Date.parse(today + 'T00:00:00+01:00'), done = {};
    for (const x of answerLog()) if (x[0] >= since && QBY[x[1]] && !PK[QBY[x[1]].cat] && QBY[x[1]].cat !== 'other') { const q = QBY[x[1]], k = q.mod + '/' + q.ch; (done[k] = done[k] || new Set()).add(x[1]); }
    const needs = chapterNeeds();
    const rows = plan.items.map(it => {
      const t = needs.find(x => x.mm.id === it.m && x.c.id === it.c); if (!t) return null;
      return { t, n: it.n, got: Math.min(it.n, done[it.m + '/' + it.c] ? done[it.m + '/' + it.c].size : 0) };
    }).filter(Boolean);
    return { d: today, rows, n: rows.reduce((a, r) => a + r.n, 0), got: rows.reduce((a, r) => a + r.got, 0) };
  }
  function todayCard() {
    const P = todayPlan(), nx = MODS.find(m => Date.now() < Date.parse(m.date) && DATA[m.id]);
    if (!P.rows.length) return nx ? `<section class="dplan"><div class="dp-h"><div><p class="dp-k">Today · ${fmtDay(Date.now())} ${fmtDM(Date.now())}</p><h2>Nothing left to plan</h2></div></div><p class="dp-f">Every chapter is in memory. Keep it there with the fading answers on the Progress page.</p></section>` : '';
    const left = P.n - P.got, all = !left;
    const mods = [...new Set(P.rows.map(r => r.t.mm.id))].length;
    let h = `<section class="dplan" id="today"><div class="dp-h"><div><p class="dp-k">Today · ${fmtDay(Date.now())} ${fmtDM(Date.now())}</p>
      <h2>${all ? 'Today\'s plan is done' : `${P.n} questions in ${P.rows.length} chapter${P.rows.length > 1 ? 's' : ''}`}</h2>
      <p class="dp-s">${all ? `${P.n} questions done. Anything more is a bonus.` : `${P.got ? P.got + ' done, ' + left + ' to go' : mods + ' module' + (mods > 1 ? 's' : '')}${nx ? ` · ${daysLeft(nx.date) ? nDays(daysLeft(nx.date)) + ' to ' + esc(nx.short) : esc(nx.short) + ' is today'}` : ''}`}</p></div>
      <div class="dp-r" role="img" aria-label="${P.got} of ${P.n} done"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.5" class="bg"/><circle cx="18" cy="18" r="15.5" class="fg" style="stroke-dasharray:${(97.4 * P.got / P.n).toFixed(1)} 97.4"/></svg><b>${pct(P.got, P.n)}<small>%</small></b></div></div>
      <ol class="dp-l">`;
    const SHOW = 6, firstTodo = P.rows.findIndex(x => x.got < x.n);
    P.rows.forEach((r, k) => {
      const t = r.t, ok = r.got >= r.n;
      if (k === SHOW) h += `</ol><details class="dp-more"><summary>${P.rows.length - SHOW} more chapter${P.rows.length - SHOW > 1 ? 's' : ''} today</summary><ol class="dp-l">`;
      h += `<li class="${ok ? 'ok' : ''}" style="--cc:${tc(t.s.color)}"><span class="code">${esc(t.c.id)}</span>
        <span class="tt"><b>${esc(t.c.t)}</b>${t.fin ? FINB : ''}<span>${esc(t.mm.short)} · ${fmtDay(t.mm.date)} ${fmtDM(t.mm.date)} · ${esc(t.why)}</span></span>
        <span class="dp-n">${ok ? '✓' : (r.got ? `<b>${r.got}</b>/` : '') + r.n + ' q'}</span>
        ${ok ? `<button class="btn" data-plan="${k}">Again</button>` : `<button class="btn${k === firstTodo ? ' go' : ''}" data-plan="${k}">Start</button>`}</li>`;
    });
    const fc = dueCards().length;
    h += `</ol>${P.rows.length > SHOW ? '</details>' : ''}${fc ? `<a class="dp-fc" href="#/cards"><span><b>${fc} flashcard${fc > 1 ? 's' : ''}</b> due today</span><span class="go">Review</span></a>` : ''}<p class="dp-f">Worked out from the exam dates, what is in memory in each chapter and the number of prof questions: each module gets its share of the days left. Chapters on the final come first; the chapters of former profs are left out. A new plan every morning.</p></section>`;
    _planRows = P.rows;
    return h;
  }
  let _planRows = [];
  function planGo(k) { const r = _planRows[k]; if (r) treat(r.t, Math.max(5, r.n - (r.got < r.n ? r.got : 0))); }
  /* ---------- what the profs ask most: chapters ranked by questions in past papers and class tests ---------- */
  const paperOf = src => src.replace(/ · .*/, '');
  const OTHER_PROF = { phy2: ['X0'], sem1: ['OLD', 'RX'] };   // chapters that only hold papers of a former or other professor
  function asked(mid) {
    const m = DATA[mid]; if (!m) return [];
    const skip = (OTHER_PROF[mid] || []).concat(offChs(mid));
    const real = m.q.filter(q => /^(exam|class|set)$/.test(q.cat) && !q.nc && !skip.includes(q.ch) && !q.src.every(x => /mock|student/i.test(x)));
    return m.chapters.map(c => {
      const qs = real.filter(q => q.ch === c.id), papers = [...new Set(qs.flatMap(q => q.src.map(paperOf)).filter(x => !/mock|student/i.test(x)))];
      return { c, s: sub(m, c.sub), n: qs.length, papers, v: vit(m.q.filter(q => q.ch === c.id && q.cat !== 'other')) };
    }).filter(r => r.n).sort((a, b) => b.n - a.n || b.papers.length - a.papers.length);
  }
  function askedRow(mid, r, max) {
    return `<li style="--cc:${tc(r.s.color)}"><a href="${subLink(mid, r.c.sub)}/exam/${encodeURIComponent(r.c.id)}" title="Practise the ${r.n} prof questions of ${esc(r.c.id)}">
      <span class="code">${esc(r.c.id)}</span><span class="t"><b>${esc(r.c.t)}</b>${finB(mid, r.c.id)}<small>${esc(r.papers.join(', '))}</small></span>
      <span class="rb" aria-hidden="true"><i style="width:${Math.max(4, 100 * r.n / max).toFixed(1)}%"></i></span>
      <span class="rn"><b>${r.n}</b> q · ${r.papers.length} paper${r.papers.length > 1 ? 's' : ''}</span>
      <span class="rm" title="${r.v.mem}% in memory"><i class="mm" style="--m:${r.v.mem}%"></i>${r.v.ans ? r.v.mem + '%' : ''}</span></a></li>`;
  }
  function radar(focus) {
    setNav('radar'); crumbs([['Most asked', '#/radar']]);
    let h = `<section class="rad-h"><h1>What the profs ask most</h1>
      <p>For each module, the chapters ranked by how many questions they had in the profs' past papers and class tests. The bar is the number of questions; the papers are listed under each chapter. Your memory for the chapter is on the right. Tap a chapter to practise it.</p></section>`;
    for (const mm of MODS) {
      const m = DATA[mm.id]; if (!m) continue;
      const rows = asked(mm.id); if (!rows.length) continue;
      const max = rows[0].n, papers = new Set(rows.flatMap(r => r.papers)), total = rows.reduce((t, r) => t + r.n, 0), dl = daysLeft(mm.date);
      const top = rows.slice(0, 8), rest = rows.slice(8);
      h += `<article class="radm" id="r-${mm.id}" style="--mc:${tc(mm.color)}"><header><a class="bt" href="#/s3/${mm.id}">${esc(m.title)}</a>
          <span class="bd">${fmtDay(mm.date)} ${fmtDM(mm.date)}${dl >= 0 ? ` · ${dLeft(dl)}` : ''} · ${total} questions in ${papers.size} papers</span></header>
        <ol class="radl">${top.map(r => askedRow(mm.id, r, max)).join('')}</ol>
        ${rest.length ? `<details class="radx"><summary>The other ${rest.length} chapters</summary><ol class="radl">${rest.map(r => askedRow(mm.id, r, max)).join('')}</ol></details>` : ''}</article>`;
    }
    h += `<p class="small bfoot">Counted from the papers on this site: real exams, class quizzes and the prof's question set only. Mock exams, student banks, tests without a known author, papers of former professors and chapters that are not on the final are left out. A chapter with few questions can still come up.</p>`;
    $('#app').innerHTML = h;
    if (focus) { const el = document.getElementById('r-' + focus); if (el) el.scrollIntoView(); }
  }

  function stats() {
    setNav('stats');
    const all = Object.values(DATA).flatMap(m => m.q.filter(q => q.cat !== 'other')), v = vit(all);
    const log = answerLog(), last = log.slice(-48);
    const days = new Set(log.map(x => new Date(x[0]).toDateString()));
    // days in a row with at least one answer, counting back from today (or from yesterday if nothing yet today)
    let streak = 0; const d = new Date(); if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
    while (days.has(d.toDateString())) { streak++; d.setDate(d.getDate() - 1); }
    const today = log.filter(x => new Date(x[0]).toDateString() === new Date().toDateString());
    let h = `<section class="station">
      <div class="st-h"><div><p class="st-k">Progress</p><h1>Your vitals</h1></div><p class="st-sub">${v.ans ? `${today.length ? today.length + ' answer' + (today.length > 1 ? 's' : '') + ' today' : 'No answer yet today'}${streak > 1 ? ` · ${streak} days in a row` : ''}` : 'Answer a few questions and your readings appear here.'}</p></div>
      <div class="st-v">
        <div class="sv1"><span class="svn">${v.mem}<small>%</small></span><span class="svl">in memory<i>each right answer fades with time, slower when you get it right again</i></span></div>
        <div><span class="svn s">${v.ans ? fp(v.pts) + '<small>/' + v.ans + '</small>' : '—'}</span><span class="svl">points</span></div>
        <div><span class="svn s">${v.ans}<small>/${v.n}</small></span><span class="svl">prof questions done</span></div>
        <div class="${v.due ? 'amb' : ''}"><span class="svn s">${v.due}</span><span class="svl">to review</span></div>
      </div>
      <div class="st-strip">${last.length ? rhythm(last.map(x => x[2]).concat(Array(Math.max(0, 48 - last.length)).fill(null)), { h: 84 }) : rhythm(Array(48).fill(null), { h: 84 })}</div>
      <p class="st-cap">${last.length ? `Your last ${last.length} answers. A tall beat is a right answer, a dip is a mistake.` : 'Each answer will draw one beat here.'}</p>
    </section>`;
    h += markCard();
    // triage
    const tri = triage().slice(0, 5);
    if (tri.length) {
      h += `<section class="tri"><div class="sec-h"><h2>Treat next</h2><p>Chapters with little in memory, many prof questions and an exam coming soon. Chapters on the final come first in their module; former profs' chapters are left out.</p></div><ol>`;
      tri.forEach((t, k) => {
        h += `<li style="--cc:${tc(t.s.color)}"><span class="code">${esc(t.c.id)}</span><span class="tt"><b>${esc(t.c.t)}</b><span>${esc(t.mm.short)} · ${esc(t.why)}</span></span><i class="mm" style="--m:${t.v.mem}%" title="${t.v.mem}% in memory"></i><button class="btn${k ? '' : ' go'}" data-treat="${k}">Start</button></li>`;
      });
      h += `</ol></section>`;
    }
    h += historyHtml();
    // one bed per module: a skyline of its chapters, bar height = memory, ghost = questions done
    h += `<section class="beds"><div class="sec-h"><h2>Every module</h2><p>One bar per chapter. The bar is what is in memory now, the outline what you have done. Tap a bar to work on it.</p></div>`;
    for (const mm of MODS) {
      const m = DATA[mm.id]; if (!m) continue;
      const mv = vit(m.q.filter(q => q.cat !== 'other')), dl = daysLeft(mm.date);
      let bars = '';
      for (const s of m.subs) {
        const chs = m.chapters.filter(c => c.sub === s.id).map(c => ({ c, qs: m.q.filter(q => q.ch === c.id && q.cat !== 'other') })).filter(x => x.qs.length);
        if (!chs.length) continue;
        bars += `<div class="sk-g" style="--sc:${tc(s.color)}"><div class="sk">${chs.map(({ c, qs }) => { const cv = vit(qs); const done = pct(cv.ans, cv.n);
          return `<a href="${subLink(mm.id, s.id)}/exam/${encodeURIComponent(c.id)}" style="--m:${cv.mem}%;--d:${done}%" class="${cv.due ? 'due' : ''}" title="${esc(c.id + ' · ' + c.t)}: ${cv.mem}% in memory, ${cv.ans} of ${cv.n} done${cv.due ? ', ' + cv.due + ' to review' : ''}"><i></i><span>${esc(c.id)}</span></a>`; }).join('')}</div><span class="sk-l">${esc(s.title)}</span></div>`;
      }
      const ex = S.ex.filter(e => e.mod === mm.id).slice(-6);
      h += `<article class="bed" style="--mc:${tc(mm.color)}"><header><a href="#/s3/${mm.id}" class="bt">${esc(mm.title)}</a><span class="bd">${dLeft(dl)}</span><span class="sp"></span>
        <span class="bm"><b>${mv.mem}%</b> in memory</span><span class="bm"><b>${mv.ans ? fp(mv.pts) + '/' + mv.ans : '—'}</b> points</span>${mv.due ? `<span class="bm amb"><b>${mv.due}</b> to review</span>` : ''}</header>
        <div class="skw">${bars}</div>${ex.length ? `<p class="bex">Exam mode: ${ex.map(e => `<span title="${new Date(e.t).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })}">${fp(e.p != null ? e.p : e.ok)}/${e.n}</span>`).join(' → ')}</p>` : ''}</article>`;
    }
    h += `</section>`;
    h += `<details class="hmore" id="hmore"><summary><b>Every chapter</b><span>One square per chapter: questions done, summaries read</span></summary>${board()}</details>`;
    h += examsHtml() + todayCard() + goalCard();
    // display + reset
    const tp = themePref();
    h += `<section class="setts"><div class="sec-h"><h2>Display</h2></div>
      <div class="seg" role="radiogroup" aria-label="Theme">${[['light', 'Light'], ['dark', 'Black'], ['auto', 'Same as my device']].map(([k, l]) => `<button role="radio" aria-checked="${tp === k}" class="${tp === k ? 'on' : ''}" data-th="${k}">${l}</button>`).join('')}</div>
      <p class="small">Black is easier on the eyes at night and saves battery on phones.</p>
      ${installHtml()}
      <div class="reset"><button class="lk" id="reset">Reset my progress</button><span class="small">Erases every answer saved on this device and in your account. Your own cards, the stars on chapters and cards, your CC marks and your revision calendar stay.</span></div>
      ${USER && USER.uid ? `<p class="small">The owner of the site can see your name, when you are online and your progress (questions done, points, time). Your CC marks are not shown to them.</p>` : ''}</section>`;
    $('#app').innerHTML = h;
    document.querySelectorAll('[data-treat]').forEach(b => b.onclick = () => treat(tri[+b.dataset.treat]));
    document.querySelectorAll('[data-plan]').forEach(b => b.onclick = () => planGo(+b.dataset.plan));
    $('#goalsel').onchange = e => { S.gl = { n: +e.target.value, t: Date.now() }; save(); const y = window.scrollY; stats(); window.scrollTo(0, y); };
    markFresh();
    document.querySelectorAll('[data-th]').forEach(b => b.onclick = () => setTheme(b.dataset.th));
    const ib = $('#instbtn'); if (ib) ib.onclick = () => { const e = _install; _install = null; e.prompt(); e.userChoice.finally(() => route()); };
    const b = $('#reset');
    b.onclick = () => { if (!b.dataset.c) { b.dataset.c = 1; b.textContent = 'Sure? Tap again to erase'; setTimeout(() => { b.dataset.c = ''; b.textContent = 'Reset my progress'; }, 4000); return; }
      // r0 = the date of the reset, kept with the progress: every device drops what is older, even one left open since
      // my settings, the stars on chapters and cards and my own cards stay
      S = { q: {}, ex: [], pref: S.pref, fav: S.fav, mc: S.mc, gl: S.gl, cal: S.cal, cc: S.cc, rp: S.rp, rpd: S.rpd, tour: S.tour, r0: Date.now() }; SESS = null; save(); saveSess(); clearTimeout(_ac); pushAccount(true); stats(); };
  }

  /* ---------- account: Google sign-in, progress saved with the account ---------- */
  // the account copy is one JSON text (field J): Firestore refuses arrays inside arrays, like the answer log [[t, id, ok], …],
  // and that refusal made every save fail from 6 Dec 2026. Older copies stored the object itself (field S).
  function cloudS(cloud) {
    if (!cloud) return null;
    if (typeof cloud.J === 'string') { try { return JSON.parse(cloud.J); } catch (e) { return null; } }
    return cloud.S || null;
  }
  // keepSess: the device in use keeps its own QCM (it is the one being used now, whatever the clocks of the devices say)
  function mergeProgress(cloud, keepSess) {
    const c = cloudS(cloud);
    if (!c || typeof c !== 'object') return;
    // a reset on any device: both copies lose what is older than it, and the date stays with the progress
    const r0 = Math.max(+S.r0 || 0, +c.r0 || 0);
    if (r0) {
      S.r0 = r0; dropBefore(S, r0); dropBefore(c, r0);
      if (SESS && (SESS.t || SESS.start || 0) < r0) { SESS = null; try { localStorage.removeItem(SKEY); } catch (e) { } }
    }
    // per question, the copy changed last wins (t = last answer, ts = last star change)
    for (const [id, r] of Object.entries(c.q || {})) { const l = S.q[id]; if (!l || tm(r) > tm(l)) S.q[id] = r; }
    const seen = new Set(S.ex.map(e => e.t)); for (const e of c.ex || []) if (!seen.has(e.t)) S.ex.push(e);
    S.ex.sort((x, y) => x.t - y.t);
    S.pref = Object.assign({}, c.pref || {}, S.pref);
    const lk = new Set((S.log || []).map(x => x[0] + x[1]));
    S.log = (S.log || []).concat((c.log || []).filter(x => !lk.has(x[0] + x[1]))).sort((a, b) => a[0] - b[0]).slice(-2000);
    S.sum = S.sum || {}; for (const [k, r] of Object.entries(c.sum || {})) { const l = S.sum[k]; if (!l || (r.t || 0) > (l.t || 0)) S.sum[k] = r; }
    // revision time: each device's own counter only grows, so the larger number is the right one
    if (c.tm && typeof c.tm === 'object') { S.tm = S.tm || {};
      for (const [d, D] of Object.entries(c.tm)) { const L = S.tm[d] = S.tm[d] || {};
        for (const [day, X] of Object.entries(D || {})) { const l = L[day] = L[day] || {}; for (const [m, v] of Object.entries(X || {})) if ((+v || 0) > (l[m] || 0)) l[m] = +v; } } }
    // diagrams labelled, look-alikes, virtual patients, pictures described, starred chapters and cards, my own cards, my CC marks, mistakes reported (and the ones the owner has done): entry by entry, the one changed last wins
    for (const f of ['lab', 'mix', 'sg', 'vp', 'ps', 'fav', 'mc', 'cc', 'pic', 'rp', 'rpd']) if (c[f] && typeof c[f] === 'object') { const L = S[f] = S[f] || {}; for (const [k, r] of Object.entries(c[f])) if (r && (!L[k] || (r.t || 0) > (L[k].t || 0))) L[k] = r; }
    // questions a day: like the revision time, each device's counter only grows; the goal changed last wins
    if (c.dq && typeof c.dq === 'object') { S.dq = S.dq || {};
      for (const [d, D] of Object.entries(c.dq)) { const L = S.dq[d] = S.dq[d] || {}; for (const [day, v] of Object.entries(D || {})) if ((+v || 0) > (L[day] || 0)) L[day] = +v; } }
    if (c.gl && c.gl.n && (!S.gl || (c.gl.t || 0) > (S.gl.t || 0))) S.gl = c.gl;
    // the revision calendar: the copy changed last wins
    if (c.cal && Array.isArray(c.cal.it) && (!S.cal || (c.cal.t || 0) > (S.cal.t || 0))) S.cal = c.cal;
    // the plan of the day: the same on every device, the one made first that day wins
    // duels with friends: the results of both copies
    if (c.qf && typeof c.qf === 'object') QUICK.merge(S.qf = S.qf || {}, c.qf);
    WEAK.merge(S, c);
    S.tour = TOUR.merge(S.tour, c.tour);
    if (c.du && typeof c.du === 'object') DUEL.merge(S.du = S.du || {}, c.du);
    const cp = c.plan; if (cp && cp.d && Array.isArray(cp.items) && (!S.plan || cp.d > S.plan.d || (cp.d === S.plan.d && (cp.t || 0) < (S.plan.t || 0)))) S.plan = cp;
    return keepSess ? false : mergeSess(cloud);
  }
  // everything dated before a reset (r0): answers and stars, exams, the answer log, summary marks and flashcards
  const tm = x => Math.max(x.t || 0, x.ts || 0);
  function dropBefore(o, r0) {
    if (o.q && typeof o.q === 'object') for (const [id, r] of Object.entries(o.q)) if (!r || tm(r) < r0) delete o.q[id];
    if (Array.isArray(o.ex)) o.ex = o.ex.filter(e => e && (e.t || 0) >= r0);
    if (Array.isArray(o.log)) o.log = o.log.filter(x => Array.isArray(x) && x[0] >= r0);
    if (o.sum && typeof o.sum === 'object') for (const [k, r] of Object.entries(o.sum)) if (!r || (r.t || 0) < r0) delete o.sum[k];
    for (const f of ['lab', 'mix', 'sg', 'vp', 'ps']) if (o[f] && typeof o[f] === 'object') for (const [k, r] of Object.entries(o[f])) if (!r || (r.t || 0) < r0) delete o[f][k];
    if (o.pic && typeof o.pic === 'object') for (const [k, r] of Object.entries(o.pic)) if (!r || (r.t || 0) < r0) delete o.pic[k];
    if (o.du && typeof o.du === 'object') for (const [k, r] of Object.entries(o.du)) if (!r || (r.t || 0) < r0) delete o.du[k];
    if (o.qf && typeof o.qf === 'object') QUICK.drop(o.qf, r0);
    WEAK.drop(o, r0);
    if (o.plan && (o.plan.t || 0) < r0) delete o.plan;
    // revision time: the days before the day of the reset
    if (o.tm && typeof o.tm === 'object') { const d0 = dayKey(r0); for (const D of Object.values(o.tm)) for (const day of Object.keys(D || {})) if (day < d0) delete D[day]; }
    if (o.dq && typeof o.dq === 'object') { const d0 = dayKey(r0); for (const D of Object.values(o.dq)) for (const day of Object.keys(D || {})) if (day < d0) delete D[day]; }
  }
  // the last QCM used on any device (field X): the one touched last wins. True when this device takes it.
  function mergeSess(cloud) {
    if (DEMO || !cloud || typeof cloud.X !== 'string') return false;
    let x = null; try { x = JSON.parse(cloud.X); } catch (e) { return false; }
    if (!x || typeof x !== 'object' || !Array.isArray(x.ids) || !x.ids.length) return false;
    if (SESS && (SESS.t || 0) >= (x.t || 0)) return false;
    if ((x.t || x.start || 0) < (+S.r0 || 0)) return false;   // a QCM from before a reset
    x.perm = x.perm || {}; x.sel = x.sel || {}; x.chk = x.chk || {}; x.i = Math.min(Math.max(0, +x.i || 0), x.ids.length - 1);
    x.course = SESS ? SESS.course : x.course;   // the course panel is a choice of this screen
    SESS = x; try { localStorage.setItem(SKEY, JSON.stringify(SESS)); } catch (e) { }
    return true;
  }
  // ACCT = uid whose cloud progress was read successfully in this visit; nothing is written to an account before that
  let ACCT = null, _chain = Promise.resolve(), SAVED = { t: 0, err: false };
  // one save at a time: read, merge, then write (another device may have saved since)
  function pushAccount(replace) {
    clearTimeout(_ac); _ac = null;
    _chain = _chain.then(() => pushNow(replace), () => pushNow(replace));
    return _chain;
  }
  async function pushNow(replace) {
    const uid = USER && USER.uid;
    if (!uid || ACCT !== uid || !window.EFM2Account) return;
    try {
      if (!replace) {
        const cloud = await window.EFM2Account.load(uid);
        if (!USER || USER.uid !== uid) return;
        mergeProgress(cloud, true); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
      }
      const sess = DEMO ? DEMO.s : SESS;
      if (sess && !sess.t) sess.t = sess.start || Date.now();
      await window.EFM2Account.save(uid, { app: 'efm2', v: 3, J: JSON.stringify(S), X: JSON.stringify(sess || null), t: Date.now() });
      SAVED = { t: Date.now(), err: false };
    } catch (e) { SAVED = { t: SAVED.t, err: true }; console.warn('EFM2: progress not saved to the account', e); }
    savedNote();
  }
  // the end of a QCM says where its answers are kept
  function savedNote() {
    const el = document.getElementById('savest'); if (!el) return;
    if (!USER || !USER.uid) { el.textContent = 'Saved on this device.'; el.className = 'saved'; return; }
    if (SAVED.err) { el.textContent = 'Not saved online yet (no connection?). It stays on this device and is sent at the next answer.'; el.className = 'saved bad'; return; }
    const at = SAVED.t ? new Date(SAVED.t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
    el.innerHTML = SAVED.t && Date.now() - SAVED.t < 60000 ? `${IC.cloud}<span>Saved in your Google account at ${at}. Open the site on your phone, iPad or PC to find it there.</span>` : `${IC.cloud}<span>Saving in your Google account…</span>`;
    el.className = 'saved' + (SAVED.t && Date.now() - SAVED.t < 60000 ? ' ok' : '');
  }
  // the Save button: everything goes to the account now, and this QCM becomes the one the other devices start from
  let _toast, _sbReset;
  function toast(t, bad) {
    let el = document.getElementById('toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = t; el.className = 'toast show' + (bad ? ' bad' : '');
    clearTimeout(_toast); _toast = setTimeout(() => { el.className = 'toast'; }, 4500);
  }
  async function saveNow() {
    const b = $('#savebtn'), lbl = $('#savelbl'), uid = USER && USER.uid;
    if (!uid || !b || b.classList.contains('busy')) return;
    clearTimeout(_sbReset); b.className = 'sbtn busy'; if (lbl) lbl.textContent = 'Saving…';
    try {
      if (ACCT !== uid) {   // the account was not read yet in this visit (slow network): read it first, never overwrite it blind
        const c = await window.EFM2Account.load(uid);
        if (!USER || USER.uid !== uid) { b.className = 'sbtn'; if (lbl) lbl.textContent = 'Save'; return; }   // another account signed in meanwhile
        mergeProgress(c, true); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } ACCT = uid;
      }
    } catch (e) { SAVED = { t: SAVED.t, err: true }; }
    if (SESS) { SESS.t = Date.now(); try { localStorage.setItem(SKEY, JSON.stringify(SESS)); } catch (e) { } }
    const before = SAVED.t;
    if (ACCT === uid) await pushAccount();
    const ok = ACCT === uid && !SAVED.err && SAVED.t > before;
    const at = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    b.className = 'sbtn ' + (ok ? 'ok' : 'bad'); if (lbl) lbl.textContent = ok ? 'Saved' : 'Not saved';
    b.title = ok ? 'Saved at ' + at + '. Tap to save again.' : 'Not saved. Check the connection and tap again.';
    toast(ok ? `Saved in your Google account at ${at}. Your phone, iPad and PC start from here${SESS && !SESS.done ? ' (question ' + (SESS.i + 1) + ' of ' + SESS.ids.length + ')' : ''}.`
      : 'Not saved: no connection to your Google account. Your answers stay on this device. Tap Save again in a moment.', !ok);
    _sbReset = setTimeout(() => { if (!b.classList.contains('busy')) { b.className = 'sbtn'; if (lbl) lbl.textContent = 'Save'; } }, 6000);
  }
  // coming back to a tab left open (the PC after working on the tablet): take what the other devices saved
  async function pullAccount() {
    const uid = USER && USER.uid;
    if (!uid || ACCT !== uid || !window.EFM2Account) return;
    try {
      const cloud = await window.EFM2Account.load(uid);
      if (!USER || USER.uid !== uid) return;
      const before = JSON.stringify(S.q), had = SESS;
      const took = mergeProgress(cloud); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
      if (location.hash.startsWith('#/q')) { if (took || SESS !== had) { PANEL = null; qView(); } }
      else if (took || JSON.stringify(S.q) !== before) sync();
    } catch (e) { }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { pullAccount(); ping(); }
    else { ping(true); if (_ac && USER && USER.uid) { clearTimeout(_ac); _ac = null; pushAccount(); } }   // phone locked, tab changed: save now
  });
  function showMe() {
    const b = $('#me'); if (!b) return;
    if (!USER) { b.hidden = true; const sb = $('#savebtn'); if (sb) sb.hidden = true; return; }
    b.hidden = false;
    const ini = (USER.name || USER.email || 'G').trim().charAt(0).toUpperCase();
    b.innerHTML = USER.photo ? `<img src="${esc(USER.photo)}" alt="" referrerpolicy="no-referrer">` : `<span>${USER.guest ? '?' : esc(ini)}</span>`;
    b.title = USER.guest ? 'Preview without account. Tap to leave.' : (USER.email + ' · tap to sign out');
    b.onclick = () => {
      if (!b.dataset.c) { b.dataset.c = 1; b.classList.add('ask'); b.insertAdjacentHTML('beforeend', `<em>${IC.out}Sign out?</em>`); setTimeout(() => { if (b) { b.dataset.c = ''; showMe(); } }, 3500); return; }
      if (USER.guest) { try { localStorage.removeItem('efm2-guest'); } catch (e) { } USER = null; showMe(); return loginView(); }
      leave();
    };
    const sb = $('#savebtn'); if (sb) { sb.hidden = !USER.uid; sb.onclick = saveNow; }
  }
  // signing out empties this device: only once everything is in the account, or when the person asks a second time
  let _leaving = false, _leaveAt = 0;
  async function leave() {
    if (_leaving) return; _leaving = true; clearTimeout(_ac); _ac = null;
    const uid = USER.uid, t0 = SAVED.t, late = setTimeout(() => toast('Saving your answers before you leave…'), 700);
    if (ACCT === uid) await Promise.race([pushAccount(), new Promise(ok => setTimeout(ok, 12000))]);
    clearTimeout(late); _leaving = false;
    if (!USER || USER.uid !== uid) return;
    if (!(ACCT === uid && SAVED.t > t0) && Date.now() - _leaveAt > 60000) {
      _leaveAt = Date.now();
      return toast('Not saved: no connection to your account, so you stay signed in and keep your answers. Sign out again now to leave without saving them.', true);
    }
    ping(true); PR.start = Date.now(); _leaveAt = 0; forgetDevice(); window.EFM2Account.signOut();
  }
  function forgetDevice() {
    S = { q: {}, ex: [], pref: {} }; SESS = null; PPL.forget();
    try { [KEY, SKEY, 'efm2-owner', MK].forEach(k => localStorage.removeItem(k)); } catch (e) { }
  }
  function enter() { document.body.classList.remove('gate'); showMe(); route(); setTimeout(() => DUEL.check(), 1500); }
  // the version (set in index.html) makes every phone fetch the new files after an update, not an old copy
  function loadScript(src) { return LOAD.script(src + (window.EFM2_V ? '?v=' + window.EFM2_V : '')); }
  async function boot() {
    if (!CFG) {
      let g = null; try { g = localStorage.getItem('efm2-guest'); } catch (e) { }
      if (g) { USER = { guest: true, name: '' }; return enter(); }
      return loginView();
    }
    $('#app').innerHTML = LOAD.html('Opening EFM2', { a: .72, b: .88 });
    try { await loadScript('vendor/account.js'); } catch (e) { return loginView('Could not reach Google. Check your connection and reload.'); }
    let first = true, authErr = null;
    // the first answer of Firebase never comes on some blocked browsers: show the sign-in screen after a while
    const nobody = setTimeout(() => { if (!USER && first) { first = false; loginView(); } }, 10000);
    window.EFM2Account.init(CFG, async u => {
      clearTimeout(nobody);
      if (!u) { USER = null; ACCT = null; showMe(); first = false; return loginView(authErr ? signInError(authErr) : null); }
      // progress on this device belongs to one account: never carry it into another one
      let owner = null; try { owner = localStorage.getItem('efm2-owner'); } catch (e) { }
      if (owner && owner !== u.uid) forgetDevice();
      try { localStorage.setItem('efm2-owner', u.uid); } catch (e) { }
      USER = u; ACCT = null;
      if (document.body.classList.contains('gate')) $('#app').innerHTML = LOAD.html('Reading your progress', { guess: true });
      // read the saved progress; on a slow network, open the site after 6 s and merge it when it arrives
      const read = window.EFM2Account.load(u.uid).then(c => ({ ok: true, c }), () => ({ ok: false }));
      const got = cloud => {
        if (USER !== u || !cloud.ok) return;   // another account signed in meanwhile, or the read failed: write nothing
        mergeProgress(cloud.c); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } ACCT = u.uid; pushAccount(true);
      };
      const r = await Promise.race([read, new Promise(ok => setTimeout(() => ok(null), 6000))]);
      if (USER !== u) return;
      if (r) got(r); else read.then(x => { got(x); if (USER === u && x.ok && !document.body.classList.contains('gate') && !location.hash.startsWith('#/q')) sync(); });
      if (first || document.body.classList.contains('gate')) { first = false; enter(); }
    }, e => { authErr = e; if (!USER) loginView(signInError(e)); });
  }

  /* ---------- who is online (SAM, 21 Dec 2026): each signed-in person leaves a small note presence/<uid>
     (name, page, device, time) about once a minute while the site is in front; only the site owner may read them.
     A note older than 2.5 min, or marked off (app sent to the background, signed out), means the person has left. ---------- */
  const PR = { last: 0, t: null, start: Date.now(), wait: 0 };
  const ONLINE_MS = 150000;
  const device = () => { const u = navigator.userAgent || ''; return /iPad|Tablet/i.test(u) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) || (/Android/i.test(u) && !/Mobi/i.test(u)) ? 'tablet' : /Mobi|iPhone|iPod|Android/i.test(u) ? 'phone' : 'computer'; };
  function whereNow() {
    const [a, b, c, d, e] = location.hash.replace(/^#\/?/, '').split('/').map(x => { try { return decodeURIComponent(x || ''); } catch (_) { return x || ''; } });
    const mt = id => modMeta(id).short || modMeta(id).title || id;
    const st = (m, x) => { const z = subsOf(m).find(y => y.id === x); return z ? z.title : x; };
    try {
      if (a === 'q' && SESS && SESS.mod) return `QCM · ${mt(SESS.mod)} · ${SESS.done ? 'results' : 'question ' + ((SESS.i || 0) + 1) + '/' + (SESS.ids || []).length}`;
      if ((a === 's3' || a === 'm') && b) {
        const part = { exam: 'Prof questions', summary: 'Course summary', practice: 'AI questions', cases: 'Clinical cases', td: 'TD cases' }[d] || '';
        let w = mt(b) + (c ? ' · ' + st(b, c) : '') + (part ? ' · ' + part : '');
        if (e && DATA[b]) w += ' · ' + e + ' ' + (d === 'summary' ? sumTitle(b, c, e) : chapter(DATA[b], e).t);
        return w;
      }
      if (a === 'mt' && midterm(b)) return 'Final / midterm questions · ' + mt(midterm(b).mod);
      if (a === 's3') return 'Semester 3';
      const pg = { mark: 'My predicted marks', final: 'Final exam training', stats: 'My progress', radar: 'Most asked in exams', cards: 'Cards due today', fav: 'My favourites', sheet: 'Values to remember', dates: 'Exam dates', guide: 'Exam guide', tools: 'Tools', tour: 'Tour of the site', reports: 'Mistakes reported', cal: 'Revision calendar', duel: 'Duel with a friend', eve: 'Morning sheet', lab: 'Label the diagrams', photos: 'Describe the picture', quick: 'Quick fire', weak: 'My weak points', mix: "Don't mix up", patient: 'Virtual patient', videos: 'Videos' }[a];
      return pg ? pg + (DATA[b] ? ' · ' + mt(b) : '') : 'Home';
    } catch (_) { return a || 'Home'; }
  }
  // off = the person is leaving (phone locked, other tab, signed out)
  function ping(off) {
    const A = window.EFM2Account;
    share(off);
    if (!USER || !USER.uid || !A || !A.ping || Date.now() < PR.wait) return;
    if (!off && document.visibilityState === 'hidden') return;
    PR.last = Date.now();
    A.ping(USER.uid, { n: USER.name || '', e: USER.email || '', ph: USER.photo || '', t: PR.last, s: PR.start, w: whereNow().slice(0, 160), dv: device(), off: !!off })
      // the Firestore rules do not allow the note yet: try again in 10 min, without filling the console
      .catch(e => { if (/permission/i.test((e && e.code) || '')) PR.wait = Date.now() + 600000; });
  }
  /* the summary of my progress for the owner's page "Everyone's progress": board/<uid>, sent when it changed, at most every
     4 min and when leaving. Only once the account was read (ACCT): a new device must not send an empty progress. */
  const SH = { uid: null, j: '', t: 0, wait: 0 }, SHARE_MS = 240000;
  // the answer is true once the summary is in the account of the site (a report of a mistake waits for it)
  function share(now) {
    const A = window.EFM2Account, uid = USER && USER.uid;
    if (!uid || ACCT !== uid || !A || !A.share || Date.now() < SH.wait) return Promise.resolve();
    if (SH.uid !== uid) Object.assign(SH, { uid, j: '', t: 0 });
    if (!now && Date.now() - SH.t < SHARE_MS) return Promise.resolve();
    let j; try { j = JSON.stringify(PPL.build()); } catch (e) { console.warn('EFM2: no progress summary', e); return Promise.resolve(); }
    if (j === SH.j) return Promise.resolve(true);
    const old = SH.j; SH.j = j; SH.t = Date.now();
    return A.share(uid, { n: (USER.name || '').slice(0, 200), e: USER.email || '', ph: USER.photo || '', t: SH.t, J: j }).then(() => true)
      .catch(e => { if (SH.uid !== uid) return; if (SH.j === j) SH.j = old; if (/permission/i.test((e && e.code) || '')) SH.wait = Date.now() + 600000; });
  }
  // after a page change: a new note, at most one every 30 s
  function pingSoon() { clearTimeout(PR.t); PR.t = setTimeout(() => ping(), Math.max(1500, 30000 - (Date.now() - PR.last))); }
  setInterval(() => { if (Date.now() - PR.last > 50000) ping(); }, 60000);
  addEventListener('pagehide', () => ping(true));
  /* the owner's pages (who is online, everyone's progress) open on a device once its private link #/desk/<key> was opened there, or
     once the code was typed under "Online" at the bottom of Tools (SAM, 24 Dec 2026); without it #/online and #/people show the home
     page. Only SHA-256 sums are here, because this file is public: never write the key or the code in the repo. A code is easy to
     guess and hides the pages, no more: the lists themselves are protected by the Firestore rules, which only let the owner read them. */
  const DESK = '98f05317e6f77ca9d90950228a7338c72997d3f445cf12ef8860e6a930f22b7c';
  const DESK_CODES = ['04de4c8ac145bbb3231a3b8ae0e74c98e69cfbb553564ab6e9d27624ec62ff58', '301f870b755baa436a80b9a6c7ce5eb508e78897fe90120c89e68181063abc1b'];   // of 'efm2-online:' + the code, in small letters without spaces
  const deskOk = () => { try { return !!(USER && USER.uid && localStorage.getItem('efm2-desk') === USER.uid); } catch (e) { return false; } };
  const sha = async t => { try { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { return ''; } };
  const deskKeep = () => { if (!USER || !USER.uid) return false; try { localStorage.setItem('efm2-desk', USER.uid); } catch (e) { } return deskOk(); };
  async function deskOpen(key) {
    const ok = await sha(key || '') === DESK;
    if (!/^#\/desk/.test(location.hash)) return;
    location.replace(ok && deskKeep() ? '#/online' : '#/');
  }
  // "Online" at the bottom of Tools: asks for the code once on this device, then opens the page straight away
  function deskBind(f) {
    const b = f.querySelector('#deskbtn'), fm = f.querySelector('#deskform'); if (!b) return;
    const open = () => { if (docked()) fly(null); else sideOpen(false); location.hash = '#/online'; };
    b.onclick = () => {
      if (deskOk()) return open();
      fm.hidden = !fm.hidden; b.setAttribute('aria-expanded', String(!fm.hidden));
      if (!fm.hidden) { fm.scrollIntoView({ block: 'nearest' }); $('#deskcode').focus(); }
    };
    fm.onsubmit = async e => {
      e.preventDefault();
      const i = $('#deskcode'), er = $('#deskerr'), ok = DESK_CODES.includes(await sha('efm2-online:' + i.value.toLowerCase().replace(/[^a-z0-9]/g, '')));
      if (!i.isConnected) return;
      if (ok && deskKeep()) return open();
      er.textContent = ok ? 'Sign in with Google first.' : 'Wrong code.'; i.setAttribute('aria-invalid', 'true'); i.select();
    };
  }

  /* ---------- the menu on the left (SAM, 22 Dec 2026: icons, much less text) ----------
     A rail of icons: the main pages, the six modules, the settings. A module, Tools or Settings opens a panel beside the rail.
     Docked from 761 px; on phones the rail and its panel come together as a drawer. Only the panel open is worked out. */
  const sic = k => EFM2IC(k);
  let FLY = null;   // the panel open: null, 'tools', 'set' or a module
  const RAIL = { anat3: 'Anatomy', vf: 'Vital', phy2: 'Physio', sem1: 'Semio', bioc: 'Biochem', hist: 'History' };
  const wideMQ = window.matchMedia ? matchMedia('(min-width:761px)') : { matches: false };
  const docked = () => wideMQ.matches && !document.body.classList.contains('side-off') && !document.body.classList.contains('with-course') && !document.body.classList.contains('evfocus');
  // the module of the page shown
  function curMod() {
    const hs = location.hash, mt = /^#\/mt\/([^/]+)/.exec(hs), m = (/^#\/(?:s3|radar|m|final|lab|eve|sheet|mark|quick|weak|videos|mix)\/([^/]+)/.exec(hs) || [])[1];
    return (m && DATA[m] ? m : '') || (/^#\/(photos|patient)/.test(hs) ? PICMOD : '') || (hs.startsWith('#/q') && SESS && DATA[SESS.mod] ? SESS.mod : '') || (mt && midterm(mt[1]) ? midterm(mt[1]).mod : '');
  }
  function railHtml() {
    const hs = location.hash || '#/', cur = curMod(), late = S.cal && Array.isArray(S.cal.it) ? calRead().rows.filter(x => x.late).length : 0, due = dueCards().length;
    const on = x => x ? ' class="on"' : '', dot = (n, t) => n ? `<i class="rdot" title="${n} ${t}"><span class="vh">${n} ${t}</span></i>` : '';
    const link = (h, k, t, act, more) => `<a href="${h}"${on(act)}${act ? ' aria-current="page"' : ''}>${sic(k)}<span>${t}</span>${more || ''}</a>`;
    const btn = (id, k, t, act, more, st, full) => `<button type="button" data-fly="${id}" aria-expanded="${FLY === id}" aria-controls="fly"${on(act)}${st ? ` style="${st}"` : ''}${full ? ` title="${esc(full)}"` : ''}>${sic(k)}<span>${t}</span>${more || ''}</button>`;
    const tool = !cur && [['#/tools']].concat(PAGES).some(([h]) => hs === h || hs.startsWith(h + '/'));
    const live = SESS && !SESS.done && SESS.ids && SESS.ids.length && DATA[SESS.mod] && !hs.startsWith('#/q');
    return `<nav class="rail" aria-label="Main"><button class="side-x" id="sidex" type="button" aria-label="Close the menu">×</button>
      ${live ? `<a href="#/q" class="side-cont" title="Continue my QCM, question ${SESS.i + 1} of ${SESS.ids.length}">${sic('play')}<span>Continue</span></a>` : ''}
      ${link('#/', 'home', 'Home', hs === '#/' || hs === '#')}
      ${link('#/cal', 'cal', 'Calendar', hs.startsWith('#/cal'), dot(late, 'late'))}
      ${btn('tools', 'tools', 'Tools', tool, dot(due, 'cards due'))}
      ${link('#/stats', 'chart', 'Progress', hs.startsWith('#/stats'))}
      <hr>${MODS.filter(mm => DATA[mm.id]).map(mm => btn(mm.id, mm.id, RAIL[mm.id] || esc(mm.short), cur === mm.id, '', `--mc:${tc(mm.color)}`, `${mm.title}, exam ${fmtDM(mm.date)}`)).join('')}
      <hr>${btn('set', 'gear', 'Settings')}</nav>`;
  }
  const favCount = () => Object.values(S.q).filter(r => r && r.s).length + favList('').length;
  function flyHtml() {
    if (!FLY) return '';
    if (FLY === 'tools') {
      const n = { '#/cards': dueCards().length, '#/fav': favCount() };
      return `<h2>Tools</h2><div class="ftiles">${PAGES.map(([h, k, t]) => `<a href="${h}">${sic(k)}<span>${t}</span>${n[h] ? `<small>${n[h]}</small>` : ''}</a>`).join('')}</div>
        <div class="desk"><button type="button" id="deskbtn"${deskOk() ? '' : ' aria-expanded="false" aria-controls="deskform"'}>Online</button>
          <form id="deskform" hidden><label class="vh" for="deskcode">Code</label><input class="txt" id="deskcode" maxlength="40" placeholder="Code" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-describedby="deskerr"><button class="btn" type="submit">Open</button><p id="deskerr" role="alert"></p></form></div>`;
    }
    if (FLY === 'set') {
      const sw = (id, k, t, v, tip) => `<button class="side-theme" id="${id}" type="button" aria-pressed="${v ? 'true' : 'false'}"${tip ? ` title="${tip}"` : ''}>${sic(k)}<span>${t}</span><i class="sw2" aria-hidden="true"></i></button>`;
      return `<h2>Settings</h2>${sw('sidetheme', 'moon', 'Dark mode', DARK)}${sw('sidesw', 'timer', 'Stopwatch', window.EFM2SW && EFM2SW.shown())}${sw('sidegl', 'words', 'Word definitions', window.EFM2GL && EFM2GL.on(), 'Point at a medical word, or tap it on a phone: simple English and French')}`;
    }
    const mm = modMeta(FLY), m = DATA[FLY]; if (!m) return '';
    const kinds = (s, base) => {
      const chs = m.chapters.filter(c => c.sub === s.id), nt = (m.tq || []).some(q => q.sub === s.id && q.tdc);
      return [[chs.some(c => chReady(mm.id, s.id, c.id)), '/summary', 'book', 'Course', 'Course summary'], [m.q.some(q => q.sub === s.id && q.cat !== 'other'), '/exam', 'prof', 'Prof', 'Prof questions'],
        [m.gq.some(q => q.sub === s.id), '/practice', 'ai', 'AI', 'AI questions'], [m.cq.some(q => q.sub === s.id), '/cases', 'cases', 'Cases', 'Clinical cases'], [nt, '/td', 'td', 'TD', 'TD cases']]
        .filter(x => x[0]).map(([, u, k, t, full]) => `<a href="${base + u}" aria-label="${esc(s.title)}: ${full}" title="${full}">${sic(k)}<span>${t}</span></a>`).join('');
    };
    return `<h2 style="--mc:${tc(mm.color)}"><a href="#/s3/${mm.id}">${esc(mm.title)}</a><small>${fmtDate(mm.date)}</small></h2>
      ${m.subs.map(s => `<div class="fs" style="--sc:${tc(s.color || mm.color)}">${m.subs.length > 1 ? `<a class="side-st" href="${subLink(mm.id, s.id)}">${sic('s-' + s.id)}<span>${esc(s.title)}</span></a>` : ''}<div class="fk">${kinds(s, subLink(mm.id, s.id))}</div></div>`).join('')}
      <div class="ft">${modTools(mm.id).map(([h, k, t]) => `<a href="${h}"${h.startsWith('#/mt/') ? ' class="side-fin"' : ''}>${sic(k)}<span>${esc(t)}</span></a>`).join('')}</div>`;
  }
  // the link of the page shown, in the panel: the longest one the address starts with
  function sideMark(el) {
    const hs = location.hash || '#/'; let best = null, bl = 0;
    el.querySelectorAll('a[href^="#/"]').forEach(a => { const x = a.getAttribute('href'); if ((hs === x || hs.startsWith(x + '/')) && x.length > bl) { best = a; bl = x.length; } });
    if (best) { best.classList.add('on'); best.setAttribute('aria-current', 'page'); }
  }
  function sideNav() {
    const el = $('#side'); if (!el) return;
    const rail = el.querySelector('.rail'), top = rail ? rail.scrollTop : 0;
    el.innerHTML = railHtml() + `<div class="fly" id="fly"${FLY ? '' : ' hidden'}></div>`;
    el.querySelector('.rail').scrollTop = top;
    flyDraw(); tabMark();
    el.querySelectorAll('[data-fly]').forEach(b => b.onclick = () => fly(FLY === b.dataset.fly && docked() ? null : b.dataset.fly));
    const x = $('#sidex'); if (x) x.onclick = () => sideOpen(false);
    el.onclick = e => { if (e.target.closest('a')) { if (docked()) fly(null); else sideOpen(false); } };
  }
  function flyDraw() {
    const f = $('#fly'); if (!f) return;
    f.hidden = !FLY; f.innerHTML = flyHtml(); if (FLY) sideMark(f); deskBind(f);
    document.body.classList.toggle('fly-open', !!FLY);
    const th = $('#sidetheme'); if (th) th.onclick = () => { const k = FLY; setTheme(DARK ? 'light' : 'dark'); fly(k); };
    const sw = $('#sidesw'); if (sw) sw.onclick = () => { if (window.EFM2SW) EFM2SW.toggle(); if (!docked()) sideOpen(false); };
    const gl = $('#sidegl'); if (gl) gl.onclick = () => { if (window.EFM2GL) EFM2GL.toggle(); };
  }
  function fly(k) {
    FLY = k;
    document.querySelectorAll('#side [data-fly]').forEach(b => b.setAttribute('aria-expanded', String(b.dataset.fly === k)));
    flyDraw();
    // the AI questions, cases and TD of a module are in files loaded when it opens
    if (k && DATA[k] && !extraOk(k)) needMod(k).then(() => { if (FLY === k) flyDraw(); }, () => { });
  }
  function sideOpen(v) {
    document.body.classList.toggle('side-open', v);
    const b = $('#sidebtn'); if (b) b.setAttribute('aria-expanded', String(v || docked()));
    if (v && !FLY) { FLY = curMod() || 'tools'; sideNav(); }
    if (v) { const a = $('#side .rail .on') || $('#side a'); if (a) a.focus({ preventScroll: true }); }
  }
  function sideToggle() {
    if (wideMQ.matches && !document.body.classList.contains('with-course')) {
      const off = !document.body.classList.contains('side-off');
      document.body.classList.toggle('side-off', off);
      try { localStorage.setItem('efm2-side', off ? 'off' : 'on'); } catch (e) { }
      sideOpen(false); return;
    }
    sideOpen(!document.body.classList.contains('side-open'));
  }
  function sideInit() {
    try { if (localStorage.getItem('efm2-side') === 'off') document.body.classList.add('side-off'); } catch (e) { }
    const b = $('#sidebtn'); if (b) b.onclick = sideToggle;
    const bg = $('#sidebg'); if (bg) bg.onclick = () => sideOpen(false);
    // the panel beside the docked menu closes on a click anywhere else
    document.addEventListener('pointerdown', e => { if (FLY && docked() && !e.target.closest('#side')) fly(null); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && FLY && docked()) { const k = FLY; fly(null); const b = document.querySelector(`#side [data-fly="${k}"]`); if (b) b.focus(); } });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('side-open')) { sideOpen(false); const sb = $('#sidebtn'); if (sb) sb.focus(); } });
    const f = () => { if (docked()) sideOpen(false); else { const sb = $('#sidebtn'); if (sb) sb.setAttribute('aria-expanded', String(document.body.classList.contains('side-open'))); } };
    wideMQ.addEventListener ? wideMQ.addEventListener('change', f) : wideMQ.addListener && wideMQ.addListener(f);
    f();
    // the docked menu starts under the top bar, whatever its height (iPhone notch, bigger text)
    const th = () => { const t = $('#top'); if (t && t.offsetHeight) document.documentElement.style.setProperty('--toph', t.offsetHeight + 'px'); };
    th(); window.addEventListener('resize', th);
  }

  /* the tab bar of phones (Dec 2026): Home, Calendar, the QCM (continue it, or the modules), Tools (SAM, 25 Dec 2026), Progress */
  function tabMark() {
    const tb = $('#tabbar'); if (!tb) return;
    const hs = location.hash || '#/', live = SESS && !SESS.done && SESS.ids && SESS.ids.length && DATA[SESS.mod];
    const mid = $('#tabmid');
    if (mid) { mid.setAttribute('href', live ? '#/q' : '#/s3'); mid.querySelector('span').textContent = live ? 'Continue' : 'Modules'; mid.classList.toggle('live', !!live); }
    const k = hs === '#/' || hs === '#' ? 'home' : hs.startsWith('#/cal') ? 'cal' : /^#\/(stats|mark)/.test(hs) ? 'stats' : /^#\/(s3|m|mt|q|sheet)(\/|$)/.test(hs) ? 'study' : /^#\/tools(\/|$)/.test(hs) || PAGES.some(([h]) => hs === h || hs.startsWith(h + '/')) ? 'tools' : '';
    tb.querySelectorAll('[data-tab]').forEach(a => { const on = a.dataset.tab === k; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  }
  function tabInit() {
    document.querySelectorAll('#tabbar [data-ic]').forEach(b => b.insertAdjacentHTML('afterbegin', EFM2IC(b.dataset.ic)));
  }

  /* ---------- revision calendar (SAM, 19 Dec 2026): every chapter on a day before its exam, weeks that fill up, editable ----------
     S.cal = { v: version (3), t: last change, made: first build, s: first day, h: hours a day, he: hours on an exam day (after the exam), off: {day: 1},
               hd: {day: hours} hours of one day, st: {L key: 1 already learned / 2 not on the exam}, it: [item] }
     item = { k, d: 'YYYY-MM-DD' ('' = done before the calendar or no day left), p: 1 moved by hand (Rebuild keeps it),
              x: 1 ticked / 0 unticked by hand (no x = worked out from the site), rm: 1 removed, txt + min: a task of one's own }
     k = 'L|mod|chapter' learn a chapter (a lecture: N2 = N2a + N2b + N2c) · 'V|mod|chapter' review it · 'R|mod|sub' revise a sub-module ·
         'M|mod' mock exam · 'D|day' the daily recall · 'T|id' own task.
     Placing: see calBuild. */
  const CAL_DEF = { h: 6, he: 4 };   // 6 h a day since 21 Dec: the four passes of every chapter
  // 2 (20 Dec): one task a chapter, every module at its own pace. 3 (20 Dec, with SAM): chapters already learned, learn then
  // review, the last days before each exam on that module only, 30 min of recall on the other days, hours day by day
  // 4 (20 Dec, evening): the endocrine chapters set "not on the exam" by the first fill-in go back to learn (SAM: all on the final)
  // 5 (21 Dec, SAM): three passes a chapter, each shorter (1st 100 %, 2nd about 50 %, 3rd about 30 %, questions counted),
  //   the 3rd in the days on one module only; it replaces the revision of a sub-module. st 3 = 1st and 2nd passes done
  const CAL_V = 5;
  const MAB = { anat3: 'A3', vf: 'VF', phy2: 'P2', sem1: 'S1', bioc: 'BC', hist: 'H' };   // short names for the phone grid
  const dPlus = (d, n) => dayKey(Date.parse(d + 'T12:00:00+01:00') + n * 864e5);
  const exDay = mm => dayKey(mm.date);
  const calMods = () => MODS.filter(mm => DATA[mm.id]);
  const dNum = d => +d.slice(8, 10);
  const dLong = d => casa({ weekday: 'long', day: 'numeric', month: 'long' }, Date.parse(d + 'T12:00:00+01:00'));
  const dShort = d => { const t = Date.parse(d + 'T12:00:00+01:00'); return fmtDay(t) + ' ' + fmtDM(t); };
  const hm2 = m => m >= 60 ? (Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '')) : m + ' min';
  const REC_MIN = 30;   // the daily recall
  // what SAM told Claude on 20 Dec 2026: chapters already learned once (1) and not on the exam (2), keys of the calendar
  const CAL_SAM = {
    st: Object.assign({},
      ...['N1', 'N2', 'N3', 'N4', 'N5', 'N6', 'N7', 'N9', 'N10', 'E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8', 'F4', 'F5', 'O4', 'O5', 'O6'].map(c => ({ ['L|anat3|' + c]: 1 })),
      ...['F1', 'F2', 'F3', 'O1', 'O2', 'O3'].map(c => ({ ['L|anat3|' + c]: 2 })),
      ...['A', 'B', 'C', 'FA1', 'FA2', 'FA3', 'FA4', 'FA5', 'FA6', 'FA7', 'FA8'].map(c => ({ ['L|vf|' + c]: 1 })),
      ...['R1', 'R2', 'R3', 'B1', 'B2', 'B3', 'N1', 'N2', 'N3', 'M1', 'M2'].map(c => ({ ['L|phy2|' + c]: 1 })),
      // Semiology: respiratory all, cardio C1-C3, endocrine of the CC (thyroid, pituitary/acromegaly, adrenal/Cushing, diabetes;
      // the final has every endocrine chapter), digestive G1, GERD, nausea, GI bleeding, constipation, jaundice
      ...['R1', 'R2', 'R3', 'C1', 'C2', 'C3', 'E1', 'E2', 'E4', 'E6', 'G1', 'G2', 'G4', 'G5', 'G8', 'G9'].map(c => ({ ['L|sem1|' + c]: 1 })),
      ...['C1', 'C2', 'C3', 'C4', 'C5', 'C7', 'C8'].map(c => ({ ['L|bioc|' + c]: 1 })), ...['C6', 'C9', 'C12', 'C14'].map(c => ({ ['L|bioc|' + c]: 2 }))),   // C6, C9, C14: 25 Dec
    hd: { '2026-12-31': 4 }
  };
  // a lecture split in several site chapters (N2a, N2b, N2c = the Cerebrum lecture) is one chapter of the calendar
  const chBase = id => id.replace(/(\d)[a-z]$/, '$1');
  function lecTitle(cs) {
    if (cs.length === 1) return cs[0].t;
    const h = cs.map(c => c.t.includes(':') ? c.t.split(':')[0].replace(/\s+(I{1,3}|IV|\d)$/, '').trim() : null);
    return h[0] && h.every(x => x === h[0]) ? h[0] : cs.map(c => c.t).join(' · ');
  }
  // half of a lecture off the final, the other half on it (as F3b beside F3a, 28 to 31 Dec): the task of the lecture is only the half that is on it
  const offPart = mid => { const o = FIN.OFF[mid] || []; return o.filter(c => DATA[mid].chapters.some(x => x.id !== c && chBase(x.id) === chBase(c) && !o.includes(x.id))); };
  let _calT = null;
  // every task of the calendar, in time order inside a module: learn each chapter, review each chapter, revise each sub-module, the mock exam
  function calTasks() {
    if (_calT) return _calT;
    const out = [], r5 = (x, lo) => Math.max(lo || 30, Math.round(x / 5) * 5);
    for (const mm of calMods()) {
      const m = DATA[mm.id], skip = (NOPLAN[mm.id] || []).concat(offPart(mm.id)), learn = [], review = [], third = [], cram = [], ids = new Set(m.chapters.map(c => c.id));
      for (const s of m.subs) {
        const groups = [];
        for (const c of m.chapters.filter(c => c.sub === s.id && !skip.includes(c.id))) {
          const b = ids.has(chBase(c.id)) ? c.id : chBase(c.id), g = groups[groups.length - 1];
          if (g && g.b === b) g.cs.push(c); else groups.push({ b, cs: [c] });
        }
        for (const g of groups) {
          let qs = [], sums = [], nq = 0;
          for (const c of g.cs) { const cq = m.q.filter(q => q.ch === c.id && q.cat !== 'other' && !/^bo\d/.test(q.id));   /* not the question bank 2016-2022 (1 Jan 2027): the days already planned keep their length */ qs = qs.concat(cq); sums = sums.concat(chSums(mm.id, s.id, c.id)); nq += Math.min(cq.length, 40); }
          if (!qs.length && !sums.length) continue;
          const np = Math.max(1, sums.length), base = { mm, m, s, c: g.cs[0], cs: g.cs, code: g.b, title: lecTitle(g.cs), qs, sums, lk: `L|${mm.id}|${g.b}` };
          // 1st pass: about 20 min a summary part (a whole chapter when it has no parts) and 1.5 min a prof question (40 a chapter at most)
          learn.push(Object.assign({ k: `L|${mm.id}|${g.b}`, kind: 'L', min: r5(20 * np + 1.5 * nq) }, base));
          // 2nd pass, two days later at least: the summary in recall mode, the flashcards, the questions again (10 min a part, 1 min a question)
          review.push(Object.assign({ k: `V|${mm.id}|${g.b}`, kind: 'V', min: r5(10 * np + nq, 15) }, base));
          // 3rd pass, on the days on its module only: quick recall and every prof question again (5 min a part, 45 s a question)
          third.push(Object.assign({ k: `W|${mm.id}|${g.b}`, kind: 'W', min: r5(5 * np + .75 * nq, 10) }, base));
          // 4th pass, the cram of the eve (SAM, 21 Dec): the prof questions fast and a quick read of the summary (2 min a part, 20 s a question)
          cram.push(Object.assign({ k: `X|${mm.id}|${g.b}`, kind: 'X', min: r5(2 * np + nq / 3, 5) }, base));
        }
      }
      out.push(...learn, ...review, ...third, ...cram);
      out.push({ k: `M|${mm.id}`, mm, m, kind: 'M', min: m.q.some(q => q.cat !== 'other') ? 90 : 60 });
    }
    return (_calT = out);
  }
  // the keys of the first calendar (one task a site chapter, Vital Functions A to G one task a part) behind a task of now
  const calOldKeys = t => t.kind !== 'L' ? [t.k] : t.cs.length > 1 ? t.cs.map(c => `L|${t.mm.id}|${c.id}`) : t.sums.length > 1 ? t.sums.map(p => `L|${t.mm.id}|${t.c.id}|${p}`) : [t.k];
  function calCap(C, d) {
    if (C.off && C.off[d]) return 0;
    const last = calMods().slice(-1)[0];
    if (!last || d >= exDay(last)) return 0;
    if (C.hd && C.hd[d] != null) return Math.round(C.hd[d] * 60);
    return Math.round((calMods().some(mm => exDay(mm) === d) ? C.he : C.h) * 60);
  }
  // the exam before a module's exam: its revision days start that day (after the exam)
  const prevMod = mm => { const l = calMods(), i = l.indexOf(mm); return i > 0 ? l[i - 1] : null; };
  const winFrom = (C, mm) => { const p = prevMod(mm); return Math.max(C.made || 0, p ? Date.parse(p.date) : 0); };
  // the days on one module only: the last three before its exam, from the afternoon of the exam before it at the earliest
  function focusDays(mm) {
    const eve = dPlus(exDay(mm), -1), p = prevMod(mm), from = p && exDay(p) > dPlus(eve, -2) ? exDay(p) : dPlus(eve, -2), l = [];
    for (let x = from; x <= eve; x = dPlus(x, 1)) l.push(x);
    return l;
  }
  const focusOf = d => calMods().find(mm => focusDays(mm).includes(d)) || null;
  // cram only (23 Dec, SAM: History): every pass of the module in its own last days, none on the mixed days, no 3rd pass
  const calCram = (C, t) => !!(C && C.cram && t.mm && C.cram[t.mm.id]);
  const calState2 = (C, k) => (C && C.st && C.st[k]) || 0;   // 0 to learn, 1 already learned, 2 not on the exam
  // the daily recall: the chapters learned the day before and a week before
  function recallOf(C, d) {
    const T = {}; calTasks().forEach(t => { T[t.k] = t; });
    return (C.it || []).filter(o => o.k.startsWith('L|') && !o.rm && (o.d === dPlus(d, -1) || o.d === dPlus(d, -7)) && T[o.k]).map(o => T[o.k]);
  }
  // done: ticked by hand, or seen on the site (summary read or most prof questions answered, revision questions redone, a mock exam)
  // no day on purpose: not on the exam, or its pass was done before the calendar
  function calNoDay(t, C) {
    const st = calState2(C, t.lk || t.k);
    return st === 2 || (t.kind === 'L' && (st === 1 || st === 3)) || (t.kind === 'V' && st === 3) || (t.kind === 'W' && calCram(C, t));
  }
  function calDone(it, t, C) {
    if (it.x === 1) return true; if (it.x === 0) return false;
    if (t.k.startsWith('T|')) return false;
    const st = C && C.st && C.st[t.lk || t.k];
    if (t.kind === 'V' && st === 3) return true;
    if (t.kind === 'L') {
      if (st === 1 || st === 3) return true;
      const read = t.sums.length && t.sums.every(k => { const r = (S.sum || {})[t.mm.id + '-' + t.s.id + '-' + k] || {}; return r.u || r.r; });
      const ans = t.qs.filter(q => S.q[q.id] && S.q[q.id].a).length;
      return !!read || (t.qs.length > 0 && ans >= .8 * t.qs.length);
    }
    if (t.kind === 'D') {   // 15 questions answered that day
      let n = 0; for (const x of answerLog()) if (dayKey(x[0]) === it.d) n++;
      return n >= 15;
    }
    if (t.kind === 'V' || t.kind === 'W' || t.kind === 'X') {   // most of its prof questions answered again from its day on (tick it by hand when done early)
      if (!it.d) return false;
      const from0 = Math.max(C.made || 0, Date.parse(it.d + 'T00:00:00+01:00'));
      if (t.cs.every(c => PASS.doneAt(t.mm.id, c.id) >= from0)) return true;   // a pass of these chapters finished since that day (pass.js)
      if (!t.qs.length) return false;
      const from = from0, ids = new Set(t.qs.map(q => q.id)), seen = new Set();
      for (const x of answerLog()) if (x[0] >= from && ids.has(x[1])) seen.add(x[1]);
      return seen.size >= .6 * t.qs.length;
    }
    const from = winFrom(C, t.mm);
    if (t.kind === 'M') return S.ex.some(e => e.mod === t.mm.id && (e.t || 0) >= from);
    if (t.kind === 'R') {
      if (!t.nq) return false;
      const seen = new Set(); for (const x of answerLog()) if (x[0] >= from) { const q = QBY[x[1]]; if (q && q.mod === t.mm.id && q.sub === t.s.id && q.cat !== 'other' && !PK[q.cat]) seen.add(x[1]); }
      return seen.size >= .5 * t.nq;
    }
    return false;
  }
  // a calendar of an older version: its ticks, removals and hand moves carried to the tasks of now (a chapter ticked when all its parts were)
  function calMigrate(C) {
    const old = {}; for (const o of C.it || []) old[o.k] = o;
    const it = calTasks().map(t => {
      const ks = old[t.k] ? [t.k] : calOldKeys(t), os = ks.map(k => old[k]).filter(Boolean), o = { k: t.k, d: '' };
      if (os.length === ks.length && os.every(x => x.x === 1)) o.x = 1;
      else if (os.some(x => x.x === 0)) o.x = 0;
      if (os.length === ks.length && os.every(x => x.rm)) o.rm = 1;
      if (ks.length === 1 && os[0] && os[0].p && os[0].d) { o.p = 1; o.d = os[0].d; }
      return o;
    });
    const st = Object.assign({}, C.st || {});
    if (['E3', 'E5', 'E7'].every(c => st['L|sem1|' + c] === 2)) ['E3', 'E5', 'E7'].forEach(c => { delete st['L|sem1|' + c]; });
    // 21 Dec: the four passes need 6 h a day (SAM chose it); 3 h after an exam (the first default) becomes the afternoon (4 h)
    return calBuild(Object.assign({}, C, { v: CAL_V, st, h: (C.v || 1) < 5 && C.h === 5 ? CAL_DEF.h : C.h, he: C.he === 3 ? CAL_DEF.he : C.he, it: it.concat((C.it || []).filter(o => /^[TD]\|/.test(o.k))) }), true);
  }
  /* Placing (v3, 20 Dec, with SAM):
     1. the days on one module only (the last three before each exam, see focusDays) take that module's reviews, then its
        revisions, then its mock exam on the eve, from the eve backwards. Reviews that do not fit go to the mixed days.
     2. the mixed days (all the others) start with 30 min of recall, then take the chapters still to learn, every module at
        its own steady pace until its days on its own begin: a share of the day in proportion to what it still has to do over
        the time left, a floor so that the modules with an earlier exam finish in time, at most three modules a day.
     3. what is left: the first free day before its exam (its own days included), else the lightest day (counted as too much).
     A chapter already learned (C.st = 1) has no learn task, only its review; a chapter not on the exam (2) has none. */
  // fix (21 Dec, SAM: « un programme qui est fixe »): the tasks that already have a day to come keep it, only the tasks
  // without a day are placed (fix.rel: days whose tasks are placed again, a rest day or fewer hours on that day;
  // fix.lk: chapters whose passes are placed again, after a change in « Where I am »)
  function calBuild(keep, catchUp, fix) {
    const rel = (fix && fix.rel) || {}, relK = (fix && fix.lk) || {};
    const today = dayKey(Date.now()), C = Object.assign({ h: CAL_DEF.h, he: CAL_DEF.he, off: {}, made: Date.now(), s: today }, keep || {});
    C.off = Object.assign({}, C.off || {}); C.st = Object.assign({}, C.st || {}); C.hd = Object.assign({}, C.hd || {}); C.cram = Object.assign({}, C.cram || {}); C.v = CAL_V;
    const old = {}; for (const o of (keep && keep.it) || []) old[o.k] = o;
    const up = calMods().filter(mm => exDay(mm) > today), FD = {}; for (const mm of calMods()) for (const d of focusDays(mm)) FD[d] = mm;
    const used = {}, cap = d => calCap(C, d), add = (d, n) => { used[d] = (used[d] || 0) + n; }, room = d => Math.max(0, cap(d) - (used[d] || 0));
    // a task fits when the day keeps under its hours (15 min of slack); a task longer than a whole day takes a free full day
    const fits = (d, n) => cap(d) > 0 && ((used[d] || 0) + n <= cap(d) + 15 || (!(used[d] || 0) && cap(d) >= C.h * 60));
    const out = {}, free = [], late = [];
    for (const t of calTasks()) {
      const o = old[t.k] || { k: t.k }, keepX = o.x === 0 ? { x: 0 } : o.x === 1 ? { x: 1 } : {};
      const st = calState2(C, t.lk || t.k);
      if (o.rm) { out[t.k] = o; continue; }
      if (st === 2 || (t.kind === 'W' && calCram(C, t))) { out[t.k] = Object.assign({}, o, { d: '' }); continue; }   // not on the exam, or no 3rd pass (cram only)
      if ((t.kind === 'L' && (st === 1 || st === 3)) || (t.kind === 'V' && st === 3)) { out[t.k] = Object.assign({}, o, { d: '' }); continue; }   // passes done before the calendar
      if (exDay(t.mm) <= today) { out[t.k] = old[t.k] || { k: t.k, d: '' }; continue; }        // its exam is today or over
      if (calDone(o, t, C)) { out[t.k] = Object.assign({}, o, { d: o.d || '' }); continue; }
      if (o.d && o.d < today && !catchUp && keep) { out[t.k] = o; continue; }                    // late: stays on its day
      if ((o.p || (fix && !relK[t.lk || t.k])) && o.d >= today && o.d < exDay(t.mm) && !rel[o.d]) { out[t.k] = o; add(o.d, t.min); continue; } // moved by hand, or a fixed calendar
      out[t.k] = Object.assign({ k: t.k, d: '' }, keepX); (fix && catchUp && o.d && o.d < today ? late : free).push(t);
    }
    // own tasks still ahead take their time first
    const own = ((keep && keep.it) || []).filter(o => o.k.startsWith('T|'));
    for (const o of own) if (!o.rm && o.x !== 1 && o.d >= today) add(o.d, o.min || 0);
    // the recall of the mixed days: the past ones stay as they are, the ones to come are made again
    const rec = ((keep && keep.it) || []).filter(o => o.k.startsWith('D|') && o.d < today);
    const lastDay = up.length ? dPlus(exDay(up[up.length - 1]), -1) : today;
    for (let x = today; x <= lastDay; x = dPlus(x, 1)) if (!FD[x] && cap(x) >= 60) { const o = old['D|' + x] || {}; rec.push(Object.assign({ k: 'D|' + x, d: x }, o.x != null ? { x: o.x } : {}, o.rm ? { rm: 1 } : {})); if (!o.rm) add(x, REC_MIN); }
    // « Spread them » (23 Dec, SAM): the late tasks over the coming week, each on the lightest of the 7 days from today
    // (the longest first), so that no day gets all of them; before its exam and before the next pass of its chapter
    if (late.length) {
      const ok = (t, x) => cap(x) > 0 && x < exDay(t.mm) && (C.cram[t.mm.id] ? FD[x] === t.mm : !FD[x] || (FD[x] === t.mm && t.kind !== 'L'));
      const nxt = t => { const n = { L: 'V', V: 'W', W: 'X' }[t.kind]; return n ? out[n + t.k.slice(1)] : null; };
      late.sort((a, b) => b.min - a.min);
      for (const t of late) {
        const n = nxt(t), lim = n && n.d && n.d >= today ? dPlus(n.d, t.kind === 'W' ? 0 : -1) : '';
        const days = []; for (let x = today, i = 0; i < 7; x = dPlus(x, 1), i++) if (ok(t, x) && (!lim || x <= lim)) days.push(x);
        if (!days.length) for (let x = today; x < exDay(t.mm); x = dPlus(x, 1)) if (ok(t, x)) days.push(x);
        if (!days.length) { free.push(t); continue; }
        let d = days.reduce((a, x) => ((used[x] || 0) + t.min) / cap(x) < ((used[a] || 0) + t.min) / cap(a) ? x : a);
        if (!fits(d, t.min)) for (let x = dPlus(days[days.length - 1], 1); x < exDay(t.mm) && (!lim || x <= lim); x = dPlus(x, 1)) if (ok(t, x) && fits(x, t.min)) { d = x; break; }   // the week is full: a later day with room
        out[t.k].d = d; add(d, t.min);
      }
    }
    const alap = (seq, days) => {
      let i = seq.length - 1;
      for (let j = days.length - 1; j >= 0 && i >= 0; j--) while (i >= 0 && fits(days[j], seq[i].min)) { out[seq[i].k].d = days[j]; add(days[j], seq[i].min); i--; }
      return seq.slice(0, i + 1);
    };
    // 1. each module's own days, from the eve backwards: the mock exam, the 3rd passes, then as many 2nd passes as fit
    const left = [], own1 = {};
    for (const mm of up) {
      own1[mm.id] = focusDays(mm).filter(d => d >= today);
      if (C.cram[mm.id]) {
        // cram only: the cram and the mock exam on the eve, the 1st passes from the first of its days, then the 2nd passes
        // on a later day than their 1st pass; what does not fit stays in these days (step 3)
        const F = own1[mm.id], rest = alap(free.filter(t => t.mm === mm && (t.kind === 'X' || t.kind === 'M')), F);
        for (const t of free.filter(t => t.mm === mm && t.kind === 'L').concat(free.filter(t => t.mm === mm && t.kind === 'V'))) {
          const l = t.kind === 'V' ? out[t.lk] : null, x = F.find(d => fits(d, t.min) && (!l || !l.d || d > l.d));
          if (x) { out[t.k].d = x; add(x, t.min); } else rest.push(t);
        }
        own1[mm.id].rest = []; left.push(...rest); continue;
      }
      // the 4th passes (cram) and the mock exam from the eve backwards; then from the first of these days forwards, the 3rd
      // passes, after as many 2nd passes as leave room for all the 3rd passes (what does not fit goes to the mixed days)
      const F = own1[mm.id], rest = alap(free.filter(t => t.mm === mm && (t.kind === 'X' || t.kind === 'M')), F);
      const Wl = free.filter(t => t.mm === mm && t.kind === 'W'), Vl = free.filter(t => t.mm === mm && t.kind === 'V');
      let spare = F.reduce((a, d) => a + room(d), 0) - Wl.reduce((a, t) => a + t.min, 0);
      const vIn = [], vOut = [];
      for (const t of Vl) if (spare >= t.min + 15) { vIn.push(t); spare -= t.min; } else vOut.push(t);
      const wOut = [];
      for (const t of vIn.concat(Wl)) {
        // a 3rd pass on a later day than its 2nd pass, and not after its cram
        const v = out['V' + t.k.slice(1)], xx = out['X' + t.k.slice(1)];
        const x = F.find(d => fits(d, t.min) && (t.kind !== 'W' || ((!xx || !xx.d || d <= xx.d) && (!v || !v.d || d > v.d))));
        if (x) { out[t.k].d = x; add(x, t.min); } else (t.kind === 'V' ? vOut : wOut).push(t);
      }
      own1[mm.id].rest = vOut.concat(wOut, rest);
    }
    // 2. the mixed days: the 1st passes, then the 2nd passes that did not fit, each module at its own pace;
    //    a 2nd pass comes two days after its 1st pass at least
    const mixed = []; for (let x = today; x <= lastDay; x = dPlus(x, 1)) if (!FD[x]) mixed.push(x);
    const L = {}, credit = {}, work = mm => L[mm.id].reduce((a, t) => a + t.min, 0), end = {};
    for (const mm of up) {
      L[mm.id] = C.cram[mm.id] ? [] : free.filter(t => t.mm === mm && t.kind === 'L').concat(own1[mm.id].rest); credit[mm.id] = 0;
      const f = own1[mm.id][0] || exDay(mm); end[mm.id] = mixed.filter(x => x < f).pop() || '';
    }
    for (const x of mixed) {
      const act = up.filter(mm => L[mm.id].length && x <= end[mm.id]);
      const r0 = room(x); if (!act.length || !r0) continue;
      const need = {}; let sum = 0;
      for (const mm of act) {   // what it still has to do over the free time left before its own days
        let av = 0; for (const y of mixed) if (y >= x && y <= end[mm.id]) av += room(y);
        need[mm.id] = work(mm) / Math.max(av, 1); sum += need[mm.id];
      }
      // a floor first: what the modules up to each exam must do today so that the days left can still hold the rest
      // (the days to come counted at 90 %: chapters do not fill a day to the minute)
      const mand = {}; let req = 0, given = 0;
      for (const mm of act) {
        req += work(mm); let fut = 0; for (const y of mixed) if (y > x && y <= end[mm.id]) fut += .9 * room(y);
        mand[mm.id] = Math.max(0, Math.min(r0 - given, req - fut - given)); given += mand[mm.id];
      }
      // then the rest of the day in proportion (a day stays lighter when there is time to spare)
      for (const mm of act) credit[mm.id] += mand[mm.id] + (r0 - given) * need[mm.id] / Math.max(1, sum);
      const mods = new Set();
      for (;;) {
        // a module that must work today goes first, even as a fourth module of the day
        // a 2nd pass two days after its 1st pass at least, a 3rd pass two days after its 2nd pass
        const prev = t => t.kind === 'V' ? out[t.lk] : t.kind === 'W' ? out['V' + t.k.slice(1)] : null;
        const ready = t => { const p = prev(t); return !p || !p.d || x >= dPlus(p.d, 2); };
        const c = act.filter(mm => L[mm.id].length && credit[mm.id] > 0 && (mods.has(mm.id) || mods.size < 3 || mand[mm.id] > 0) && ready(L[mm.id][0]) && fits(x, L[mm.id][0].min))
          .sort((a, b) => (mand[b.id] > 0) - (mand[a.id] > 0) || credit[b.id] - credit[a.id])[0];
        if (!c) break;
        const t = L[c.id].shift(); out[t.k].d = x; add(x, t.min); credit[c.id] -= t.min; mand[c.id] -= t.min; mods.add(c.id);
      }
    }
    for (const mm of up) left.push(...L[mm.id]);
    // 3. what still has no day: the first free day before its exam, after the task of the module placed before it; else the lightest day (too much)
    let over = 0;
    const order = calTasks(), lastOf = t => { let d = today; for (const u of order) { if (u === t) break; if (u.mm === t.mm && u.kind === t.kind && out[u.k] && out[u.k].d > d && !left.includes(u)) d = out[u.k].d; } return d; };
    for (const t of order.filter(t => left.includes(t))) {
      // a 1st pass stays on a mixed day (never in the last days of its own module, after its reviews)
      const eve = dPlus(exDay(t.mm), -1), from = lastOf(t) > eve ? today : lastOf(t), ok = x => C.cram[t.mm.id] ? FD[x] === t.mm : !FD[x] || (FD[x] === t.mm && t.kind !== 'L');
      let d = null;
      for (let x = from; x <= eve; x = dPlus(x, 1)) if (ok(x) && fits(x, t.min)) { d = x; break; }
      if (!d) {
        let best = null, br = 1e9;
        for (let x = from; x <= eve; x = dPlus(x, 1)) { const c = cap(x); if (!c || !ok(x)) continue; const r = (used[x] || 0) / c; if (r < br) { br = r; best = x; } }
        d = best; if (d) over += t.min;
      }
      if (d) { out[t.k].d = d; add(d, t.min); left.splice(left.indexOf(t), 1); }
    }
    C.it = calTasks().map(t => out[t.k]).concat(rec, own);
    C.over = over; C.t = Date.now(); C.b = Date.now();
    if (!C.s || C.s > today) C.s = today;
    return C;
  }
  function calSave(C) { C.t = Date.now(); S.cal = C; save(); }
  // a calendar of the first version (19 Dec, also from another device): placed again with one task a chapter
  function calUp() {
    if (S.cal && Array.isArray(S.cal.it) && (S.cal.v || 1) < CAL_V) { calSave(calMigrate(S.cal)); return true; }
    // 25 Dec, SAM: Biochemistry C6, C9, C12 and C14 are not on the final. Marked once on every calendar, « Where I am » can undo it.
    // Only their tasks go, the others keep their day
    if (S.cal && Array.isArray(S.cal.it) && !S.cal.nf) {
      const lk = {}; S.cal.st = Object.assign({}, S.cal.st || {}); S.cal.nf = 1;
      for (const mm of calMods()) for (const c of offChs(mm.id)) { const k = `L|${mm.id}|${chBase(c)}`; if (S.cal.st[k] !== 2) { S.cal.st[k] = 2; lk[k] = 1; } }
      calSave(Object.keys(lk).length ? calBuild(S.cal, false, { lk }) : S.cal);
    }
    // 31 Dec, SAM: the external carotid (F3a) is not on the final of Anatomy 3 (it was put back on 28 Dec, as probable). F3 goes away once
    // on every calendar, the others keep their day; put back by hand after that, it stays
    if (S.cal && Array.isArray(S.cal.it) && !S.cal.f3o) {
      S.cal.f3o = 1; const k = 'L|anat3|F3', on = (S.cal.st || {})[k] !== 2;
      if (on) S.cal.st = Object.assign({}, S.cal.st, { [k]: 2 });
      calSave(on ? calBuild(S.cal, false, { lk: { [k]: 1 } }) : S.cal);
    }
    // 23 Dec, SAM (twice): History only in its last days, without a tap. Once, on the calendar filled in with what SAM told
    // Claude (its marks of 20 Dec); the button in « Where I am » still turns it off
    const st = S.cal && S.cal.st;
    if (st && !S.cal.cramA && st['L|bioc|C12'] === 2 && st['L|vf|FA1'] === 1 && st['L|anat3|F1'] === 2) {
      S.cal.cramA = 1; S.cal.cram = Object.assign({}, S.cal.cram || {}, { hist: 1 }); calSave(calBuild(S.cal, false)); return true;
    }
    return false;
  }
  // the calendar as it reads now: every item with its task, its state and its minutes
  function calRead() {
    calUp();
    const C = S.cal, T = {}; for (const t of calTasks()) T[t.k] = t;
    const today = dayKey(Date.now()), rows = [];
    for (const it of C.it || []) {
      if (it.rm) continue;
      let t = T[it.k];
      if (!t && it.k.startsWith('T|')) t = { k: it.k, kind: 'T', min: it.min || 0 };
      if (!t && it.k.startsWith('D|')) t = { k: it.k, kind: 'D', min: REC_MIN };
      if (!t || (t.mm && (calState2(C, t.lk || t.k) === 2 || (t.kind === 'W' && calCram(C, t))))) continue;
      // passes done before the calendar: not tasks of the plan
      if (it.x !== 0 && ((t.kind === 'L' && [1, 3].includes(calState2(C, t.k))) || (t.kind === 'V' && calState2(C, t.lk) === 3))) continue;
      const done = calDone(it, t, C), late = !done && it.d && it.d < today && t.kind !== 'D' && !(t.mm && Date.now() >= Date.parse(t.mm.date));   // a missed recall is not carried over, nor a task whose exam is over
      if (!done && !it.d && t.mm && exDay(t.mm) <= today) continue;   // never placed, and its exam is over
      rows.push({ it, t, done, late, min: t.min });
    }
    return { C, rows, today };
  }
  function calLabel(t, it) {
    if (t.kind === 'T') return { code: '•', title: it.txt || 'My task', what: 'My task' };
    if (t.kind === 'D') return { code: '↺', title: 'Recall: flashcards and the questions of yesterday and last week', what: 'Recall' };
    if (t.kind === 'L') return { code: t.code, title: t.title, what: '1st pass' + (t.cs.length > 1 ? ' · ' + t.cs.map(c => c.id).join(' + ') : '') };
    if (t.kind === 'V') return { code: t.code, title: t.title, what: '2nd pass' };
    if (t.kind === 'W') return { code: t.code, title: t.title, what: '3rd pass' };
    if (t.kind === 'X') return { code: t.code, title: t.title, what: '4th pass · cram' };
    if (t.kind === 'R') return { code: 'Rev', title: 'Revise ' + t.s.title, what: 'Revision' };
    return { code: 'Exam', title: 'Mock exam · ' + t.mm.short, what: 'Mock exam' };
  }
  function calLinks(t, it) {
    if (t.kind === 'D') {
      const l = [['#/cards', 'Flashcards due']];
      for (const u of recallOf(S.cal, it.d).slice(0, 5)) { const c = u.cs.find(c => u.qs.some(q => q.ch === c.id)); if (c) l.push([subLink(u.mm.id, u.s.id) + '/exam/' + encodeURIComponent(c.id), u.mm.short + ' ' + u.code]); }
      return l;
    }
    if (t.kind === 'L' || t.kind === 'V' || t.kind === 'W' || t.kind === 'X') {
      const b = subLink(t.mm.id, t.s.id), l = [];
      if (t.sums.length) l.push([b + '/summary/' + encodeURIComponent(t.sums[0]), 'Summary']);
      // the questions, chapter by chapter of the site when the lecture is in several (N2a, N2b…)
      const qc = t.cs.filter(c => t.qs.some(q => q.ch === c.id));
      l.push([PASS.link(t.mm.id, t.s.id, t.cs.map(c => c.id)), 'New questions']);
      for (const c of qc) { const n = t.qs.filter(q => q.ch === c.id).length; l.push([b + '/exam/' + encodeURIComponent(c.id), qc.length > 1 ? c.id + ' · ' + n + ' question' + (n > 1 ? 's' : '') : n + ' question' + (n > 1 ? 's' : '')]); }
      return l;
    }
    if (t.kind === 'R') { const b = subLink(t.mm.id, t.s.id); return (t.nq ? [[b + '/exam', 'Prof questions']] : [[b + '/summary', 'Summaries']]).concat([['#/cards', 'Flashcards']]); }
    if (t.kind === 'M') return t.m.q.some(q => q.cat !== 'other') ? [['#/m/' + t.mm.id, 'Exam mode']] : [[subLink(t.mm.id, t.m.subs[0].id) + '/practice', 'AI questions']];
    return [];
  }
  function calState(t, it) {
    if (t.kind === 'D') { const l = recallOf(S.cal, it.d); return (l.length ? 'quick questions on ' + l.map(u => u.code).join(', ') + ', then the flashcards due' : 'the flashcards due') + ' (15 answers that day tick it)'; }
    if (t.kind === 'V') return 'the summary in recall mode (cover and say it), its flashcards, then new questions, the missed ones with them (one pass of questions ticks it)';
    if (t.kind === 'W') return 'say the chapter from memory in 5 minutes, then new questions again (one pass of questions ticks it)';
    if (t.kind === 'X') return 'the questions you have not seen yet and the missed ones, fast, then a quick read of the summary for the last small details (one pass of questions ticks it)';
    if (t.kind === 'L') {
      const ans = t.qs.filter(q => S.q[q.id] && S.q[q.id].a).length;
      const read = t.sums.filter(k => { const r = (S.sum || {})[t.mm.id + '-' + t.s.id + '-' + k] || {}; return r.u || r.r; }).length;
      return [t.sums.length ? `summary ${read === t.sums.length ? 'read ✓' : read ? read + '/' + t.sums.length + ' parts read' : 'not read'}` : '', t.qs.length ? `${ans}/${t.qs.length} questions done` : ''].filter(Boolean).join(' · ');
    }
    if (t.kind === 'R') return t.nq ? 'redo the prof questions and the flashcards (half of them ticks it)' : 'the summaries in recall mode and the flashcards';
    if (t.kind === 'M') return 'one exam in exam mode, then redo the mistakes';
    return '';
  }
  let _calSel = null, _calSet = false;
  function calView() {
    setNav('cal'); crumbs([['Revision calendar', '#/cal']]);
    if (!calMods().some(mm => exDay(mm) > dayKey(Date.now())) && !S.cal) { $('#app').innerHTML = `<header class="phead"><h1>Revision calendar</h1><p>Every exam is over.</p></header>`; return; }
    if (!S.cal || !Array.isArray(S.cal.it)) calSave(calBuild(null));
    else if (!calUp()) {
      // chapters added to the site since the last build, or tasks left without a day (a reset of the progress), get a day
      const by = {}, td = dayKey(Date.now()); S.cal.it.forEach(o => { by[o.k] = o; });
      if (calTasks().some(t => exDay(t.mm) > td && (!by[t.k] || (!by[t.k].rm && !by[t.k].d && !calNoDay(t, S.cal) && !calDone(by[t.k], t, S.cal))))) calSave(calBuild(S.cal, false, true));
    }
    const { C, rows, today } = calRead();
    const mods = calMods(), lastEx = exDay(mods[mods.length - 1]);
    const tot = rows.reduce((a, r) => a + r.min, 0), dn = rows.filter(r => r.done).reduce((a, r) => a + r.min, 0);
    const late = rows.filter(r => r.late), lateMin = late.reduce((a, r) => a + r.min, 0);
    const due = rows.filter(r => r.it.d && r.it.d < today).reduce((a, r) => a + r.min, 0);
    const ahead = rows.filter(r => r.done && r.it.d && r.it.d > today).length;
    const byDay = {}; for (const r of rows) if (r.it.d) (byDay[r.it.d] = byDay[r.it.d] || []).push(r);
    if (!_calSel || _calSel < C.s || _calSel > lastEx) _calSel = today >= C.s && today <= lastEx ? today : C.s;
    // where you stand: done against what the past days asked
    const st = !due ? (dn ? 'On track' : 'The first day starts today') : late.length ? `${late.length} task${late.length > 1 ? 's' : ''} late · ${hm2(lateMin)}` : 'On track';
    let h = `<header class="phead"><h1>Revision calendar</h1><p>${dShort(C.s)} to ${dShort(lastEx)}. Mixed days: the chapters to learn, several modules side by side, and 30 min of recall. The last days before each exam: that module only (review of every chapter, revisions, a mock exam on the eve). A task ticks itself when you read its summary or answer its questions.</p></header>
      <section class="cal-top">
        <div class="cal-sum"><div class="cal-big"><b>${pct(dn, tot)}<small>%</small></b><span>done</span></div>
          <div class="cal-st ${late.length ? 'lo' : 'hi'}"><b>${st}</b><span>${hm2(dn)} of ${hm2(tot)} planned${ahead ? ` · ${ahead} done early` : ''}</span></div></div>
        <div class="cal-bar" role="img" aria-label="${pct(dn, tot)}% done, ${pct(due, tot)}% planned until yesterday"><i class="dn" style="width:${(100 * dn / Math.max(1, tot)).toFixed(1)}%"></i><i class="due" style="left:${(100 * due / Math.max(1, tot)).toFixed(1)}%"></i></div>
        ${late.length ? `<div class="cal-late"><span><b>${late.length} late task${late.length > 1 ? 's' : ''}</b> stay on their day in red until you move them.</span><button class="btn go" id="calcatch">Spread them over the coming week</button></div>` : ''}
        ${C.over ? `<p class="cal-warn">Too much for ${C.h} hours a day: ${hm2(C.over)} did not fit and went on the lightest days. Add an hour a day, or mark the chapters you already know in “Where I am”.</p>` : ''}
        <ul class="cal-mods">${mods.map(mm => {
          const mr = rows.filter(r => r.t.mm === mm), md = mr.filter(r => r.done).length, ml = mr.filter(r => r.late).length, dl = daysLeft(mm.date);
          return `<li style="--cc:${tc(mm.color)}"><span class="n"><b>${esc(mm.short)}</b><small>${fmtDay(mm.date)} ${fmtDM(mm.date)} · ${dLeft(dl)}</small></span>
            <span class="b"><i style="width:${(100 * md / Math.max(1, mr.length)).toFixed(1)}%"></i></span><span class="c">${md}/${mr.length}${ml ? `<em>${ml} late</em>` : ''}</span></li>`;
        }).join('')}</ul>
      </section>`;
    h += calWhere(C);
    // the weeks, Monday to Sunday
    const wd = d => (new Date(Date.parse(d + 'T12:00:00+01:00')).getUTCDay() + 6) % 7;
    let d0 = dPlus(C.s, -wd(C.s));
    const exams = {}; for (const mm of mods) exams[exDay(mm)] = mm;
    h += `<section class="cal-weeks"><div class="cal-dh" aria-hidden="true">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => `<span>${x}</span>`).join('')}</div>`;
    let wk = 1;
    for (; d0 <= lastEx; d0 = dPlus(d0, 7), wk++) {
      const days = []; for (let k = 0; k < 7; k++) days.push(dPlus(d0, k));
      const wr = days.flatMap(d => byDay[d] || []), wt = wr.reduce((a, r) => a + r.min, 0), wdn = wr.filter(r => r.done).reduce((a, r) => a + r.min, 0);
      const now = days.includes(today);
      h += `<div class="cal-w${now ? ' now' : ''}"><p class="cal-wh"><b>Week ${wk}</b><span>${fmtDM(Date.parse(days[0] + 'T12:00:00+01:00'))} – ${fmtDM(Date.parse(days[6] + 'T12:00:00+01:00'))}</span><span>${wt ? hm2(wt) + ' planned' : ''}</span><span class="cal-wb"><i style="width:${(100 * wdn / Math.max(1, wt)).toFixed(1)}%"></i></span><span>${wt ? pct(wdn, wt) + '%' : ''}</span></p><div class="cal-g">`;
      for (const d of days) {
        const r = byDay[d] || [], ex = exams[d], out = d < C.s || d > lastEx, fm = !out && focusOf(d), mins = r.reduce((a, x) => a + x.min, 0), nd = r.filter(x => x.done).length;
        const gid = x => x.t.mm ? x.t.mm.id : x.t.kind === 'D' ? 'rec' : 'own';
        const seg = {}; r.forEach(x => { const id = gid(x); seg[id] = (seg[id] || 0) + x.min; });
        const lines = Object.entries(seg).map(([id, v]) => [id === 'own' || id === 'rec' ? null : modMeta(id), v, r.filter(x => gid(x) === id).length, id]);
        const cls = ['cal-d', out ? 'out' : '', d === today ? 'today' : '', d < today ? 'past' : '', d === _calSel ? 'sel' : '', ex ? 'ex' : '', C.off[d] ? 'off' : '', r.some(x => x.late) ? 'late' : '', r.length && nd === r.length ? 'alldone' : ''].filter(Boolean).join(' ');
        const lab = `${dLong(d)}${ex ? ', exam ' + ex.title : ''}${r.length ? `, ${r.length} task${r.length > 1 ? 's' : ''}, ${hm2(mins)}, ${nd} done` : ''}${C.off[d] ? ', rest day' : ''}`;
        h += out ? `<div class="${cls}"><span class="dn">${dNum(d)}</span></div>` : `<button type="button" class="${cls}" data-cd="${d}" aria-label="${esc(lab)}" aria-pressed="${d === _calSel}"${ex ? ` style="--ec:${tc(ex.color)}"` : ''}>
          <span class="dn">${dNum(d)}${dNum(d) === 1 || d === C.s ? ' <small>' + fmtDM(Date.parse(d + 'T12:00:00+01:00')).split(' ')[1] + '</small>' : ''}</span>
          ${ex ? `<span class="exb"><span class="exf">Exam · ${esc(ex.short)}</span><span class="exs">Exam ${MAB[ex.id] || ''}</span></span>` : ''}${C.off[d] ? '<span class="rest">Rest</span>' : ''}
          ${fm ? `<span class="fx" style="--cc:${tc(fm.color)}">100 % ${esc(MAB[fm.id] || fm.short)}</span>` : ''}
          <span class="ls">${lines.map(([mm, v, n, id]) => `<span style="--cc:${mm ? tc(mm.color) : 'var(--muted)'}"><i></i>${mm ? esc(mm.short) : id === 'rec' ? 'Recall' : 'Mine'} <em>${n}</em></span>`).join('')}</span>
          ${mins ? `<span class="sg">${lines.map(([mm, v]) => `<i style="flex:${v};--cc:${mm ? tc(mm.color) : 'var(--muted)'}"></i>`).join('')}</span><span class="tm">${hm2(mins)}${nd ? ` · ${nd}/${r.length} ✓` : ''}</span>` : ''}</button>`;
      }
      h += `</div></div>`;
    }
    h += `</section><section class="cal-day" id="calday"></section>`;
    // settings
    const hrs = [2, 3, 4, 5, 6, 7, 8, 9, 10], hes = [0, 1, 2, 3, 4, 5, 6];
    const removed = (C.it || []).filter(o => o.rm), T = {}; calTasks().forEach(t => T[t.k] = t);
    h += `<details class="cal-set" id="calset"${_calSet ? ' open' : ''}><summary><b>Change the calendar</b><span>Hours a day, rest days, removed tasks, start again</span></summary>
      <div class="cal-setb">
        <label>Hours of revision a day <select class="pick" id="calh">${hrs.map(x => `<option value="${x}"${x === C.h ? ' selected' : ''}>${x} h</option>`).join('')}</select></label>
        <label>Hours after an exam (the afternoon of an exam day) <select class="pick" id="calhe">${hes.map(x => `<option value="${x}"${x === C.he ? ' selected' : ''}>${x ? x + ' h' : 'none'}</option>`).join('')}</select></label>
        <p class="small">A change places the tasks that are not done again, from today. Tasks you moved by hand, done tasks and your own tasks stay where they are. A rest day: open the day and tap “Make it a rest day”. On a computer you can also drag a task onto another day.</p>
        ${removed.length ? `<div class="cal-rm"><p><b>Removed tasks</b></p><ul>${removed.map(o => { const t = T[o.k]; const L = t ? calLabel(t, o) : { code: '', title: o.txt || o.k }; return `<li><span>${esc((t && t.mm ? t.mm.short + ' · ' : '') + L.code + ' ' + L.title)}</span><button class="lk" data-crs="${esc(o.k)}">Put it back</button></li>`; }).join('')}</ul></div>` : ''}
        <div class="row"><button class="btn" id="calrb">Start the calendar again from today</button><span class="small" id="calrbn">Every task not done and not moved by hand gets a new day; your ticks and your own tasks stay.</span></div>
      </div></details>`;
    $('#app').innerHTML = h;
    calDay(byDay, rows);
    calWhereBind();
    $('#calset').addEventListener('toggle', e => { _calSet = e.target.open; });
    const reb = (keepLate) => { _calSet = true; calSave(calBuild(S.cal, !keepLate)); calView(); };
    document.querySelectorAll('[data-cd]').forEach(b => {
      b.onclick = () => { _calSel = b.dataset.cd; document.querySelectorAll('.cal-d.sel').forEach(x => { x.classList.remove('sel'); x.setAttribute('aria-pressed', 'false'); }); b.classList.add('sel'); b.setAttribute('aria-pressed', 'true'); calDay(byDay, rows); const p = $('#calday'); if (p) { const r = p.getBoundingClientRect(); if (r.top > innerHeight - 120) p.scrollIntoView({ behavior: 'smooth', block: 'start' }); } };
      b.ondragover = e => { e.preventDefault(); b.classList.add('drop'); };
      b.ondragleave = () => b.classList.remove('drop');
      b.ondrop = e => { e.preventDefault(); b.classList.remove('drop'); calMove(e.dataTransfer.getData('text/plain'), b.dataset.cd); };
    });
    const cc = $('#calcatch'); if (cc) cc.onclick = () => { calSave(calBuild(S.cal, true, true)); toast('The late tasks are spread over the coming week.'); calView(); };
    $('#calh').onchange = e => { S.cal.h = +e.target.value; reb(true); toast('Calendar placed again for ' + S.cal.h + ' hours a day.'); };
    $('#calhe').onchange = e => { S.cal.he = +e.target.value; reb(true); };
    const rb = $('#calrb'); rb.onclick = () => {
      if (!rb.dataset.c) { rb.dataset.c = 1; rb.textContent = 'Sure? Tap again'; setTimeout(() => { rb.dataset.c = ''; rb.textContent = 'Start the calendar again from today'; }, 4000); return; }
      const C2 = Object.assign({}, S.cal, { it: (S.cal.it || []).map(o => o.k.startsWith('T|') || o.rm || o.x === 1 ? o : { k: o.k, d: o.d, x: o.x }) });
      calSave(calBuild(C2, true)); toast('A new calendar from today.'); calView();
    };
    document.querySelectorAll('[data-crs]').forEach(b => b.onclick = () => { const o = S.cal.it.find(x => x.k === b.dataset.crs); if (o) { delete o.rm; o.d = ''; delete o.p; } _calSet = true; calSave(calBuild(S.cal, false, true)); calView(); });
  }
  // where I am: the chapters already learned (only a review is planned) and those not on the exam (nothing planned)
  let _calW = null, _cwMode = 1;   // what a tap marks: 1 first pass done, 3 first and second passes done, 2 not on the exam
  const CW = ['to learn', '✓ 1st pass', 'not on exam', '✓✓ 2nd pass', '✓✓✓ 3rd pass', '4th pass done'];
  // what a chapter shows in « Where I am » (24 Dec, SAM: the 2nd passes done in the calendar did not show): its mark there,
  // or the last pass done in the calendar (ticked, or its questions answered), whichever is further
  const CW_L = { L: 1, V: 3, W: 4, X: 5 }, CW_N = { 0: 0, 1: 1, 3: 2, 4: 3, 5: 4 };
  function calWhereLv(C) {
    const by = {}, lv = {}; for (const o of C.it || []) by[o.k] = o;
    for (const t of calTasks()) {
      const v = CW_L[t.kind], o = by[t.k]; if (!v || !o || o.rm) continue;
      const k = t.lk || t.k; if (CW_N[v] > CW_N[lv[k] || 0] && calDone(o, t, C)) lv[k] = v;
    }
    const st = C.st || {}; for (const k in st) if (st[k] === 2 || CW_N[st[k]] >= CW_N[lv[k] || 0]) lv[k] = st[k];
    return lv;
  }
  function calWhere(C) {
    const st = C.st || {}, lv = calWhereLv(C), today = dayKey(Date.now()), mods = calMods().filter(mm => exDay(mm) > today), T = calTasks().filter(t => t.kind === 'L');
    const n1 = Object.values(st).filter(v => v === 1 || v === 3).length, empty = !Object.values(st).some(v => v !== 2);
    let h = `<details class="cal-where" id="calwhere"${(_calW == null ? empty : _calW) ? ' open' : ''}><summary><b>Where I am</b><span>${n1 ? n1 + ' chapters already started: they only get the passes left' : 'Tick the chapters you have already learned'}</span></summary><div class="cw-b">
      <div class="cw-mode" role="group" aria-label="What a tap marks"><span>A tap marks a chapter</span>
        <button type="button" class="cw-mb${_cwMode === 1 ? ' on' : ''}" data-cwm="1" aria-pressed="${_cwMode === 1}">✓ 1st pass done</button>
        <button type="button" class="cw-mb${_cwMode === 3 ? ' on' : ''}" data-cwm="3" aria-pressed="${_cwMode === 3}">✓✓ 2nd pass done</button>
        <button type="button" class="cw-mb${_cwMode === 2 ? ' on' : ''}" data-cwm="2" aria-pressed="${_cwMode === 2}">not on the exam</button></div>
      <p class="small">Every chapter gets three passes, each shorter: the 1st (summary and every prof question), the 2nd two days later at least, the 3rd on the last days before its exam. Mark what you have already done; tap again to put it back to learn. The calendar is placed again at once.</p>`;
    if (empty) h += `<p><button class="btn go" id="calsam">Fill it in with what I told Claude on 20 December</button></p>`;
    for (const mm of mods) {
      const cr = !!(C.cram && C.cram[mm.id]), fd = focusDays(mm);
      h += `<div class="cw-m" style="--cc:${tc(mm.color)}"><p class="cw-t"><b>${esc(mm.short)}</b><small>${fmtDay(mm.date)} ${fmtDM(mm.date)}</small>
        <button type="button" class="cw-mb cw-cram${cr ? ' on' : ''}" data-cram="${mm.id}" aria-pressed="${cr}" title="Every chapter of ${esc(mm.short)} only in its last days, ${dShort(fd[0])} to ${dShort(fd[fd.length - 1])}: its time on the other days goes to the other modules">${cr ? '✓ Only in its last days' : 'Only in its last days'}</button></p>`;
      for (const s of DATA[mm.id].subs) {
        const l = T.filter(t => t.mm === mm && t.s === s); if (!l.length) continue;
        h += `<div class="cw-s"><p class="cw-sn"><span>${esc(s.title)}</span><button type="button" class="lk" data-cwall="${mm.id}|${s.id}">${l.every(t => lv[t.k]) ? 'all back to learn' : 'all learned'}</button></p><div class="cw-c">${l.map(t => { const v = lv[t.k] || 0; return `<button type="button" class="cw-x s${v}" data-cw="${esc(t.k)}" title="${esc(t.code + ' · ' + t.title)}" aria-label="${esc(t.code + ' ' + t.title + ': ' + CW[v])}"><b>${esc(t.code)}</b><small>${CW[v]}</small></button>`; }).join('')}</div></div>`;
      }
      h += `</div>`;
    }
    return h + `</div></details>`;
  }
  function calWhereBind() {
    const w = $('#calwhere'); if (!w) return;
    w.addEventListener('toggle', () => { _calW = w.open; });
    // a chapter changed: only its passes are placed again; the fill-in of 20 Dec places the whole calendar again
    const go = (msg, lk) => { const y = window.scrollY; _calW = true; calSave(lk ? calBuild(S.cal, false, { lk }) : calBuild(S.cal, true)); if (msg) toast(msg); calView(); window.scrollTo(0, y); };
    w.querySelectorAll('[data-cwm]').forEach(b => b.onclick = () => { _cwMode = +b.dataset.cwm; w.querySelectorAll('[data-cwm]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); });
    // cram only: the whole calendar is placed again, so that the time freed goes to the other modules
    w.querySelectorAll('[data-cram]').forEach(b => b.onclick = () => {
      const id = b.dataset.cram, cr = S.cal.cram = Object.assign({}, S.cal.cram || {}), mm = calMods().find(x => x.id === id);
      if (cr[id]) delete cr[id]; else cr[id] = 1;
      const y = window.scrollY; _calW = true; calSave(calBuild(S.cal, false));
      toast(cr[id] ? `${mm.short}: everything in its last days. The other modules got its time.` : `${mm.short}: back on the mixed days too.`); calView(); window.scrollTo(0, y);
    });
    const sam = $('#calsam'); if (sam) sam.onclick = () => { S.cal.st = Object.assign({}, CAL_SAM.st); S.cal.hd = Object.assign({}, CAL_SAM.hd, S.cal.hd || {}); go('Filled in. Check it and tap a chapter to change it.'); };
    w.querySelectorAll('[data-cw]').forEach(b => b.onclick = () => {
      const st = S.cal.st = S.cal.st || {}, k = b.dataset.cw, shown = calWhereLv(S.cal)[k] || 0;
      // a 3rd or 4th pass done counts as « 2nd pass done » for the buttons
      const back = _cwMode === 2 ? shown === 2 : (shown === 2 ? 0 : Math.min(shown, 3)) === _cwMode;
      if (back) delete st[k]; else st[k] = _cwMode;
      // the ticks of the passes after the one marked go (all of them when it goes back to learn)
      const keep = back || _cwMode === 2 ? 0 : CW_N[_cwMode];
      for (const o of S.cal.it || []) { const m = /^([LVWX])(\|.*)$/.exec(o.k); if (m && 'L' + m[2] === k && o.x === 1 && CW_N[CW_L[m[1]]] > keep) delete o.x; }
      go('', { [k]: 1 });
    });
    w.querySelectorAll('[data-cwall]').forEach(b => b.onclick = () => {
      const [mid, sid] = b.dataset.cwall.split('|'), st = S.cal.st = S.cal.st || {}, l = calTasks().filter(t => t.kind === 'L' && t.mm.id === mid && t.s.id === sid);
      const lv = calWhereLv(S.cal), back = l.every(t => lv[t.k]); l.forEach(t => { if (back) delete st[t.k]; else if (st[t.k] !== 2 && !lv[t.k]) st[t.k] = 1; }); go('', Object.fromEntries(l.map(t => [t.k, 1])));
    });
  }
  function calMove(k, d) {
    const o = S.cal && (S.cal.it || []).find(x => x.k === k); if (!o || !d) return;
    const t = calTasks().find(x => x.k === k);
    if (t && d >= exDay(t.mm)) { toast('This task has to stay before its exam, ' + dShort(exDay(t.mm)) + '.', true); return; }
    o.d = d; o.p = 1; calSave(S.cal); _calSel = d; calView();
  }
  function calDay(byDay, rows) {
    const el = $('#calday'); if (!el) return;
    const d = _calSel, C = S.cal, today = dayKey(Date.now()), r = byDay[d] || [];
    const mods = calMods(), ex = mods.find(mm => exDay(mm) === d), lastEx = exDay(mods[mods.length - 1]);
    const mins = r.reduce((a, x) => a + x.min, 0), cap = calCap(C, d);
    const days = []; for (let x = today > C.s ? today : C.s; x < lastEx; x = dPlus(x, 1)) days.push(x);
    let h = `<div class="cd-h"><div><p class="dp-k">${d === today ? 'Today' : d < today ? 'Past day' : 'Day'}</p><h2>${dLong(d)}</h2>
      <p class="dp-s">${ex ? `<b>Exam · ${esc(ex.title)}</b>, 11:00 to 12:00. ` : ''}${C.off[d] ? 'Rest day. ' : ''}${r.length ? `${r.length} task${r.length > 1 ? 's' : ''} · ${hm2(mins)}${cap ? ` of ${hm2(cap)}` : ''} · ${r.filter(x => x.done).length} done` : C.off[d] ? '' : 'Nothing planned.'}</p></div>
      ${d >= today && d < lastEx ? `<div class="cd-hb"><label class="cd-hrs">Hours this day <select class="pick" id="calhd">${['', 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(x => `<option value="${x}"${(C.hd && C.hd[d] != null ? String(C.hd[d]) : '') === String(x) ? ' selected' : ''}>${x === '' ? 'usual (' + hm2(Math.round((mods.some(mm => exDay(mm) === d) ? C.he : C.h) * 60)) + ')' : x + ' h'}</option>`).join('')}</select></label>
        <button class="btn" id="caloff">${C.off[d] ? 'Make it a work day' : 'Make it a rest day'}</button></div>` : ''}</div>`;
    if (r.length) h += `<ol class="cd-l">${r.map(x => {
      const L = calLabel(x.t, x.it), mm = x.t.mm, links = calLinks(x.t, x.it), st = calState(x.t, x.it);
      const allowed = days.filter(y => !mm || y < exDay(mm));
      return `<li class="${x.done ? 'ok' : ''}${x.late ? ' late' : ''}" style="--cc:${mm ? tc(mm.color) : 'var(--muted)'}" draggable="true" data-ck="${esc(x.it.k)}">
        <button type="button" class="cd-x" role="checkbox" aria-checked="${x.done}" data-ct="${esc(x.it.k)}" aria-label="${x.done ? 'Done' : 'Not done'}: ${esc(L.title)}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10.5l3.2 3.2L15 7"/></svg></button>
        <span class="code">${esc(L.code)}</span>
        <span class="tt"><b>${esc(L.title)}</b>${x.t.kind === 'L' ? finB(mm.id, x.t.c.id) : ''}<span>${esc([mm ? mm.short : '', L.what, '~' + hm2(x.min)].filter(Boolean).join(' · '))}${x.late ? ' · <em class="lt">late</em>' : ''}${x.it.p ? ' · moved by you' : ''}${x.it.x != null && !x.t.k.startsWith('T|') ? ' · ticked by you' : ''}</span>${st ? `<span class="st">${esc(st)}</span>` : ''}
          ${links.length ? `<span class="cd-go">${links.map(([u, l]) => `<a href="${u}">${esc(l)}</a>`).join('')}</span>` : ''}</span>
        <span class="cd-a"><label class="mv"><span class="vh">Move to</span><select class="pick" data-cm="${esc(x.it.k)}" aria-label="Move ${esc(L.title)} to another day"><option value="">Move to…</option>${allowed.filter(y => y !== d).map(y => `<option value="${y}">${dShort(y)}${y === today ? ' (today)' : ''}</option>`).join('')}</select></label>
          ${x.t.kind !== 'D' ? `<button type="button" class="cd-rnd" data-cr="${esc(x.it.k)}" aria-label="Move ${esc(L.title)} to a random day" title="A random day">🎲</button>` : ''}
          <button type="button" class="cd-del" data-cx="${esc(x.it.k)}" aria-label="Remove ${esc(L.title)} from the calendar" title="Remove from the calendar">×</button></span></li>`;
    }).join('')}</ol>`;
    if (d < lastEx && (!r.length || d >= today)) h += `<form class="cd-add" id="caladd"><label class="vh" for="caltx">A task of your own</label><input class="txt" id="caltx" maxlength="120" placeholder="Add a task of your own (TD, a book chapter…)" autocomplete="off">
      <select class="pick" id="calmn" aria-label="How long">${[15, 30, 45, 60, 90, 120, 180].map(x => `<option value="${x}"${x === 60 ? ' selected' : ''}>${hm2(x)}</option>`).join('')}</select><button class="btn" type="submit">Add</button></form>`;
    el.innerHTML = h;
    el.style.setProperty('--ec', ex ? tc(ex.color) : 'var(--line)');
    const hd = $('#calhd'); if (hd) hd.onchange = () => { C.hd = C.hd || {}; if (hd.value === '') delete C.hd[d]; else C.hd[d] = +hd.value; const too = mins > calCap(C, d) + 15; calSave(calBuild(C, false, { rel: too ? { [d]: 1 } : {} })); toast((hd.value === '' ? 'The usual hours' : hd.value + ' h') + ' on this day.' + (too ? ' Its tasks were placed again.' : '')); calView(); };
    const off = $('#caloff'); if (off) off.onclick = () => { if (C.off[d]) delete C.off[d]; else C.off[d] = 1; calSave(calBuild(C, false, { rel: { [d]: 1 } })); toast(C.off[d] ? 'Rest day: its tasks moved to other days.' : 'Work day again.'); calView(); };
    el.querySelectorAll('[data-ct]').forEach(b => b.onclick = () => { const x = rows.find(y => y.it.k === b.dataset.ct); if (!x) return; x.it.x = x.done ? 0 : 1; if (!x.done && !x.it.d) x.it.d = d; calSave(S.cal); calView(); });
    el.querySelectorAll('[data-cm]').forEach(s => s.onchange = () => calMove(s.dataset.cm, s.value));
    // 24 Dec, SAM: a chapter to a random day: before its exam, after its pass before and before its pass after, on a day
    // that still has room for it (else any day before its exam); the panel stays on this day
    el.querySelectorAll('[data-cr]').forEach(b => b.onclick = () => {
      const x = rows.find(y => y.it.k === b.dataset.cr); if (!x) return;
      const t = x.t, ex = t.mm ? exDay(t.mm) : lastEx, by = {}; for (const o of C.it || []) by[o.k] = o;
      const pv = { V: 'L', W: 'V', X: 'W' }[t.kind], nx = { L: 'V', V: 'W', W: 'X' }[t.kind];
      const lo = pv && by[pv + t.k.slice(1)] && by[pv + t.k.slice(1)].d, hi = nx && by[nx + t.k.slice(1)] && by[nx + t.k.slice(1)].d;
      const load = y => (byDay[y] || []).filter(z => !z.done).reduce((a, z) => a + z.min, 0);
      const ok = days.filter(y => y !== d && y < ex && !C.off[y] && calCap(C, y) > 0);
      const fit = ok.filter(y => (!lo || y > lo) && (!hi || y < hi) && load(y) + x.min <= calCap(C, y) + 15);
      const pool = fit.length ? fit : ok; if (!pool.length) { toast('No other day before its exam.', true); return; }
      const y = pool[Math.floor(Math.random() * pool.length)];
      x.it.d = y; x.it.p = 1; calSave(S.cal); toast('Moved to ' + dLong(y) + '.'); calView();
    });
    el.querySelectorAll('[data-cx]').forEach(b => b.onclick = () => { const o = S.cal.it.find(y => y.k === b.dataset.cx); if (!o) return; if (o.k.startsWith('T|')) S.cal.it = S.cal.it.filter(y => y !== o); else o.rm = 1; calSave(S.cal); toast('Removed. You can put it back under “Change the calendar”.'); calView(); });
    el.querySelectorAll('[data-ck]').forEach(li => li.ondragstart = e => { e.dataTransfer.setData('text/plain', li.dataset.ck); e.dataTransfer.effectAllowed = 'move'; });
    const f = $('#caladd'); if (f) f.onsubmit = e => { e.preventDefault(); const tx = $('#caltx').value.trim(); if (!tx) return; S.cal.it.push({ k: 'T|' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), d, txt: tx, min: +$('#calmn').value, p: 1 }); calSave(S.cal); calView(); };
  }
  // on the home page: the next task of the calendar, its doors, and how much of the day is done
  function calNext() {
    if (!S.cal || !Array.isArray(S.cal.it)) return calMods().some(mm => exDay(mm) > dayKey(Date.now())) ? `<a class="hm-next cal-l new" href="#/cal">${EFM2IC('cal')}<span class="nx-t"><b>Revision calendar</b><span>Puts every chapter on a day before its exam</span></span><span class="go">Make it</span></a>` : '';
    const { rows, today } = calRead(), r = rows.filter(x => x.it.d === today), late = rows.filter(x => x.late), dn = r.filter(x => x.done).length;
    const x = r.find(x => !x.done) || late[0];
    const foot = `<a class="cal-l" href="#/cal"><span class="nx-b" aria-hidden="true">${r.slice(0, 12).map((_, k) => `<i class="${k < dn ? 'ok' : ''}"></i>`).join('')}</span><span>Calendar today: ${r.length ? `${dn} of ${r.length} done` : 'nothing planned'}${late.length ? `, <em class="lt">${late.length} late</em>` : ''}</span></a>`;
    if (!x) return `<div class="hm-next all"><span class="nx-t"><b>${r.length ? 'Today is done' : 'Nothing to do today'}</b><span>${r.length ? 'Every task of the day is ticked. Anything more is a bonus.' : 'Pick a module below, or plan more in the calendar.'}</span></span>${foot}</div>`;
    const L = calLabel(x.t, x.it), mm = x.t.mm;
    return `<div class="hm-next" style="--cc:${mm ? tc(mm.color) : 'var(--muted)'}"><span class="code">${esc(L.code)}</span><span class="nx-t"><b>${esc(L.title)}</b><span>${esc(['Next' + (x.late ? ', late' : ''), mm ? mm.short : '', L.what, ('about ' + hm2(x.min)).replace(/ /g, '\u00a0')].filter(Boolean).join(' · '))}</span></span>
      <span class="nx-d">${calLinks(x.t, x.it).slice(0, 3).map(([u, l], k) => `<a class="btn${k ? '' : ' go'}" href="${u}">${esc(l)}</a>`).join('')}</span>${foot}</div>`;
  }

  /* ---------- exam dates ---------- */
  /* ---------- #/online: who is on the site now, and who came in the last 24 h (site owner only) ---------- */
  const ONL = { m: {}, n: 0 };
  const onlRules = uid => `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /progress/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
    match /presence/{uid} {
      allow write: if request.auth != null && request.auth.uid == uid
        && request.resource.data.keys().hasOnly(['n', 'e', 'ph', 't', 's', 'w', 'dv', 'off']);
      allow read: if request.auth != null && request.auth.uid == '${uid}';
    }
    match /board/{uid} {
      allow write: if request.auth != null && request.auth.uid == uid
        && request.resource.data.keys().hasOnly(['n', 'e', 'ph', 't', 'J'])
        && request.resource.data.J is string && request.resource.data.J.size() < 40000;
      allow read: if request.auth != null && request.auth.uid == '${uid}';
    }
    match /duels/{duel}/p/{uid} {
      allow create, update: if request.auth != null && request.auth.uid == uid
        && request.resource.data.keys().hasOnly(['n', 'a', 's', 't'])
        && request.resource.data.n is string && request.resource.data.n.size() < 60
        && request.resource.data.a is string && request.resource.data.a.size() < 61
        && request.resource.data.s is number && request.resource.data.t is number;
      allow read: if request.auth != null;
    }
  }
}`;
  // the rules are missing, or older than the page: what the owner has to paste in Firebase
  function rulesBox(el, title, why) {
    const uid = USER.uid;
    el.innerHTML = `<section class="onl-lock"><h2>${title || 'Only the owner of the site can see this'}</h2>
      <p>${why ? why + ' ' : ''}If this is your site: open the <a href="https://console.firebase.google.com/project/efm2-revision/firestore/rules" target="_blank" rel="noopener">Firestore rules in Firebase</a>, replace everything with the rules below (they are made for your account), tap <b>Publish</b>, then reload this page. The rules changed on 22 December for "Everyone's progress" and the duels: publish them again even if you did it before.</p>
      <pre class="onl-rules" id="onlrules">${esc(onlRules(uid))}</pre><button class="btn" id="onlcopy" type="button">Copy the rules</button>
      <p class="small">Your account id: <code>${esc(uid)}</code> · ${esc(USER.email || '')}</p></section>`;
    $('#onlcopy').onclick = () => { const t = onlRules(uid); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Rules copied'), () => toast('Select the rules and copy them', true)); };
  }
  function onlineView() {
    setNav(''); crumbs([['Who is online', '#/online']]);
    const A = window.EFM2Account;
    $('#app').innerHTML = `<header class="phead"><h1>Who is online</h1><p>People signed in on the site now, and the page they are on. Updated every 20 seconds. <a href="#/people">See everyone's progress</a> · <a class="fl-lk" id="onlfl" href="#/reports">Mistakes reported</a></p></header><div id="onl"><p class="small">Loading…</p></div>`;
    if (!USER || !USER.uid || !A || !A.seen) { $('#onl').innerHTML = '<p class="small">Sign in with Google to see this page.</p>'; return; }
    const uid = USER.uid;
    let busy = false;
    const pull = since => {
      if (busy || document.visibilityState === 'hidden') return; busy = true;
      A.seen(since).then(list => {
        busy = false; if (!location.hash.startsWith('#/online') || !USER || USER.uid !== uid) return;
        list.forEach(x => { ONL.m[x.uid] = x; });
        onlDraw();
      }, e => {
        busy = false; if (!location.hash.startsWith('#/online')) return;
        const el = $('#onl'); if (!el) return;
        if (/permission/i.test((e && e.code) || '')) {
          rulesBox(el);
        } else el.innerHTML = '<p class="small">Could not reach the list. Check your connection; it will try again in 20 seconds.</p>';
      });
    };
    ping(); FLAG.badge($('#onlfl'));
    pull(Date.now() - 86400000);   // the last 24 h once, then only the last 3 min (fewer reads on the free Firebase plan)
    _tick = setInterval(() => pull(Date.now() - 180000), 20000);
  }
  function onlDraw() {
    const el = $('#onl'); if (!el) return;
    const now = Date.now(), all = Object.values(ONL.m).filter(x => x && x.t > now - 86400000).sort((a, b) => b.t - a.t);
    const on = all.filter(x => !x.off && now - x.t < ONLINE_MS), rest = all.filter(x => on.indexOf(x) < 0);
    ONL.n = on.length;
    const ago = t => { const s = Math.max(0, Math.round((now - t) / 1000)); return s < 60 ? s + ' s ago' : s < 3600 ? Math.round(s / 60) + ' min ago' : casa({ hour: '2-digit', minute: '2-digit' }, t); };
    const av = x => x.ph ? `<img src="${esc(x.ph)}" alt="" referrerpolicy="no-referrer">` : `<span>${esc((x.n || x.e || '?').trim().charAt(0).toUpperCase())}</span>`;
    const row = (x, live) => `<li class="${live ? 'live' : ''}"><i class="onl-av">${av(x)}</i><span class="onl-who"><b>${esc(x.n || x.e || 'Someone')}${x.uid === (USER && USER.uid) ? ' <em>you</em>' : ''}</b><small>${esc(x.e || '')}</small></span>
      <span class="onl-wh">${esc(x.w || '')}<small>${esc(x.dv || '')}${live ? ' · on since ' + casa({ hour: '2-digit', minute: '2-digit' }, x.s || x.t) + ' · active ' + ago(x.t) : ' · last seen ' + ago(x.t)}</small></span></li>`;
    el.innerHTML = `<section class="onl-hero"><i class="onl-dot" aria-hidden="true"></i><b>${on.length}</b><span>${on.length === 1 ? 'person' : 'people'} online now<small>${all.length} in the last 24 h · Casablanca time</small></span></section>
      ${on.length ? `<ul class="onl-list">${on.map(x => row(x, true)).join('')}</ul>` : '<p class="small">Nobody else is on the site right now.</p>'}
      ${rest.length ? `<h2 class="sec">Earlier, in the last 24 h</h2><ul class="onl-list">${rest.map(x => row(x, false)).join('')}</ul>` : ''}
      <p class="small">Only people signed in with Google are counted. Someone is online while the site is open in front on their screen; they leave the list 2 to 3 minutes after they close it or lock their phone.</p>`;
  }

  function datesView() {
    setNav('dates'); crumbs([['Exam dates', '#/dates']]);
    const nx = MODS.find(m => daysLeft(m.date) >= 0);
    let h = `<header class="phead"><h1>Exam dates</h1><p>January 2027. Every exam is from 11:00 to 12:00, Casablanca time. <a href="#/guide">What comes in each exam, and how it is asked</a></p></header>
      <section class="monitor dmon">${ecgStrip(false)}</section><ol class="mods dates">`;
    for (const mm of MODS) {
      const m = DATA[mm.id], dl = daysLeft(mm.date);
      const top = m ? asked(mm.id).filter(r => !notFin(mm.id, r.c.id) && !(NOPLAN[mm.id] || []).includes(r.c.id)).slice(0, 3) : [];   // not the chapters out of the exam, nor the papers of former profs
      h += `<li class="${nx && nx.id === mm.id ? 'next' : ''}"><div class="mod${m ? '' : ' off'}" style="--mc:${tc(mm.color)}">
        <span class="d"><b>${casa({ day: 'numeric' }, mm.date)}</b>${fmtDay(mm.date)} Jan</span>
        <span class="b"><b class="t">${m ? `<a href="#/s3/${mm.id}">${esc(mm.title)}</a>` : esc(mm.title)}</b><span class="s">11:00 to 12:00 · ${m ? m.subs.map(s => esc(s.title)).join(', ') : 'No content on the site yet'}</span>
          ${top.length ? `<span class="s dtop">Most asked: ${top.map(r => `<a href="${subLink(mm.id, r.c.sub)}/exam/${encodeURIComponent(r.c.id)}">${esc(r.c.id)} ${esc(r.c.t)}</a>`).join('<i> · </i>')}</span>` : ''}</span>
        <span class="r">${dl > 0 ? `<b>${dl}</b> day${dl > 1 ? 's' : ''}` : dl === 0 ? 'today' : 'done'}${nx && nx.id === mm.id ? '<em>next</em>' : ''}</span></div></li>`;
    }
    h += `</ol>`;
    const past = MIDTERMS.filter(x => Date.now() >= Date.parse(x.end));
    if (past.length) h += `<h2 class="sec">Done</h2><ul class="dpast">${past.map(x => `<li><b>${esc(x.title)}</b> · ${esc(modMeta(x.mod).title)}: ${esc(x.what)}</li>`).join('')}</ul>`;
    $('#app').innerHTML = h;
  }

  /* ---------- router ---------- */
  let ROUND = '';
  function route() {
    clearInterval(_tick);
    if (!USER) return CFG ? loginView() : boot();
    const h = location.hash.replace(/^#\/?/, '');
    const [a, b, c, d, e] = h.split('/');
    if ((QUICK.busy() || WEAK.busy()) && ROUND === location.hash) return;   // a save or a new theme does not end a round
    if (ROUND === location.hash && [...document.querySelectorAll('#app .vframe video')].some(v => !v.paused && !v.ended)) return;   // nor stop the video being watched
    if (ROUND === location.hash && document.querySelector('#app .vframe iframe[data-own]')) return;
    QUICK.stop(); WEAK.stop(); ROUND = location.hash;
    const go = () => {
      closeFull();
      if (a !== 'q') { window.scrollTo(0, 0); PANEL = null; VP = null; _qShown = null; _qIn = false; const cp = document.getElementById('course'); if (cp) cp.remove(); document.body.classList.remove('with-course', 'qmode', 'evfocus'); }
      if (a === 's3' && b && c && d === 'exam') modView(b, c, e && decodeURIComponent(e));
      else if (a === 's3' && b && c && d === 'summary' && e) sumView(b, c, decodeURIComponent(e));
      else if (a === 's3' && b && c && d === 'summary' && (SUMS[b + '-' + c] || []).length) sumIndex(b, c);
      else if (a === 's3' && b && c && d === 'practice' && DATA[b] && DATA[b].gq.some(q => q.sub === c)) modView(b, c, e && decodeURIComponent(e), 'gen');
      else if (a === 's3' && b && c && d === 'cases' && DATA[b] && DATA[b].cq.some(q => q.sub === c)) modView(b, c, e && decodeURIComponent(e), 'cas');
      else if (a === 's3' && b && c && d === 'td' && DATA[b] && (DATA[b].tq || []).some(q => q.sub === c)) modView(b, c, e && decodeURIComponent(e), 'td');
      else if (a === 's3' && b && c && (d === 'summary' || d === 'practice' || d === 'cases')) soonView(b, c, d);
      else if (a === 's3' && b && c) subView(b, c);
      else if (a === 's3' && b) modHub(b);
      else if (a === 's3') semView();
      else if (a === 'm') modView(b);
      else if (a === 'mt' && midterm(b)) modView(midterm(b).mod, null, null, false, midterm(b));
      else if (a === 'final') b ? finView(b) : finIndex();
      else if (a === 'mock') MOCK.view(b, c);
      else if (a === 'mark' && PRE) markView(b);
      else if (a === 'duel') DUEL.view(b);
      else if (a === 'q') { mixAgain(); _qIn = true; qView(); }
      else if (a === 'stats') { crumbs([['Progress', '#/stats']]); stats(); }
      else if (a === 'radar') radar(b);
      else if (a === 'cards') cardsView();
      else if (a === 'fav') favView();
      else if (a === 'sheet' && b) sheetView(b);
      else if (a === 'eve') eveView(b);
      else if (a === 'lab') LAB.view(b, c && decodeURIComponent(c));
      else if (a === 'videos') vidsView(b, c, d && decodeURIComponent(d));
      else if (a === 'quick') QUICK.view(b, c && decodeURIComponent(c));
      else if (a === 'pass') PASS.view(b, c, d && decodeURIComponent(d));
      else if (a === 'weak') WEAK.view(b, c && decodeURIComponent(c));
      else if (a === 'mix') CONF.view(b, c && decodeURIComponent(c));
      else if (a === 'signs') SIGN.view(b, c && decodeURIComponent(c));
      else if (a === 'guide') GUIDE.view(b, c && decodeURIComponent(c));
      else if (a === 'traps') TRAP.view(b, c && decodeURIComponent(c));
      else if (a === 'patient') PAT.view(b);
      else if (a === 'photos') picView(b);
      else if (a === 'dates') datesView();
      else if (a === 'tools') TOOLS.view(b);
      else if (a === 'cal') calView();
      else if (a === 'desk') { $('#app').innerHTML = ''; deskOpen(b && decodeURIComponent(b)); return; }
      else if (a === 'online' && deskOk()) onlineView();
      else if (a === 'reports' && deskOk()) FLAG.view();
      else if (a === 'people' && deskOk()) PPL.view(b && decodeURIComponent(b));
      else if (a === 'tour') { home(); TOUR.open(); }
      else home();
      if (!TOUR.on()) TOOLS.opened(a);
      FLY = null; sideNav();
      pingSoon();
      document.body.classList.remove('side-open');
      TOUR.maybe(a);
    };
    const want = pageNeeds(a, b).filter(x => DATA[x] && !extraOk(x) && !lately(x));
    if (want.length) {
      const tok = location.hash, sum = a === 's3' && d === 'summary' && e && hasSum(b, c, decodeURIComponent(e)) ? decodeURIComponent(e) : '';
      if (a !== 'q') $('#app').innerHTML = LOAD.html('Opening ' + (sum ? esc(sumTitle(b, c, sum)) : want.length > 1 ? 'all the modules' : esc(modMeta(want[0]).short)));
      // offline and never opened: the page is drawn with the prof questions only
      // a chapter: its summary comes at the same time as its module, one bar for both
      const files = want.map(needMod); if (sum) files.push(loadSum(b, c, sum).catch(() => { }), loadEss(b), b === PICMOD ? loadPics().catch(() => { }) : 0);
      return LOAD.wait(Promise.all(files)).catch(() => { if (location.hash === tok) toast('The AI questions did not load. The page is shown without them for now.', true); }).then(() => { if (location.hash === tok) route(); });
    }
    // no cross-fade between pages (SAM, 20 Dec 2026: the site felt slow on a tap): the new page is drawn at once
    go();
  }
  /* the same page drawn again (another theme, the answers of another device): the reader stays at the same place.
     Something half done is not drawn again: a diagram being labelled, a mini-quiz, a name being typed. */
  const midway = () => QUICK.busy() || WEAK.busy() || !!document.querySelector('#app .lbx, #app .cf-q, dialog[open]') || (/^#\/photos/.test(location.hash) && !!document.querySelector('#app .dpc')) || !!(document.activeElement && document.activeElement.matches('#app input:not([type=checkbox]):not([type=radio]):not([type=range]), #app textarea'));
  function refresh() {
    if (midway()) return;
    const app = $('#app'), h = location.hash, y = window.scrollY; let n = 0;
    app.style.minHeight = app.offsetHeight + 'px'; route(); window.scrollTo(0, y);
    (function end() {   // a chapter is drawn a moment later
      if (location.hash === h && app.querySelector('.splash') && n++ < 600) return requestAnimationFrame(end);
      if (location.hash === h && window.scrollY < 2) window.scrollTo(0, y);
      app.style.minHeight = '';
    })();
  }
  // answers came from another device: the pages with counts show them; a chapter being read, cards or a patient stay as they are
  function sync() { const h = location.hash; if (!h || /^#\/?$/.test(h) || (/^#\/(s3|m|mt|final|stats|mark|radar|cal|dates|fav|weak|quick|duel)\b/.test(h) && !/\/summary\/./.test(h))) refresh(); }
  function keys(e) {
    if (!location.hash.startsWith('#/q') || !SESS || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;   // Alt + arrow: the browser goes back
    // the end screens have no question; in the course panel, the video and the menu the keys do their own work
    if (!$('#app .qcard') || e.target.closest('#course, #side, #fly, .swatch, dialog, video') || document.body.classList.contains('fs-open')) return;
    if (e.key === 'Enter' && e.target.closest('button, a, summary') && e.target.matches(':focus-visible')) return;   // a button reached with Tab
    const id = SESS.ids[SESS.i];
    const checked = SESS.mode === 'practice' ? SESS.chk[id] : SESS.done;
    if (isEv(SESS)) return;   // the list has its own keys (evBind)
    const k = e.key.toLowerCase();
    const d = '1234'.indexOf(k) >= 0 ? '1234'.indexOf(k) : 'abcd'.indexOf(k);
    if (d >= 0 && !checked) { toggle(d); e.preventDefault(); }
    else if (k === 'h' || k === 'w') { if (WHY.key($('#app'), k)) e.preventDefault(); }
    else if (e.key === 'Enter') { if (SESS.mode === 'practice' && !checked) check(); else next(); e.preventDefault(); }
    else if (e.key === 'ArrowRight') next(); else if (e.key === 'ArrowLeft') prev();
  }
  /* ---------- offline: the app keeps what it has loaded (sw.js); answers wait on the device for the network ---------- */
  let _install = null;
  function offlineInit() {
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    navigator.serviceWorker.register('sw.js?v=' + (window.EFM2_V || '0')).then(() => navigator.serviceWorker.ready).then(reg => {
      // the files of this first visit were loaded before the worker: hand it their list (not the slides: they stay as they are opened)
      const urls = performance.getEntriesByType('resource').map(r => r.name).filter(u => u.startsWith(location.origin) && !/\/(?:slides|labels)\/.*\.webp|\/clips\//.test(u));
      if (reg.active) reg.active.postMessage({ t: 'keep', urls: [location.href.split('#')[0]].concat(urls) });
    }).catch(() => { });
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); _install = e; if (location.hash.startsWith('#/stats')) route(); });
  }
  addEventListener('offline', () => toast('No connection. You can keep working: your answers stay on this device and go to your account when the network is back.'));
  addEventListener('online', () => {
    toast('Back online.');
    // what did not come while the network was off is asked for again: a page that said so, the AI questions of a module
    const again = document.querySelector('#app .soonbox .btn.go, #app .lbx-err .btn.go'), [a, b] = location.hash.replace(/^#\/?/, '').split('/');
    if (again) again.click(); else if (a !== 'q' && pageNeeds(a, b).some(x => DATA[x] && !extraOk(x))) refresh();
    const uid = USER && USER.uid; if (!uid || !window.EFM2Account) return;
    // the account could not be read at the start (opened offline): read it now, then send what was done meanwhile
    if (ACCT !== uid) window.EFM2Account.load(uid).then(c => { if (!USER || USER.uid !== uid) return; mergeProgress(c, true); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } ACCT = uid; pushAccount(); if (!location.hash.startsWith('#/q')) sync(); }, () => { });
    else pushAccount();
  });
  const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  function installHtml() {
    if (standalone()) return `<p class="small inst">${IC.cloud}<span>The app is installed. What you have opened works without network.</span></p>`;
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    return `<div class="inst"><p><b>Install the app</b> · it opens like an app and works without network for everything you have already opened (questions, summaries, slides).</p>
      ${_install ? '<button class="btn" id="instbtn">Install EFM2</button>' : `<p class="small">${ios ? 'In Safari: tap the Share button, then “Add to Home Screen”.' : 'In Chrome or Edge: the menu ⋮, then “Install app” or “Add to Home screen”.'}</p>`}</div>`;
  }

  function start() {
    load();
    LAB.init({ S: () => S, save, esc, tc, home: () => home(), DATA, crumbs, setNav, modMeta, subLink, sumTitle, finB, chReady, C_S3 });
    MOCK.init({ S: () => S, MODS, DATA, daysLeft, ic: EFM2IC, esc, tc, fp, fmtDate, crumbs, setNav, modMeta, C_S3, q: id => QBY[id], startSession });
    GUIDE.init({ esc, tc, MODS, DATA, daysLeft, fmtDate, crumbs, setNav, modMeta, subLink, C_S3 });
    TRAP.init({ S: () => S, esc, tc, toast, home: () => home(), DATA, crumbs, setNav, modMeta, subLink, C_S3, q: id => QBY[id], needMod, startSession });
    SIGN.init({ S: () => S, save, esc, tc, home: () => home(), DATA, crumbs, setNav, modMeta, subLink, sumTitle, finB, notFin, C_S3, next: l => (MODS.find(m => l.includes(m.id) && daysLeft(m.date) >= 0) || { id: l[0] }).id });
    CONF.init({ S: () => S, save, esc, tc, home: () => home(), DATA, crumbs, setNav, modMeta, subLink, sumTitle, finB, notFin, C_S3, next: l => (MODS.find(m => l.includes(m.id) && daysLeft(m.date) >= 0) || { id: l[0] }).id });
    QUICK.init({ deck: (m, s, c) => chDecks(m, s, c)[0], slide: openSlide, S: () => S, save, esc, tc, home: () => home(), DATA, crumbs, setNav, modMeta, subLink, sumTitle, finB, notFin, C_S3, next: l => (MODS.find(m => l.includes(m.id) && daysLeft(m.date) >= 0) || { id: l[0] }).id });
    PASS.init({ S: () => S, sess: () => SESS, FIN, DATA, esc, tc, home: () => home(), crumbs, setNav, modMeta, subLink, C_S3, isDue, strength, start: startSession, skip: mid => (NOPLAN[mid] || []).concat(offChs(mid)) });
    WEAK.init({ S: () => S, save, esc, tc, MODS, DATA, LOAD, crumbs, setNav, modMeta, subLink, daysLeft, dayKey: t => dayKey(t), fmtDay, fmtDM, isDue, strength, toast, points, record, chSums, sumCh, loadSum, needMod,
      q: id => QBY[id], bank: mid => { const m = DATA[mid]; return m.q.concat(m.gq, m.cq, m.tq || []); }, skip: mid => (NOPLAN[mid] || []).concat(FIN.OFF[mid] || []),
      // Semiology worries SAM most (24 Dec 2026): on the calendar filled in with what SAM told Claude, until another module is picked on the page
      lead: () => S.cal && S.cal.cramA ? 'sem1' : '', quick: QUICK, perm: q => permOf(q), stem: stemHtml, tokens, cap, who: q => whoTag(q, true), ic: EFM2IC });
    PAT.init({ S: () => S, save, esc, tc, home: () => home(), DATA, crumbs, setNav, modMeta, subLink, sumTitle, C_S3 });
    HOME.init({ mock: MOCK.homeCard, offPart, S: () => S, user: () => USER, MODS, DATA, NOPLAN, notFin, esc, tc, casa, fmtDate, fmtDM, fmtDay, hm, dayKey: t => dayKey(t), daysLeft, prevDay, qByDay, timeByDay, answerLog, learned: mkLearned, chBase: x => chBase(x), chState, chSums, extraOk, subLink, modMeta, finB,
      markOf: mid => { const c = mkRead()[mid]; return c && c.v != null ? c.v : null; }, markFresh, resume: () => DUEL.homeCard() + resumeHtml(), calNext, weak: () => WEAK.homeCard(), tools: modTools, dock: TOOLS.dock, news: TOOLS.news, passLink: PASS.link, quick: QUICK.count, clip: (m, s, c) => { const v = chVids(m, s, c)[0]; return v && v.clip ? [vidHref(m, s, c), v.min] : null; }, pages: () => [['#/cal', 'cal', 'Revision calendar'], ['#/stats', 'chart', 'My progress'], ['#/tools', 'tools', 'All the tools']].concat(PAGES), swipe });
    TOOLS.init({ S: () => S, MODS, DATA, pages: PAGES, esc, fmtDM, dayKey, modMeta, crumbs, setNav, ic: EFM2IC, quick: QUICK.count, mix: CONF.count, signs: SIGN.count, mocks: MOCK.count, patients: () => PAT.count(''), lab: LAB.sum, clips: m => clipsOf(m).length, weak: () => WEAK.count(), due: () => dueCards().length, favs: favCount });
    DUEL.init({ S: () => S, user: () => USER, sess: () => SESS, devId, save, MODS, DATA, extraOk, needMod, today: finToday, points, perm: permOf, start: startSession, review: startReview, modMeta, tc, esc, fp, fmtDM, crumbs, setNav, toast, route, rulesBox, deskOk, ic: EFM2IC });
    DUEL.start();
    PPL.init({ S: () => S, user: () => USER, q: id => QBY[id], MODS, DATA, dayKey: t => dayKey(t), timeByDay, qByDay, answerLog, qStats, chState, chSums, streak, esc, tc, hm, fp, fmtDate, fmtDM, modMeta, crumbs, setNav, rulesBox, shareNow: () => share(true), reports: FLAG.out, readReports: FLAG.read });
    FLAG.init({ S: () => S, save, esc, toast, crumbs, setNav, modMeta, tokens, cap, DATA, needMod, rulesBox, q: id => QBY[id], send: () => share(true), people: PPL.people, when: t => PPL.ago(t) });
    const inExam = () => !!(SESS && isEv(SESS) && SESS.go && !SESS.done && DATA[SESS.mod]);
    TOUR.init({ S: () => S, esc, dayKey: t => dayKey(t), modMeta, toast, route, demo, save, passLink: (m, s) => PASS.link(m, s), news: () => !!TOOLS.news(),
      keep: () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } },
      // the progress of the account has been read (so that a person who has seen it elsewhere is left alone), and no exam is running
      ready: () => !!USER && (!USER.uid || ACCT === USER.uid) && !inExam(),
      // the module, part and chapter shown: Anatomy 3 while its exam is to come, then the next exam
      where: () => { const mm = MODS.find(x => DATA[x.id] && daysLeft(x.date) >= 0) || MODS[0]; if (mm.id === 'anat3') return ['anat3', 'neuro', 'N4']; const s = subsOf(mm.id)[0].id; return [mm.id, s, (SUMS[mm.id + '-' + s] || [])[0]]; } });
    // moved = the person is changing page. Nothing is cut: a question, a summary being read, a video, a round, the tour
    window.EFM2UPD.init({ calm: moved => !!USER && !TOUR.on() && !inExam() && !midway() && !/^#\/q/.test(location.hash) && !document.body.classList.contains('fs-open') && (moved || !/^#\/(eve|patient|videos)\/.|\/summary\/./.test(location.hash)) });
    offlineInit();
    applyTheme();
    const tb = $('#themebtn');
    if (tb) tb.onclick = () => setTheme(DARK ? 'light' : 'dark');
    if (window.matchMedia) {
      const mq = matchMedia('(prefers-color-scheme: dark)'), f = () => { if (themePref() === 'auto') { applyTheme(); if (USER) refresh(); } };
      mq.addEventListener ? mq.addEventListener('change', f) : mq.addListener && mq.addListener(f);
    }
    window.addEventListener('hashchange', route);
    document.addEventListener('keydown', keys);
    sideInit();
    tabInit();
    boot();
  }
  return { add, more, start, sum: sumAdd, _t: { points, permOf, all: () => Object.values(QBY), calBuild: (k, c) => calBuild(k, c), cal: () => S.cal, calTasks: () => calTasks().map(t => ({ k: t.k, min: t.min, m: t.mm.id, cs: (t.cs || []).map(c => c.id) })), q: id => QBY[id], balanced, need: needMod, needAll, startSession, tick, mark: id => markOf(id), needs: () => chapterNeeds().map(t => ({ m: t.mm.id, c: t.c.id, need: t.need, fin: t.fin })) } };   // _t: for the tests in build/tests
})();
