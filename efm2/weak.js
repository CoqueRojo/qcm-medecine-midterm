/* EFM2 · "My weak points" (#/weak), asked by SAM on 24 Dec 2026, made for the way SAM works: starts a chapter with its summary, skips a
   missed question and waits for it to come back, ends up learning the answer of that one question, loses points by forgetting,
   on the computer and on the phone.
   So: one short round a day, made of what was missed anywhere on the site (prof questions, AI questions, Quick fire). A missed idea comes
   back with ANOTHER question on the same idea, on 3 different days; the third time it is the question that was missed, with its options
   hidden first. After a mistake, the lines of the summary on that idea are shown in place. The rest of the round = right answers that fade.
   Data: none of its own. "Same idea" and "lines of the summary" are found by the words the texts share (rare words count more).
   app.js calls EFM2WEAK.init() with its helpers, routes #/weak/... to view(), and merges two devices with merge().
   Progress: S.wp[question] = { t: changed, m: answers counted up to then, f: the last miss, s: right on how many days (3 = fixed), d: day it comes back, u: questions
   used } or { t, m, of } for a question that was only asked in the place of another one.
             S.wk[what] = the round of the day { d, t, u, i, it: [{ k: weak point, q: question asked, c: 'm' missed / 'f' fading, h: options hidden, a: again, r: points }] }.
             S.wf = { m: the module that worries me most, t }. A Quick fire question is written "qf:<module>-<part>-<chapter>:<code>". */
window.EFM2WEAK = (() => {
  let X = null, AUTO = false, STOP = null;
  const WHY = window.EFM2WHY || { hint: () => '', box: () => '', shut: () => false, bind() { }, key: () => false };
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const FIXED = 3, WAIT = [1, 1, 2], NS = [10, 15, 25], NEAR = .34, TWIN = .5, SURE = 1, MIN = 35;   // MIN: seconds a question takes, for "about 9 min"
  const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const split = f => { const i = (f || '').indexOf('-'); return i < 0 ? [f || '', ''] : [f.slice(0, i), f.slice(i + 1)]; };
  const today = () => X.dayKey(Date.now());
  const plus = (d, n) => X.dayKey(Date.parse(d + 'T12:00:00Z') + n * 864e5);
  const exam = mid => X.dayKey(X.modMeta(mid).date), over = mid => Date.now() >= Date.parse(X.modMeta(mid).date);
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const P = (() => { let p = {}; try { p = JSON.parse(localStorage.getItem('efm2-weak')) || {}; } catch (e) { } return { n: NS.includes(p.n) ? p.n : 15 }; })();
  const keep = () => { try { localStorage.setItem('efm2-weak', JSON.stringify(P)); } catch (e) { } };

  /* ---------- where a question is, even when its file is not loaded: { mid, sid, cid } ---------- */
  const PRE = /^(?:ai|fin|pas|var)(anat3|vf|phy2|sem1|bioc|hist)(.+)-\d+$/;
  const _at = new Map();
  function at(k) {
    if (_at.has(k)) return _at.get(k);
    let r = null, q;
    if (k.startsWith('qf:')) { const [mid, sid, ...c] = k.split(':')[1].split('-'); if (X.DATA[mid]) r = { mid, sid, cid: X.sumCh(mid, sid, c.join('-')), sc: c.join('-') }; }
    else if ((q = X.q(k))) r = { mid: q.mod, sid: q.sub, cid: q.ch };
    else if ((q = PRE.exec(k)) && X.DATA[q[1]]) { const c = X.DATA[q[1]].chapters.find(c => c.id === q[2]); if (c) r = { mid: q[1], sid: c.sub, cid: c.id }; }
    else return /^td\d/.test(k) ? { mid: 'bioc', sid: 'bc', cid: '' } : null;   // its chapter is known once loaded
    if (r && (X.skip(r.mid).includes(r.cid))) r = null;   // not on the exam
    _at.set(k, r); return r;
  }
  const inside = (a, mid, f) => { const [s, c] = split(f); return !!a && (!mid || a.mid === mid) && (!s || a.sid === s) && (!c || a.cid === c || a.sc === c); };

  /* ---------- the weak points ---------- */
  function misses() {
    const S = X.S(), m = new Map(), put = (k, t) => { const o = m.get(k); if (o) { o.n++; if (t > o.t) o.t = t; } else m.set(k, { t, n: 1 }); };
    for (const [t, id, ok] of S.log || []) if (!ok) put(id, t);
    for (const [id, r] of Object.entries(S.q)) if (r && r.a && !r.l && !m.has(id)) put(id, r.t || 0);   // older than the log
    for (const [key, o] of Object.entries(S.qf || {})) for (const [c, r] of Object.entries((o || {}).q || {})) if (r[0] < 2) put('qf:' + key + ':' + c, r[1] * 6e4);
    return m;
  }
  // every weak point: { k, a: where, s: days right, d: day it is due, n: times missed, t: last miss }. s = 3: fixed
  function points(mid, f) {
    const S = X.S(), W = S.wp || {}, M = misses(), out = [], d0 = today();
    for (const k of new Set([...M.keys(), ...Object.keys(W)])) {
      const a = at(k), x = M.get(k), w = W[k]; if (!inside(a, mid, f) || over(a.mid)) continue;
      const late = x && (!w || x.t > w.m + 6e4);   // missed again somewhere else since
      if (w && w.of && !late) continue;
      if (w && !late) { out.push({ k, a, s: w.s, d: w.d, n: x ? x.n : 1, t: w.f || w.m, u: w.u || [], w }); continue; }
      // redone right several times in a row since the miss: part of the way is already done
      const r = S.q[k], s = r && r.l ? Math.min(FIXED, Math.max(0, (r.k || 1) - 1)) : 0;
      if (s >= FIXED) continue;
      out.push({ k, a, s, d: d0, n: x.n, t: x.t, u: [] });
    }
    return out;
  }
  // right answers about to be forgotten
  function fading(mid, f) {
    const S = X.S(), now = Date.now(), out = [];
    for (const [id, r] of Object.entries(S.q)) if (r && r.a && r.l && X.isDue(r, now)) { const a = at(id); if (inside(a, mid, f) && !over(a.mid)) out.push({ k: id, a, t: r.t || 0, p: X.strength(r, now) }); }
    for (const [key, o] of Object.entries(S.qf || {})) for (const [c, r] of Object.entries((o || {}).q || {})) if (r[0] >= 2 && X.quick.due(r)) { const k = 'qf:' + key + ':' + c, a = at(k); if (inside(a, mid, f) && !over(a.mid)) out.push({ k, a, t: r[1] * 6e4, p: .4 }); }
    const W = S.wp || {}; return out.filter(x => !W[x.k] || W[x.k].of || W[x.k].s >= FIXED).sort((x, y) => x.p - y.p);
  }
  function count(mid, f) {
    const p = points(mid, f), d = today(), o = { all: 0, due: 0, fix: 0, way: 0, ok: 0, fade: fading(mid, f).length };
    for (const x of p) { if (x.s >= FIXED) { o.ok++; continue; } o.all++; if (x.s) o.way++; else o.fix++; if (x.d <= d) o.due++; }
    return o;
  }

  /* ---------- the questions, in one shape ---------- */
  const text = h => String(h || '').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<\/?(?:b|r|g|y|u|i|em|strong|sub|sup|span)\b[^>]*>/g, '').replace(/<[^>]+>/g, ' ').replace(/\{\{[A-H]\}\}/g, ' ').replace(/&\w+;/g, ' ');
  function quickQ(mid, sid, c, x) { return { id: `qf:${mid}-${sid}-${c}:${x[0]}`, mod: mid, sub: sid, ch: X.sumCh(mid, sid, c), sc: c, cat: 'qf', q: x[1], o: x[2], a: [0], e: x[3], sl: x[4] }; }
  const _all = {};
  function all(mid) {
    const D = X.quick.data(mid), n = X.bank(mid).length + (D ? 1e6 : 0);
    if (_all[mid] && _all[mid].n === n) return _all[mid];
    const l = X.bank(mid).slice(), df = {}, idf = {}, by = {}, id = {};
    if (D) for (const [s, S] of Object.entries(D)) for (const [c, L] of Object.entries(S)) for (const x of L) l.push(quickQ(mid, s, c, x));
    for (const q of l) { id[q.id] = q; (by[q.sub + '|' + q.ch] = by[q.sub + '|' + q.ch] || []).push(q); for (const w in vecQ(q)) df[w] = (df[w] || 0) + 1; }
    for (const w in df) idf[w] = Math.log(1 + l.length / df[w]);
    return _all[mid] = { n, l, by, id, idf };
  }
  const load = mids => Promise.all(mids.flatMap(m => [X.needMod(m), X.quick.has(m) ? X.quick.need(m) : 0]));

  /* ---------- the same idea: the words two texts share ---------- */
  const NO = new Set('the a an of in on at to for from by with and or is are was were be been it its this that these those which what who when where how why than then as not no does do did has have had can may must will only also most more less very into over under between during after before about following statement statements proposition propositions correct true false indicate regarding concerning right wrong answer option slide lecture page patient because if but so such all any both each one two their they you your his her he she same other out up usually called means give gives given name kind part'.split(' '));
  const root = w => { w = w.replace(/oe|ae/g, 'e'); if (w.length > 4) w = w.replace(/ies$/, 'y').replace(/([^s])s$/, '$1'); return w.length > 6 ? w.replace(/(?:ations?|ing|ed|al|ic|ous|ity|ive)$/, '') : w; };
  const words = t => text(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9₀-₉+]+/).filter(w => w && !NO.has(w) && (w.length > 2 || /\d/.test(w))).map(root);
  const vec = parts => { const v = {}; for (const [t, w] of parts) if (t) for (const k of new Set(words(t))) v[k] = Math.max(v[k] || 0, w); return v; };
  const _vq = new Map(), good = q => q.a.map(i => q.o[i]).join(' ; ');
  function vecQ(q) { let v = _vq.get(q.id); if (!v) _vq.set(q.id, v = vec([[q.q, 1], [good(q), 1], [q.e, .45], [q.case, .4], [q.o.filter((_, i) => !q.a.includes(i)).join(' ; '), .25]])); return v; }
  function alike(a, b, idf) {
    let s = 0, x = 0, y = 0;
    for (const k in a) { const w = a[k] * (idf[k] || 4); x += w * w; if (b[k]) s += w * b[k] * (idf[k] || 4); }
    for (const k in b) { const w = b[k] * (idf[k] || 4); y += w * w; }
    return s / Math.sqrt(x * y || 1);
  }
  // the other questions of the chapter on the same idea, the closest first: [likeness, question]
  function near(q) {
    const A = all(q.mod), v = vecQ(q);
    return (A.by[q.sub + '|' + q.ch] || []).filter(x => x.id !== q.id && x.cat !== 'td' && !(q.case && x.case === q.case)).map(x => [alike(v, vecQ(x), A.idf), x]).filter(x => x[0] >= NEAR).sort((a, b) => b[0] - a[0]);
  }
  // can it be answered in the head, before the options are shown?
  const alone = q => !q.case && !q.td && (q.cat === 'qf' || (q.a.length === 1 && text(q.q).trim().split(/\s+/).length > 4)) && !/\b(?:following|which (?:one|of|statements?|propositions?|are|is (?:true|correct|false|not))|true|false|correct|incorrect|wrong|except|not|never|indicate|these|statements?|propositions?|regarding|concerning|about)\b/i.test(text(q.q));

  /* ---------- the lines of the summary on this idea ---------- */
  const _sum = {};
  const slides = t => { const m = /\((?:[^()]*?)(?:slides?|pages?)\s*([\d–\-, ]+)/i.exec(text(t)); return m ? m[1].split(',').map(p => p.trim().split(/[–-]/).map(Number)).filter(y => y[0]).map(y => [y[0], y[1] || y[0]]) : []; };
  function lines(d) {
    const key = d.mod + '-' + d.sub + '-' + d.code; if (_sum[key]) return _sum[key];
    const out = [];
    d.secs.forEach(sec => {
      const el = new DOMParser().parseFromString('<body>' + sec.body, 'text/html').body, rg = slides(sec.title), head = [sec.title + ' ' + (sec.key || ''), .25];
      $$('svg,.fig', el).forEach(x => x.remove());
      const put = (t, x) => out.push({ d, sec, rg, v: vec([[t, 1], head]), ...x });
      $$('li,tr,.xb,.st,.card,p', el).forEach(x => {
        if (x.parentElement.closest('li,.xb,.st,.card,td') || (x.tagName === 'TR' && !$('td', x))) return;
        if (x.tagName !== 'TR') return put(x.innerHTML, { h: x.tagName === 'LI' ? `<ul class="bl">${x.outerHTML}</ul>` : x.outerHTML });
        const t = x.closest('table'), hd = [...t.rows].find(r => !$('td', r));
        put((hd ? hd.innerHTML : '') + x.innerHTML, { t, tr: x, hd: hd ? hd.outerHTML : '' });
      });
    });
    return _sum[key] = out;
  }
  function passage(q) {
    const keys = X.chSums(q.mod, q.sub, q.ch).filter(k => !q.sc || k === q.sc); if (!keys.length) return Promise.resolve(null);
    return Promise.all(keys.map(k => X.loadSum(q.mod, q.sub, k).catch(() => null))).then(ds => {
      const L = ds.filter(Boolean).flatMap(lines); if (!L.length) return null;
      const df = {}; L.forEach(l => { for (const k in l.v) df[k] = (df[k] || 0) + 1; }); const idf = k => Math.log(1 + L.length / (df[k] || .3));
      const v = vec([[q.q, .8], [good(q), 1], [q.e, .7], [q.case, .2]]), m = /\b(?:slides?|pages?)\s*(\d{1,3})/i.exec(q.e || ''), n = m ? +m[1] : 0;
      // the lines must hold the right answer: a line about the same subject without it counts much less
      const an = q.a.map(i => [...new Set(words(q.o[i]))]).filter(w => w.length), holds = l => Math.max(0, ...an.map(w => { const t = w.reduce((x, k) => x + idf(k), 0); return w.reduce((x, k) => x + (l.v[k] === 1 ? idf(k) : 0), 0) / t; }));
      const R = L.map(l => { let s = 0, y = 0; for (const k in l.v) { const w = l.v[k] * idf(k); y += w * w; if (v[k]) s += v[k] * w * idf(k); } s /= Math.sqrt(y + 200); if (n && l.rg.some(r => n >= r[0] && n <= r[1])) s *= 1.35; return [s * (an.length ? .45 + .9 * holds(l) : 1), l]; }).sort((a, b) => b[0] - a[0]);
      const [top, l] = R[0];
      // not sure of the lines: only the way to the summary, a wrong passage would mislead
      if (top < SURE) return { d: l.d, sec: null, html: '', top };
      const also = R.slice(1, 6).filter(x => x[0] > top * .62 && x[1].sec === l.sec).slice(0, 2).map(x => x[1]), h = [];
      // rows of one table stay in one table
      for (const y of [l, ...also]) { if (!y.tr) { h.push(y.h); continue; } const o = h.find(z => z.t === y.t); if (o) o.r.push(y.tr); else h.push({ t: y.t, hd: y.hd, r: [y.tr] }); }
      const html = h.map(z => typeof z === 'string' ? z : `<table class="t">${z.hd}${[...z.t.rows].filter(r => z.r.includes(r)).map(r => r.outerHTML).join('')}</table>`).join('');
      return { d: l.d, sec: l.sec, html, top };
    });
  }

  /* ---------- the round of the day ---------- */
  // the module that worries most: the one chosen on the page
  const lead = () => { const w = X.S().wf, m = w ? w.m : X.lead(); return m && X.DATA[m] && !over(m) ? m : ''; };
  // how many questions each module gives: half for the one that worries most, then the next exam; the day before an exam, only that exam
  function share(n, have) {
    const order = X.MODS.map(m => m.id).filter(m => have[m]), out = {}, nx = X.MODS.map(m => m.id).find(m => X.DATA[m] && !over(m)), L = lead(); let left = n;
    const give = (m, k) => { if (!have[m]) return; const g = Math.min(Math.round(k), have[m] - (out[m] || 0), left); if (g > 0) { out[m] = (out[m] || 0) + g; left -= g; } };
    if (nx && X.daysLeft(X.modMeta(nx).date) <= 1) give(nx, n);
    if (L) give(L, n * .5);
    if (nx && nx !== L) give(nx, L ? n * .3 : n * .5);
    for (let g = 1; left && g;) { g = 0; for (const m of order) if (left && (out[m] || 0) < have[m]) { give(m, 1); g = 1; } }
    return out;
  }
  // the chapters take turns, so that one does not fill the round
  const turns = l => { const by = new Map(); l.forEach(x => { const k = x.a.mid + x.a.sid + x.a.cid; by.has(k) ? by.get(k).push(x) : by.set(k, [x]); }); const L = [...by.values()], out = []; for (let k = 0; out.length < l.length; k++) for (const g of L) if (g[k]) out.push(g[k]); return out; };
  function draw(l, n) {
    const by = {}, have = {}; l.forEach(x => (by[x.a.mid] = by[x.a.mid] || []).push(x)); for (const m in by) have[m] = by[m].length;
    const s = share(n, have); return Object.entries(s).flatMap(([m, k]) => turns(by[m]).slice(0, k));
  }
  // the question that stands for a weak point today
  function choose(x, used) {
    const q = all(x.a.mid).id[x.k]; if (!q) return null;
    const free = y => !used.has(y.id), N = near(q).map(y => y[1]).filter(free), S = X.S();
    if (x.s >= FIXED - 1) { const y = [q].concat(N).filter(free).find(alone); return { q: y || q, h: y ? 1 : 0 }; }
    // not the ones just used for it, and rather one that was not answered right in the last hours
    const N2 = N.filter(y => !x.u.includes(y.id)), fresh = N2.filter(y => { const r = S.q[y.id]; return !(r && r.l && Date.now() - r.t < 432e5); });
    return { q: fresh[0] || N2[0] || (free(q) ? q : N[0]) || q, h: 0 };
  }
  async function build(mid, f, n) {
    const d = today(), P0 = points(mid, f).filter(x => x.s < FIXED && x.d <= d).sort((a, b) => a.s - b.s || b.n - a.n || b.t - a.t), F0 = fading(mid, f);
    // one in five is a right answer that fades, so that old knowledge is asked even when there is a lot to correct
    const A = draw(P0, n - Math.min(F0.length, Math.round(n / 5))), B = draw(F0, n - A.length), mids = [...new Set(A.concat(B).map(x => x.a.mid))];
    await load(mids);
    const used = new Set(), it = [], seen = [];
    const twin = q => seen.some(y => y.mod === q.mod && y.ch === q.ch && alike(vecQ(y), vecQ(q), all(q.mod).idf) > TWIN);
    const add = (x, c) => {
      const q0 = all(x.a.mid).id[x.k]; if (!q0 || !inside({ mid: x.a.mid, sid: q0.sub, cid: q0.ch, sc: q0.sc }, mid, f) || X.skip(x.a.mid).includes(q0.ch)) return;
      const y = c === 'm' ? choose(x, used) : used.has(x.k) ? null : { q: q0, h: alone(q0) ? 1 : 0 };
      if (!y || used.has(y.q.id) || twin(y.q)) return;
      used.add(y.q.id); seen.push(y.q); it.push(Object.assign({ k: x.k, q: y.q.id, c }, y.h ? { h: 1 } : {}, { w: x.t }));
    };
    A.forEach(x => add(x, 'm')); B.forEach(x => add(x, 'f'));
    // two missed questions on one idea take one place: the next ones fill the round
    for (const x of draw(P0.filter(x => !A.includes(x) && mids.includes(x.a.mid)), n)) { if (it.length >= n) break; add(x, 'm'); }
    for (const x of F0) { if (it.length >= n) break; if (!B.includes(x) && mids.includes(x.a.mid)) add(x, 'f'); }
    return { d, t: Date.now(), u: Date.now(), i: 0, it: mix(it) };
  }
  const nameOf = (mid, f) => mid ? mid + (f ? '/' + f : '') : 'all';
  // the round of today for this page, if one was started
  function current(mid, f) { const r = ((X.S().wk) || {})[nameOf(mid, f)]; return r && r.d === today() && Array.isArray(r.it) && r.it.length ? r : null; }
  const open = r => !!r && r.i < r.it.length;
  function store(name, r) { const S = X.S(), K = S.wk = S.wk || {}; r.u = Date.now(); for (const k of Object.keys(K)) if (K[k].d !== r.d) delete K[k]; K[name] = r; X.save(); }

  /* ---------- an answer: it counts for its question everywhere on the site, then for the weak point ---------- */
  function note(x, q, p) {
    const S = X.S(), W = S.wp = S.wp || {}, ok = p === 1, d = today(), eve = mid => plus(exam(mid), -1);
    const live = points(q.mod).find(y => y.k === q.id && y.s < FIXED), me = x.c === 'm' ? points(q.mod).find(y => y.k === x.k) : null;
    if (q.cat === 'qf') { const [, key, code] = q.id.split(':'); X.quick.mark(key, code, ok); } else X.record(q.id, ok, p);
    const now = Date.now(), back = n => { const t = plus(d, n), e = eve(q.mod); return t > e && d < e ? e : t; };
    const put = (y, k) => { const s = ok ? Math.min(FIXED, (y ? y.s : 0) + 1) : 0; W[k] = { t: now, m: now, f: ok && y ? y.t : now, s, d: back(ok ? WAIT[Math.min(s, WAIT.length - 1)] : 1), u: ((y && y.u) || []).concat(q.id).slice(-4) }; };
    if (x.a) {   // again in the same round: the day of the weak point does not move
      if (x.k !== q.id && !(live && live.w)) { if (!ok || live) W[q.id] = { t: now, m: now, of: x.k }; }
      if (W[x.k]) { W[x.k].m = now; W[x.k].t = now; }
      return W[x.k];
    }
    if (x.c === 'm') {
      put(me, x.k);
      if (q.id !== x.k) { if (live) put(live, q.id); else if (!ok) W[q.id] = { t: now, m: now, of: x.k }; }
    } else if (!ok) put(null, q.id);
    return W[x.k];
  }
  // another question on the same idea, a few questions later
  function again(r, x, q) {
    if ((x.a || 0) >= 2) return;
    const used = new Set(r.it.map(y => y.q)), y = near(q).map(z => z[1]).find(z => !used.has(z.id));
    r.it.splice(Math.min(r.it.length, r.i + 3), 0, { k: x.k, q: (y || q).id, c: x.c, a: (x.a || 0) + 1, w: x.w });
  }

  /* ---------- the round on the screen ---------- */
  function stop() { if (STOP) { STOP(); STOP = null; } }
  const busy = () => !!STOP && !!$('#wkr');
  const btn = (id, t) => `<button class="evbtn pri" type="button" id="${id}"><span>${t}</span></button>`;
  const pips = (s, t) => `<span class="wk-p" role="img" aria-label="${t || `Right on ${s} of ${FIXED} days`}">${[0, 1, 2].map(i => `<i${i < s ? ' class="on"' : ''}></i>`).join('')}</span>`;
  function round(mid, f, r) {
    stop(); const name = nameOf(mid, f), app = $('#app'), esc = X.esc; let act = null, tog = null;
    const quit = () => { document.removeEventListener('keydown', key); document.body.classList.remove('qmode'); };
    STOP = quit; document.body.classList.add('qmode');
    const mains = () => r.it.filter(x => !x.a);
    function ask() {
      // a question taken off the site since: passed over
      while (open(r) && !all(at(r.it[r.i].q).mid).id[r.it[r.i].q]) r.it.splice(r.i, 1);
      if (!open(r)) return end();
      const x = r.it[r.i], q = all(at(x.q).mid).id[x.q], qf = q.cat === 'qf', M = X.DATA[q.mod], sb = M.subs.find(s => s.id === q.sub) || {}, perm = X.perm(q), S = X.S();
      const t = s => qf ? s : esc(s), n = mains().length, done = r.it.slice(0, r.i).filter(y => !y.a).length, me = x.c === 'm' && points(q.mod).find(y => y.k === x.k);
      let sel = [], shown = !x.h, told = false;
      const day = x.w ? `${X.fmtDay(x.w)} ${X.fmtDM(x.w)}` : '';
      const why = x.a ? 'Again: ' + (x.q === r.it.find(y => y.k === x.k && !y.a).q ? 'the one you missed' : 'same idea, another question')
        : x.c === 'f' ? `You knew it on ${day}. Still there?` : x.q === x.k ? `You missed it on ${day}` : `Close to one you missed on ${day}`;
      app.innerHTML = `<div class="evx prac wk-r" id="wkr" style="--cc:${X.tc(sb.color)}">
        <div class="wk-h"><button class="btn" type="button" id="wkx">Stop</button><span class="wk-b" role="img" aria-label="${done} of ${n} questions done"><i style="width:${100 * done / n}%"></i></span><span class="wk-n">${Math.min(n, done + (x.a ? 0 : 1))} / ${n}</span></div>
        <div class="qcard evc" id="wkq" tabindex="-1">
          <p class="wk-w"><span class="code">${esc(q.sc || q.ch)}</span><span>${why}</span>${me && !x.a ? pips(me.s) : ''}</p>
          ${q.case || q.td ? `<div class="case"><b>${esc(q.td || 'Clinical case')}</b> ${esc(q.case || '')}${(q.more || []).map(y => `<p>${esc(y.t)}</p>`).join('')}</div>` : ''}
          ${q.fig ? `<div class="fig"><img src="${esc(q.fig)}" alt="Picture of the question"></div>` : ''}
          <div class="stem">${qf ? q.q : X.stem(q.q)}</div>
          <div id="wko"></div><div id="wkhi"></div><div id="wkf" role="status"></div></div>
        <div class="nav evnav"><div class="in"><span class="wk-who">${qf ? '<span class="who ai s">AI</span>' : X.who(q)}</span><span class="sp"></span><span id="wkb"></span></div></div></div>`;
      const O = $('#wko'), B = $('#wkb'), go = (id, label, fn) => { B.innerHTML = btn(id, label); act = fn; $('#' + id).onclick = fn; };
      const opts = () => {
        O.innerHTML = `<p class="hint evsel">${told ? 'Correction' : 'Tick every option you think is right'}</p><ul class="opts" role="group" aria-label="The ${perm.length} options">${perm.map((o, d) => {
          const g = q.a.includes(o), was = sel.includes(d), c = told ? (g ? was ? 'ok' : 'miss' : was ? 'bad' : 'no') : was ? 'sel' : '';
          return `<li class="opt ${c}" data-o="${d}" role="checkbox" tabindex="${told ? -1 : 0}" aria-checked="${was}"${told ? ' aria-disabled="true"' : ''}><span class="cb" aria-hidden="true"></span><span class="ot">${t(q.o[o])}${told && q.w && (g !== was) ? `<small>${X.tokens(q.w[o], perm)}</small>` : ''}</span>${told && (g || was) ? `<span class="mk ${g ? 'ok' : 'bad'}" aria-label="${g ? 'right answer' : 'wrong'}">${g ? '✓' : '✗'}</span>` : ''}</li>`; }).join('')}</ul>`;
        if (!told) $$('.opt', O).forEach(li => { li.onclick = () => tog(+li.dataset.o); li.onkeydown = e => { if (e.key === ' ') { e.preventDefault(); tog(+li.dataset.o); } }; });
      };
      tog = d => { if (told || !shown || d >= perm.length) return; sel = sel.includes(d) ? sel.filter(y => y !== d) : sel.concat(d); const li = $(`.opt[data-o="${d}"]`, O), on = sel.includes(d); li.classList.toggle('sel', on); li.setAttribute('aria-checked', on); };
      const F = window.EFM2FLAG;
      const check = () => {
        if (told) return; if (!sel.length) { X.toast('Tick at least one option. No idea? Tick your best guess.'); return; }
        told = true; const p = X.points(q, perm, sel), ok = p === 1, w = note(x, q, p); x.r = p;
        if (!ok) again(r, x, q); r.i++; store(name, r);
        opts(); $('#wkr').classList.add('done'); $('#wkhi').innerHTML = '';
        const fixed = ok && !x.a && x.c === 'm' && w && w.s >= FIXED;
        const more = x.a ? '' : ok ? x.c !== 'm' ? 'Back in memory.' : fixed ? 'Right on 3 different days: fixed.' : `It comes back ${w.d === plus(today(), 1) ? 'tomorrow' : 'on ' + X.fmtDay(Date.parse(w.d + 'T12:00:00Z'))}.` : 'It comes back in this round, then tomorrow.';
        $('#wkf').innerHTML = `<div class="verdict ${ok ? 'ok' : p ? 'half' : 'bad'}"><span class="vi" aria-hidden="true">${ok ? '✓' : p ? '½' : '✗'}</span><div><b>${ok ? 'Right' : p ? 'Half: one right option missing' : 'Not this time'}</b><span>${more}</span></div>${!x.a && x.c === 'm' ? pips(w.s) : ''}</div>
          ${WHY.box(q.id)}
          ${ok ? '' : `<div id="wks" data-wyc${WHY.shut(q.id) ? ' hidden' : ''}></div>`}
          ${q.e ? `<div class="expl" data-wyc${WHY.shut(q.id) ? ' hidden' : ''}><p>${qf ? q.e : X.tokens(X.cap(q.e), perm)}</p>${qf ? X.quick.source(q.id.split(':')[1], q.sl) : ''}</div>` : ''}<div class="fl-at">${qf ? F.btn(q.id, { m: q.mod, c: q.sc || q.ch, q: F.plain(q.q), a: F.plain(q.o[0]), k: 'Quick fire', h: `#/quick/${q.mod}/${q.sub}-${encodeURIComponent(q.sc || q.ch)}` }) : F.bank(q)}</div>`;
        WHY.bind($('#wkf'), () => { });
        go('wkn', open(r) ? 'Next' : 'Finish', ask);
        $('#wkn').focus({ preventScroll: true });
        const v = $('#wkf').getBoundingClientRect(), low = innerHeight - 90; if (v.top > low - 220) scrollBy({ top: v.top - Math.max(90, low - 420), behavior: 'smooth' });
        if (!ok) passage(q).catch(() => null).then(s => {
          const el = $('#wks'); if (!el || !el.isConnected || !s) return;
          const code = s.d.code, url = `${X.subLink(q.mod, q.sub)}/summary/${encodeURIComponent(code)}`;
          if (!s.sec) { el.innerHTML = `<p class="wk-sl"><a href="${url}" target="_blank" rel="noopener">Open the summary of ${esc(code)}</a></p>`; return; }
          el.innerHTML = `<section class="wk-s sum" style="--ac:${X.tc(sb.color)}"><p class="wk-st"><b>In your summary</b><span>${esc(code)}, ${s.sec.title}</span></p><div class="wk-sb">${s.html}</div>
            <p class="wk-sl"><button class="btn" type="button" aria-expanded="false">Show the whole section</button><a href="${url}" target="_blank" rel="noopener">Open the summary</a></p></section>`;
          $('button', el).onclick = e => { const b = $('.wk-sb', el), o = e.currentTarget.getAttribute('aria-expanded') !== 'true'; e.currentTarget.setAttribute('aria-expanded', o); e.currentTarget.textContent = o ? 'Show only these lines' : 'Show the whole section'; b.innerHTML = o ? (s.sec.key ? `<p class="key">${s.sec.key}</p>` : '') + `<div class="body">${s.sec.body}</div>` : s.html; };
        });
      };
      const show = () => { shown = true; opts(); $('#wkhi').innerHTML = WHY.hint(q.id); WHY.bind($('#wkhi'), () => { }); go('wkc', 'Check', check); };
      if (shown) show(); else { O.innerHTML = '<p class="wk-m"><b>Say the answer in your head first.</b><span>Then open the options and tick it.</span></p>'; go('wkv', 'Show the options', show); }
      $('#wkx').onclick = () => { stop(); view(mid, f); };
      $('#wkq').focus({ preventScroll: true }); scrollTo(0, 0);
      if (open(r)) passage(q).catch(() => null);   // the summary is ready when the answer comes
    }
    function key(e) {
      if (!$('#wkr')) return quit(); if (e.ctrlKey || e.metaKey || e.altKey || /^(?:BUTTON|A|INPUT|SELECT)$/.test(e.target.tagName) && e.key === 'Enter') return;
      const d = '1234'.indexOf(e.key) >= 0 ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase());
      if (e.key.length === 1 && d >= 0) { e.preventDefault(); if (tog) tog(d); } else if (WHY.key($('#wkr'), e.key.toLowerCase())) e.preventDefault(); else if (e.key === 'Enter' && act) { e.preventDefault(); act(); }
    }
    document.addEventListener('keydown', key);
    function end() {
      stop(); const L = mains(), ok = L.filter(x => x.r === 1).length, W = X.S().wp || {}, fx = L.filter(x => x.c === 'm' && x.r === 1 && (W[x.k] || {}).s >= FIXED).length, c = count(mid, f);
      const bad = L.filter(x => x.r !== 1), more = c.due + c.fade;
      app.innerHTML = `<div class="wk-e" tabindex="-1"><p class="wk-sc"><b>${ok} / ${L.length}</b><span>${fx ? many(fx, 'weak point') + ' fixed' : bad.length ? many(bad.length, 'idea') + ' to see again tomorrow' : 'Nothing missed'}</span></p>
        ${bad.length ? `<h2 class="sec">What you missed</h2><ul class="wk-l">${bad.map(x => { const q = all(at(x.q).mid).id[x.q]; if (!q) return ''; const h = q.cat === 'qf', s = q.sc || X.chSums(q.mod, q.sub, q.ch)[0]; return `<li><span class="code">${esc(q.sc || q.ch)}</span><div><p>${h ? q.q : esc(q.q)}</p><b>${q.a.map(i => h ? q.o[i] : esc(q.o[i])).join(' · ')}</b></div>${s ? `<a href="${X.subLink(q.mod, q.sub)}/summary/${encodeURIComponent(s)}">Summary</a>` : ''}</li>`; }).join('')}</ul>` : ''}
        <p class="wk-a">${more ? `<button class="btn go" type="button" id="wkm">Another ${Math.min(P.n, more)}</button>` : ''}<button class="btn" type="button" id="wkk">Back to my weak points</button></p></div>`;
      scrollTo(0, 0); $('.wk-e').focus({ preventScroll: true });
      $('#wkk').onclick = () => view(mid, f); if (more) $('#wkm').onclick = () => begin(mid, f, true);
    }
    ask();
  }
  // start, or go on where it stopped (on this device or another one)
  function begin(mid, f, fresh) {
    const tok = location.hash, app = $('#app'), r = fresh ? null : current(mid, f), name = nameOf(mid, f);
    app.innerHTML = X.LOAD.html('Getting your questions');
    const p = open(r) ? load([...new Set(r.it.map(x => at(x.q)).filter(Boolean).map(a => a.mid))]).then(() => r) : build(mid, f, P.n);
    X.LOAD.wait(p).then(R => { if (location.hash !== tok) return; if (!R.it.length) { X.toast('Nothing to ask for now.'); return view(mid, f); } if (R !== r) store(name, R); round(mid, f, R); })
      .catch(() => { if (location.hash !== tok) return; app.innerHTML = '<div class="soonbox"><div><b>The questions did not load.</b><p>Check your connection, then try again.</p><p><button class="btn go" type="button">Try again</button></p></div></div>'; $('.btn', app).onclick = () => begin(mid, f, fresh); });
  }

  /* ---------- the page ---------- */
  const mins = n => Math.max(1, Math.round(n * MIN / 60));
  function view(mid, f) {
    stop(); if (mid && !X.DATA[mid]) mid = f = '';
    if (AUTO) { AUTO = false; return begin(mid, f); }
    const esc = X.esc, mm = mid ? X.modMeta(mid) : null, [sid, cid] = split(f), M = mid && X.DATA[mid], sb = M && M.subs.find(s => s.id === sid);
    const url = '#/weak' + (mid ? '/' + mid + (f ? '/' + f : '') : '');
    X.setNav('home'); X.crumbs([['My weak points', '#/weak']].concat(mid ? [[mm.short, '#/weak/' + mid]] : [], sb ? [[cid || sb.title, url]] : []));
    const c = count(mid, f), r = current(mid, f), n = Math.min(P.n, c.due + c.fade), L = points(mid, f), live = X.MODS.filter(m => X.DATA[m.id] && !over(m.id)), ld = lead();
    const by = new Map(); L.filter(x => x.s < FIXED && x.a.cid).forEach(x => { const k = `${x.a.mid}|${x.a.sid}|${x.a.cid}`, o = by.get(k) || { a: x.a, n: 0, w: 0 }; o.n++; if (x.s) o.w++; by.set(k, o); });
    const chs = [...by.values()].sort((a, b) => b.n - a.n || a.a.cid.localeCompare(b.a.cid, 'en', { numeric: true }));
    const left = open(r) ? r.it.length - r.i : 0, ended = r && !open(r), tm = L.filter(x => x.s < FIXED && x.d > today()).length;
    const card = left ? `<p class="wk-g"><b>${left}</b><span>left in today's round</span></p>` : n ? `<p class="wk-g"><b>${n}</b><span>${ended ? 'more ready today' : 'questions for today'}, about ${mins(n)} min</span></p>`
      : `<p class="wk-g"><b>0</b><span>${tm ? `to do now. ${many(tm, 'weak point')} will come back in the next days` : 'nothing to correct yet'}</span></p>`;
    const seg = `<div class="wk-set"><span id="wk-n">Questions</span><div class="seg" role="group" aria-labelledby="wk-n">${NS.map(x => `<button type="button" data-n="${x}" class="${x === P.n ? 'on' : ''}" aria-pressed="${x === P.n}">${x}</button>`).join('')}</div></div>`;
    $('#app').innerHTML = `<header class="phead" style="--mc:${mm ? X.tc((sb || mm).color || mm.color) : 'var(--pri)'}">${mm ? `<p class="when">${esc(mm.title)}${sb ? ' · ' + esc(sb.title) : ''}</p>` : ''}<h1>${cid ? `<span class="code">${esc(cid)}</span> ` : ''}My weak points</h1><p>What you miss comes back on 3 different days, with other questions on the same idea.</p></header>
      <section class="wk-go">${card}
        <div class="wk-o">${seg}${mid || live.length < 2 ? '' : `<div class="wk-set"><label for="wkl">Most questions from</label><select id="wkl"><option value="">The next exam</option>${live.map(m => `<option value="${m.id}"${m.id === ld ? ' selected' : ''}>${esc(m.short)}</option>`).join('')}</select></div>`}</div>
        ${left || n ? `<button class="btn go" type="button" id="wkgo">${left ? 'Continue' : 'Start'}</button>` : `<a class="btn go" href="#/quick${mid ? '/' + mid + (f ? '/' + f : '') : ''}">Do a Quick fire round</a>`}</section>
      ${c.all + c.ok ? `<dl class="wk-k"><div><dt>To correct</dt><dd>${c.fix}</dd></div><div><dt>On the way</dt><dd>${c.way}</dd></div><div><dt>Fixed</dt><dd>${c.ok}</dd></div></dl>` : ''}
      ${!f && live.length > 1 ? `<nav class="qf-subs" aria-label="Modules"><a href="#/weak"${mid ? '' : ' class="on" aria-current="true"'} style="--cc:var(--pri)">All</a>${live.map(m => `<a href="#/weak/${m.id}"${m.id === mid ? ' class="on" aria-current="true"' : ''} style="--cc:${X.tc(m.color)}">${esc(m.short)}</a>`).join('')}</nav>` : ''}
      ${chs.length && !cid ? `<h2 class="sec wk-h2">Chapters with the most weak points</h2><ul class="wk-c">${chs.map((o, i) => { const D = X.DATA[o.a.mid], s = D.subs.find(y => y.id === o.a.sid) || {}, ch = D.chapters.find(y => y.id === o.a.cid) || { t: '' }, k = X.chSums(o.a.mid, o.a.sid, o.a.cid)[0];
        return `<li${i > 7 ? ' hidden' : ''} style="--cc:${X.tc(s.color || X.modMeta(o.a.mid).color)}"><span class="code">${esc(o.a.cid)}</span><p><b>${esc(ch.t)}</b><small>${mid ? '' : esc(X.modMeta(o.a.mid).short) + ', '}${many(o.n, 'weak point')}${o.w ? `, ${o.w} on the way` : ''}</small></p><span class="wk-d">${k ? `<a class="btn" href="${X.subLink(o.a.mid, o.a.sid)}/summary/${encodeURIComponent(k)}">Summary</a>` : ''}<a class="btn" href="#/weak/${o.a.mid}/${o.a.sid}-${encodeURIComponent(o.a.cid)}" data-wkgo>Train</a></span></li>`; }).join('')}</ul>
        ${chs.length > 8 ? `<button class="btn" type="button" id="wkall">Show all ${chs.length} chapters</button>` : ''}` : ''}`;
    const app = $('#app');
    if ($('#wkgo')) $('#wkgo').onclick = () => begin(mid, f, ended);
    $$('[data-n]', app).forEach(b => b.onclick = () => { P.n = +b.dataset.n; keep(); view(mid, f); const y = $(`[data-n="${P.n}"]`); if (y) y.focus({ preventScroll: true }); });
    if ($('#wkl')) $('#wkl').onchange = e => { X.S().wf = { m: e.target.value, t: Date.now() }; X.save(); };
    if ($('#wkall')) $('#wkall').onclick = e => { $$('.wk-c li', app).forEach(l => { l.hidden = false; }); e.currentTarget.remove(); };
  }
  // a link with data-wkgo starts the round at once
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[data-wkgo]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; AUTO = true; if (a.getAttribute('href') === location.hash) { e.preventDefault(); view(...location.hash.split('/').slice(2).map(decodeURIComponent)); } }, true);

  /* ---------- the home page: one line ---------- */
  function homeCard() {
    const r = current(), c = count(), n = Math.min(P.n, c.due + c.fade); if (!c.all && c.fade < 5) return '';
    const L = r ? r.it.filter(x => !x.a) : [], body = open(r) ? ['Weak points, started', `${L.filter(x => x.r != null).length} of ${L.length} done`, 'Continue'] : r ? ['Weak points, done for today', `${L.filter(x => x.r === 1).length} of ${L.length} right`, ''] : n ? ['Your weak points', `${many(n, 'question')}, about ${mins(n)} min`, 'Start'] : null;
    if (!body) return '';
    return `<a class="wk-hm" href="#/weak"${body[2] ? ' data-wkgo' : ''}>${X.ic('weak')}<span><b>${body[0]}</b><span>${body[1]}</span></span>${body[2] ? `<em class="btn go">${body[2]}</em>` : ''}</a>`;
  }

  /* ---------- two devices, a reset ---------- */
  function merge(S, c) {
    if (c.wp && typeof c.wp === 'object') { const L = S.wp = S.wp || {}; for (const [k, r] of Object.entries(c.wp)) if (r && (!L[k] || (r.t || 0) > (L[k].t || 0))) L[k] = r; }
    if (c.wk && typeof c.wk === 'object') { const L = S.wk = S.wk || {}; for (const [k, r] of Object.entries(c.wk)) if (r && Array.isArray(r.it) && (!L[k] || r.d > L[k].d || (r.d === L[k].d && (r.u || 0) > (L[k].u || 0)))) L[k] = r; }
    if (c.wf && (!S.wf || (c.wf.t || 0) > (S.wf.t || 0))) S.wf = c.wf;
  }
  function drop(o, r0) { for (const [f, g] of [['wp', 't'], ['wk', 'u']]) if (o[f] && typeof o[f] === 'object') for (const [k, r] of Object.entries(o[f])) if (!r || (r[g] || 0) < r0) delete o[f][k]; }

  return { init(x) { X = x; }, view, stop, busy, count, homeCard, merge, drop, _t: { off: q => X.skip(q.mod).includes(q.ch), points, fading, near, passage, build, load, all, alone, share } };
})();
