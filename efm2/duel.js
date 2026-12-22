/* EFM2 · "Duel with a friend" (#/duel), asked by SAM on 22 Dec 2026: the same 20 questions for each person, one attempt, then
   the scores side by side and the questions to explain to each other.

   Everything travels in the link, so a duel needs nothing on the server: efm2/?duel=<code>, where the code holds the module, the
   questions (a 6-letter hash of each id) and, for each person who has played, a first name, the options ticked and the time used.
   A person who opens a link takes in the results it holds; after playing, the link they send back holds both.
   When the Firestore rules allow it (duels/<id>/p/<uid>, see onlRules in app.js), each result is also left there, and the
   friends see it without sending the link back. When they do not, that part stays quiet and the links do the work.

   S.du[id] = { t: made or received, m: module, w: part of the module or 'all', by: name of the person who made it, h: [question hashes],
     p: { key: { n: first name, a: options ticked (one hex digit per question: bit 0 = first option of the data file, 0 = blank), s: seconds, t } },
     up: 1 once my result is on the server, sn: how many results I have seen } */
window.EFM2DUEL = (() => {
  let X = null;                                     // helpers of app.js
  const N = 20, KEEP = 40, MAXP = 8;
  const U = { mod: null, part: 'all', kind: 'mix' };  // the choices of the "new duel" form, kept while the site is open
  const SRV = { st: '', wait: 0, asked: false };     // results on the server: '' not known yet, 'ok', 'no' (rules not published)
  const $ = s => document.querySelector(s);
  const all = () => { const S = X.S(); if (!S.du || typeof S.du !== 'object') S.du = {}; return S.du; };
  const rec = id => { const r = all()[id]; return r && Array.isArray(r.h) && r.p ? r : null; };

  /* ---------- small tools ---------- */
  function fnv(t, seed) { let h = (seed || 0x811c9dc5) >>> 0; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d) >>> 0; h ^= h >>> 13; return h >>> 0; }
  const h6 = t => (fnv(t) % 2176782336).toString(36).padStart(6, '0');
  const newId = () => { const a = new Uint32Array(8); crypto.getRandomValues(a); return [...a].map(x => (x % 36).toString(36)).join(''); };
  const hex = t => [...new TextEncoder().encode(t)].map(b => b.toString(16).padStart(2, '0')).join('');
  const unhex = t => { try { return new TextDecoder().decode(new Uint8Array((t.match(/../g) || []).map(x => parseInt(x, 16)))); } catch (e) { return ''; } };
  const name = t => [...String(t || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim()].slice(0, 18).join('').trim();
  // "Lina K.": enough for friends to know each other, never the whole name or the e-mail
  const myName = () => { const w = String((X.user() || {}).name || '').split(/\s+/).filter(x => /^\p{L}/u.test(x)); return name(w.length > 1 ? w[0] + ' ' + [...w[w.length - 1]][0].toUpperCase() + '.' : w[0] || '') || 'A friend'; };
  const myKey = () => h6('p' + ((X.user() || {}).uid || X.devId()));
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
  const minutes = n => Math.round(n * 1.2);       // the pace of the finals: 50 questions in 60 minutes

  /* ---------- the questions ---------- */
  const _map = {};
  const bank = mid => { const m = X.DATA[mid]; return m ? m.q.concat(m.gq, m.cq) : []; };
  function qOf(mid, h) {
    const l = bank(mid); let c = _map[mid];
    if (!c || c.n !== l.length) { c = _map[mid] = { n: l.length, by: {} }; for (const q of l) c.by[h6(q.id)] = q; }
    return c.by[h] || null;
  }
  // the questions of a duel still on the site: [question, its place in the results]
  const qsOf = r => r.h.map((h, k) => [qOf(r.m, h), k]).filter(x => x[0]);
  // the same order of the options for everyone, so that friends can say "B" to each other
  function order(id, qid, base) {
    let s = fnv(id + qid) || 1; const a = base.slice(), rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const FIN = () => window.EFM2_FINALS;
  // questions with a doubtful key stay out: a duel must not be lost on one of them
  const fair = q => q.o.length <= 4 && q.ks !== 'warn' && FIN().usable(q);
  const parts = mid => FIN().CFG[mid] || [];
  const inPart = (mid, w) => { const s = new Set(parts(mid).filter(p => w === 'all' || p.id === w).flatMap(p => Object.keys(p.ch))); return q => s.has(q.ch); };
  const profOk = (mid, w) => bank(mid).filter(inPart(mid, w)).filter(q => fair(q) && FIN().isProf(q)).length >= N * 2;
  function draw(mid, w, kind) {
    const l = bank(mid).filter(fair), o = { n: N, part: w === 'all' ? null : w }, prof = l.filter(FIN().isProf);
    let ids = FIN().draw(mid, kind === 'prof' ? prof : l, Object.assign({ avoid: X.today(l) }, o)).ids;
    if (ids.length < N) ids = ids.concat(FIN().draw(mid, l, Object.assign({ avoid: new Set(ids) }, o)).ids.slice(0, N - ids.length));
    return ids.slice(0, N);
  }

  /* ---------- the code of a link: letters, digits and dashes only, so that no messaging app cuts or changes it ---------- */
  function code(id) {
    const r = rec(id), k = myKey();
    const ps = Object.entries(r.p).sort((a, b) => (b[0] === k) - (a[0] === k) || (a[1].t || 0) - (b[1].t || 0)).slice(0, MAXP);
    const c = [id, r.m, r.w, hex(r.by) || '0', r.h.join('')].concat(ps.flatMap(([key, p]) => [key, p.a, Math.round(p.s).toString(36), hex(p.n) || '0'])).join('-');
    return c + '-' + h6(c).slice(1);
  }
  const MASK = /^[0-9a-f]+$/;
  function decode(t) {
    t = String(t || '').toLowerCase(); const cut = t.lastIndexOf('-'), body = t.slice(0, cut), f = body.split('-');
    if (cut < 0 || h6(body).slice(1) !== t.slice(cut + 1)) return null;
    const [id, m, w, by, hs] = f, n = (hs || '').length / 6;
    if (!/^[a-z0-9]{8}$/.test(id) || !X.DATA[m] || (w !== 'all' && !parts(m).some(p => p.id === w)) || !/^([a-z0-9]{6})+$/.test(hs || '') || n > 60 || (f.length - 5) % 4) return null;
    const p = {};
    for (let i = 5; i < f.length && i < 5 + 4 * MAXP; i += 4) { const y = clean({ n: unhex(f[i + 3]), a: f[i + 1], s: parseInt(f[i + 2], 36), t: 0 }, n); if (y && /^[a-z0-9]{6}$/.test(f[i])) p[f[i]] = y; }
    return { id, r: { t: Date.now(), m, w, by: name(unhex(by)), h: hs.match(/.{6}/g), p } };
  }
  // a result written by someone else (link or server): only what a result can be
  function clean(p, n) {
    if (!p || typeof p.a !== 'string' || p.a.length !== n || !MASK.test(p.a)) return null;
    const s = +p.s, t = +p.t; return { n: name(p.n) || 'A friend', a: p.a, s: isFinite(s) && s >= 0 && s < 1e5 ? Math.round(s) : 0, t: isFinite(t) && t > 0 ? t : 0 };
  }
  // the first attempt of a person is the one that counts
  function join(r, ps) {
    let more = 0;
    for (const [k, p] of Object.entries(ps || {})) { const l = r.p[k]; if (!l) { if (Object.keys(r.p).length >= 30) continue; r.p[k] = p; more++; } else if (p.t && (!l.t || p.t < l.t)) r.p[k] = p; }
    return more;
  }
  function prune() { const D = all(), l = Object.entries(D).sort((a, b) => (b[1].t || 0) - (a[1].t || 0)); for (const [id] of l.slice(KEEP)) delete D[id]; }
  // two copies of my duels (this device and my account)
  function merge(L, C) {
    for (const [id, c] of Object.entries(C || {})) {
      if (!c || !Array.isArray(c.h) || !c.p) continue;
      const l = L[id]; if (!l || !l.p) { L[id] = c; continue; }
      join(l, c.p); l.t = Math.min(l.t || c.t, c.t || l.t); if (c.up) l.up = 1; l.sn = Math.max(l.sn || 0, c.sn || 0);
    }
  }

  /* ---------- scores ---------- */
  const picks = d => [0, 1, 2, 3].filter(b => d >> b & 1);
  const pts = (q, p, k) => { const o = picks(parseInt(p.a[k], 16)).filter(x => x < q.o.length); return o.length ? X.points(q, q.o.map((_, i) => i), o) : null; };
  function table(r) {
    const qs = qsOf(r), me = myKey();
    const l = Object.entries(r.p).map(([k, p]) => { const v = qs.map(([q, i]) => pts(q, p, i)); return { k, me: k === me, n: k === me ? 'You' : p.n, s: p.s, v, p: v.reduce((a, x) => a + (x || 0), 0) }; });
    l.sort((a, b) => b.p - a.p || a.s - b.s || (b.me - a.me)); l.n = qs.length; return l;
  }
  const same = (a, b) => a.p === b.p && a.s === b.s;
  const place = (l, i) => { while (i && same(l[i], l[i - 1])) i--; return i + 1; };
  const nth = n => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
  // the result in one sentence, and how it feels: w won, l lost, d draw
  function verdict(l) {
    const i = l.findIndex(x => x.me), me = l[i]; if (!me || l.length < 2) return ['', ''];
    if (l.length > 2) { const p = place(l, i); return [p === 1 ? `You are first of ${l.length}` : `You are ${nth(p)} of ${l.length}`, p === 1 ? 'w' : 'l']; }
    const o = l[1 - i], d = me.p - o.p, df = `${X.fp(Math.abs(d))} point${Math.abs(d) > 1 ? 's' : ''}`;
    if (d) return d > 0 ? [`You win by ${df}`, 'w'] : [`${o.n} wins by ${df}`, 'l'];
    if (me.s === o.s) return ['A perfect draw', 'd'];
    return me.s < o.s ? [`Same points, you were faster: you win`, 'w'] : [`Same points, ${o.n} was faster and wins`, 'l'];
  }
  const what = r => { const mm = X.modMeta(r.m), p = parts(r.m).find(x => x.id === r.w); return p ? `${mm.short} · ${p.t}` : mm.title; };

  /* ---------- results on the server, when its rules allow it ---------- */
  const account = () => { const A = window.EFM2Account, u = X.user(); return u && u.uid && A && A.duelPut && Date.now() > SRV.wait ? A : null; };
  const refused = e => { if (/permission/i.test((e && e.code) || '')) { SRV.st = 'no'; SRV.wait = Date.now() + 600000; } };
  function put(id) {
    const A = account(), r = rec(id), me = r && r.p[myKey()]; if (!A || !me || r.up) return Promise.resolve();
    return A.duelPut(id, X.user().uid, { n: me.n, a: me.a, s: me.s, t: me.t || Date.now() }).then(() => { SRV.st = 'ok'; r.up = 1; X.save(); }, refused);
  }
  // true when a result that was not here has arrived
  function pull(id) {
    const A = account(), r = rec(id); if (!A || !r) return Promise.resolve(false);
    return A.duelGet(id).then(l => {
      SRV.st = 'ok'; const ps = {};
      for (const x of l) { const p = clean(x, r.h.length); if (p) ps[h6('p' + x.uid)] = p; }
      const more = join(r, ps); if (more) X.save(); return more > 0;
    }).catch(e => { refused(e); return false; });
  }

  /* ---------- playing ---------- */
  function play(id) {
    const r = rec(id), s = X.sess(); if (!r) return;
    if (s && s.du === id && !s.done) { location.hash = '#/q'; return; }
    if (r.p[myKey()]) return;
    const ids = qsOf(r).map(x => x[0].id); if (!ids.length) return;
    X.start(r.m, ids, 'exam', 'Exam · Duel · ' + what(r), minutes(ids.length), '#/duel/' + id, true, null, { du: id });
  }
  // the end of the exam (app.js, submitExam): my result is kept, then sent
  function done(s) {
    const r = rec(s.du), k = myKey(); if (!r || r.p[k]) return;
    const at = {}; s.ids.forEach(id => { at[h6(id)] = (s.sel[id] || []).reduce((m, d) => m | 1 << s.perm[id][d], 0); });
    r.p[k] = { n: myName(), a: r.h.map(h => (at[h] || 0).toString(16)).join(''), s: Math.max(1, Math.round((s.end - s.start) / 1000)), t: Date.now() };
    put(s.du).then(() => { if (X.sess() === s && $('#du-res')) $('#du-res').outerHTML = result(s.du); bindSend($('#du-res'), s.du); });
  }
  function review(id, k) {
    const r = rec(id), me = r.p[myKey()], qs = qsOf(r), perm = {}, sel = {};
    for (const [q, i] of qs) { perm[q.id] = X.perm(q, id); sel[q.id] = picks(parseInt(me.a[i], 16)).map(o => perm[q.id].indexOf(o)).filter(d => d >= 0); }
    X.review({ mod: r.m, ids: qs.map(x => x[0].id), perm, sel, title: 'Duel · ' + what(r), back: '#/duel/' + id, start: me.t, du: id }, k);
  }
  // in the correction of a question: what the others ticked
  function pickLine(id, q, perm) {
    const r = rec(id); if (!r) return ''; const k = r.h.indexOf(h6(q.id)), me = myKey(); if (k < 0 || !r.p[me]) return '';
    const l = Object.entries(r.p).filter(x => x[0] !== me).map(([, p]) => { const v = pts(q, p, k), o = picks(parseInt(p.a[k], 16)).map(x => perm.indexOf(x)).filter(d => d >= 0).sort().map(d => 'ABCD'[d]);
      return `<li class="${cls(v)}"><b>${X.esc(p.n)}</b> ${o.length ? 'ticked ' + o.join(' ') : 'left it blank'}<em>${v ? X.fp(v) : 0} point${v > 1 ? 's' : ''}</em></li>`; });
    return l.length ? `<ul class="du-pick" aria-label="The answers of your friends">${l.join('')}</ul>` : '';
  }

  /* ---------- sending the link ---------- */
  const link = id => location.href.split(/[?#]/)[0] + '?duel=' + code(id);
  function words(id) {
    const r = rec(id), n = r.h.length, mine = r.p[myKey()], others = Object.keys(r.p).length - (mine ? 1 : 0);
    return mine && others ? `I played our duel, ${what(r)}. Open this to see the scores:` : `I challenge you to a duel: ${n} questions of ${what(r)}, ${minutes(n)} minutes. The same questions for both of us. Play here:`;
  }
  const phone = () => !!navigator.share && matchMedia('(pointer:coarse)').matches;
  const send = (id, main) => `<div class="du-send"><button type="button" class="btn${main ? ' go' : ''}" data-dus="${id}">${X.ic(phone() ? 'share' : 'whatsapp')}<span>${phone() ? 'Send the link' : 'Send on WhatsApp'}</span></button><button type="button" class="btn" data-duc="${id}">${X.ic('copy')}<span>Copy the link</span></button></div>`;
  function bindSend(root, id) {
    if (!root) return;
    root.querySelectorAll('[data-dus]').forEach(b => b.onclick = () => {
      if (phone()) return void navigator.share({ text: words(id), url: link(id) }).catch(() => { });
      window.open('https://wa.me/?text=' + encodeURIComponent(words(id) + ' ' + link(id)), '_blank', 'noopener');
    });
    root.querySelectorAll('[data-duc]').forEach(b => b.onclick = () => {
      const u = words(id) + ' ' + link(id);
      (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => X.toast('Link copied. Paste it in a message to your friend.'), () => prompt('Copy this link:', link(id)));
    });
  }

  /* ---------- the pages ---------- */
  const cls = v => v === null ? 'blank' : v === 1 ? 'ok' : v ? 'half' : 'bad';
  const SAY = { ok: 'right', half: 'half a point', bad: 'wrong', blank: 'blank' };
  const strip = v => `<span class="du-strip" role="img" aria-label="${v.filter(x => x === 1).length} right, ${v.filter(x => x === .5).length} half, ${v.filter(x => !x).length} missed">${v.map((x, k) => `<i class="${x === null ? 'du-0' : cls(x)}" title="Question ${k + 1}: ${SAY[cls(x)]}"></i>`).join('')}</span>`;
  const board = l => `<ol class="du-board">${l.map((x, i) => `<li class="${x.me ? 'mine' : ''}"><span class="du-rk">${place(l, i)}</span><b>${X.esc(x.n)}</b><span class="du-tm">${mmss(x.s)}</span><strong>${X.fp(x.p)}<small> / ${l.n}</small></strong>${strip(x.v)}</li>`).join('')}</ol>`;
  // the box at the end of the exam (app.js, examResult)
  function result(id) {
    const r = rec(id); if (!r || !r.p[myKey()]) return '';
    const l = table(r), [v, w] = verdict(l);
    return `<section class="evcard du-res ${w}" id="du-res"><h3 class="evhd"><span class="evic">${X.ic('duel')}</span>${v ? X.esc(v) : 'Your duel'}</h3>
      ${l.length > 1 ? board(l) : ''}<p>${l.length > 1 ? (SRV.st === 'ok' && r.up ? 'Your friend can see your result on the page of the duel.' : 'Send your result, so that your friend sees it too.') : 'Now send the duel to your friend. Your score stays hidden until they have played.'}</p>
      ${send(id, true)}<p><a href="#/duel/${id}">${l.length > 1 ? 'Compare question by question' : 'Open the page of the duel'}</a></p></section>`;
  }

  let _poll = null;
  function view(a) {
    clearInterval(_poll); X.setNav('');
    if (!a) return listView();
    if (a.includes('-')) return take(a);
    const r = rec(a); if (!r) return lost('This duel is not on this device. Open the link your friend sent you again.');
    page(a); put(a).then(() => pull(a)).then(more => { if (at(a)) page(a, more); });
    // a friend playing at the same time: the result comes in by itself
    let n = 0; _poll = setInterval(() => {
      if (!at(a) || ++n > 60) return clearInterval(_poll);
      if (document.visibilityState === 'visible') pull(a).then(more => { if (more && at(a)) page(a, true); });
    }, 20000);
  }
  const at = id => location.hash === '#/duel/' + id;
  const bare = h => history.replaceState(null, '', location.pathname + h);
  function lost(t) { X.crumbs([['Duel with a friend', '#/duel']]); $('#app').innerHTML = `<header class="phead"><h1>Duel with a friend</h1></header><p class="du-lost">${t}</p><p><a class="btn go" href="#/duel">Make a new duel</a></p>`; }
  // a link that was opened: its duel and its results join mine, and the address becomes short
  function take(c) {
    const d = decode(c); if (!d) { bare('#/duel/x'); return lost('This link is not complete. Ask your friend to send it again, and open it with one tap instead of copying a part of it.'); }
    if (!d.r.h.some(h => qOf(d.r.m, h)) || (!X.extraOk(d.r.m) && d.r.h.some(h => !qOf(d.r.m, h)))) return lost('The questions did not load. Check your connection, then open the link again.');
    const D = all(), l = rec(d.id); if (l) join(l, d.r.p); else D[d.id] = d.r;
    prune(); X.save(); bare('#/duel/' + d.id); X.route();
  }
  const talk = (r, l) => {
    const me = l.find(x => x.me), oth = l.filter(x => !x.me), qs = qsOf(r), g = [[], [], []];
    qs.forEach(([q], k) => { const ok = oth.filter(x => x.v[k] === 1), no = oth.filter(x => x.v[k] !== 1);
      if (me.v[k] !== 1 && ok.length) g[0].push([q, k, ok]); else if (me.v[k] !== 1) g[1].push([q, k, []]); else if (no.length) g[2].push([q, k, no]); });
    const one = oth.length === 1 ? X.esc(oth[0].n) : null, T = [one ? `${one} got these, you did not` : 'Others got these, you did not', one ? 'You both missed these' : 'Everyone missed these', one ? `You got these, ${one} did not` : 'You got these, others did not'];
    const S = ['Ask how they knew.', 'Open the course on these first.', 'You can explain them.'];
    const both = qs.length - g[0].length - g[1].length - g[2].length;
    return `<h2 class="sec">Question by question</h2>${g.map((x, i) => x.length ? `<h3 class="du-h">${T[i]} <small>${x.length}</small></h3><p class="small">${S[i]}</p><ul class="endlist du-l" role="group">${x.map(([q, k, who]) => `<li data-duk="${k}" tabindex="0" role="button" class="${cls(me.v[k])}"><span class="code">${k + 1}</span><span class="t">${X.esc(q.q)}</span><span class="du-who">${!one && who.length ? X.esc(who.map(y => y.n).join(', ')) : me.v[k] === .5 ? '½' : ''}</span></li>`).join('')}</ul>` : '').join('')}
      ${both ? `<p class="small">${one ? 'You both' : 'You all'} got the other ${plural(both, 'question')}.</p>` : ''}`;
  };
  function page(id, fresh) {
    const r = rec(id), mm = X.modMeta(r.m), me = r.p[myKey()], oth = Object.entries(r.p).filter(x => x[0] !== myKey()).map(x => x[1]), n = qsOf(r).length, s = X.sess();
    X.crumbs([['Duel with a friend', '#/duel'], [what(r), '#/duel/' + id]]);
    const list = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0];
    let h = '';
    if (!me) {
      const mine = r.by === myName() && !oth.length, live = s && s.du === id && !s.done && s.go, who = X.esc(r.by);
      h = `<header class="phead" style="--mc:${X.tc(mm.color)}"><p class="when">${X.esc(what(r))}</p><h1>${mine ? 'Your duel is ready' : `${who} challenges you`}</h1>
          <p>${plural(n, 'question')} in ${minutes(n)} minutes, the same for everyone. One attempt. The most points wins; with the same points, the fastest.</p></header>
        ${oth.length ? `<p class="du-in">${X.ic('check')}<span><b>${X.esc(list(oth.map(p => p.n)))}</b> ${oth.length > 1 ? 'have' : 'has'} played. The score${oth.length > 1 ? 's show' : ' shows'} after your last question.</span></p>` : ''}
        <p class="du-go"><button type="button" class="btn go" id="duplay">${live ? 'Continue the duel' : 'Play now'}</button></p>
        ${mine ? `<h2 class="sec">Invite your friend</h2><p class="small">You can send the link now and play at the same time, or play first and send it after.</p>${send(id)}` : `<p class="small">You answer like in the real exam: one question at a time, ${Math.round(minutes(n) * 60 / n)} seconds each. Then you compare your answers.</p>`}`;
    } else {
      const l = table(r), [v, w] = verdict(l), alone = l.length < 2, auto = r.up && SRV.st !== 'no';
      h = `<header class="phead du-hd ${w}" style="--mc:${X.tc(mm.color)}"><p class="when">Duel · ${X.esc(what(r))}</p><h1 aria-live="polite">${alone ? 'Waiting for your friend' : X.esc(v)}</h1>
          ${alone ? `<p>Your score stays hidden from your friend until they have played. ${auto ? 'Their score will appear on this page by itself.' : 'After playing, they send you their link back with one tap, and you see who wins.'}</p>` : ''}</header>
        ${board(l)}
        ${alone ? send(id, true) + '<p><button type="button" class="btn" id="durev">See my correction</button></p>' : `${auto ? '' : `<p class="small du-back">Send the link back, so that your friend sees the scores too.</p>`}${send(id, !auto)}${talk(r, l)}
          <p class="du-go"><button type="button" class="btn" id="durev">See the whole correction</button><button type="button" class="btn go" id="duagain">New duel, same subject</button></p>`}`;
      if ((r.sn || 0) !== l.length) { r.sn = l.length; X.save(); }
    }
    const y = window.scrollY; $('#app').innerHTML = `<div class="du${fresh ? ' fresh' : ''}">${h}</div>`; window.scrollTo(0, y);
    const on = (q, f) => { const b = $(q); if (b) b.onclick = f; };
    on('#duplay', () => play(id)); on('#durev', () => review(id, 0)); on('#duagain', () => make(r.m, r.w, 'mix'));
    document.querySelectorAll('[data-duk]').forEach(b => { b.onclick = () => review(id, +b.dataset.duk); b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.onclick(); } }; });
    bindSend($('#app'), id);
  }
  function make(mid, w, kind) {
    return X.needMod(mid).then(() => {
      const ids = draw(mid, w, kind), id = newId(); if (!ids.length) return;
      all()[id] = { t: Date.now(), m: mid, w, by: myName(), h: ids.map(h6), p: {} };
      prune(); X.save(); location.hash = '#/duel/' + id;
    }, () => X.toast('The questions did not load. Check your connection and try again.', true));
  }
  const state = r => {
    const l = r.p[myKey()] ? table(r) : null; if (!l) return ['To play', 'play'];
    if (l.length < 2) return ['Waiting for your friend', '']; const [v, w] = verdict(l); return [v, w];
  };
  function listView() {
    X.crumbs([['Duel with a friend', '#/duel']]);
    const live = X.MODS.filter(m => X.DATA[m.id] && parts(m.id).length), nx = live.find(m => Date.now() < Date.parse(m.date));
    if (!U.mod) U.mod = (nx || live[0]).id;
    const ps = parts(U.mod); if (U.part !== 'all' && !ps.some(p => p.id === U.part)) U.part = 'all';
    const prof = profOk(U.mod, U.part), kind = prof ? U.kind : 'mix';
    const mine = Object.entries(all()).filter(x => rec(x[0])).sort((a, b) => (b[1].t || 0) - (a[1].t || 0));
    const opt = (k, v, t, on) => `<button type="button" role="radio" aria-checked="${on}" class="${on ? 'on' : ''}" data-du="${k}" data-v="${v}">${t}</button>`;
    $('#app').innerHTML = `<div class="du"><header class="phead"><h1>Duel with a friend</h1><p>You both get the same ${N} questions, then you compare your scores and your answers. More friends can join with the same link.</p></header>
      <section class="du-new"><h2>New duel</h2>
        <div class="du-mods" role="radiogroup" aria-label="Module">${live.map(m => `<button type="button" role="radio" aria-checked="${m.id === U.mod}" data-du="mod" data-v="${m.id}" style="--mc:${X.tc(m.color)}">${X.ic(m.id)}<span>${X.esc(m.short)}</span></button>`).join('')}</div>
        ${ps.length > 1 ? `<div class="du-row"><span id="du-l1">Part</span><div class="seg" role="radiogroup" aria-labelledby="du-l1">${opt('part', 'all', 'Whole module', U.part === 'all')}${ps.map(p => opt('part', p.id, X.esc(p.t), U.part === p.id)).join('')}</div></div>` : ''}
        ${prof ? `<div class="du-row"><span id="du-l2">Questions</span><div class="seg" role="radiogroup" aria-labelledby="du-l2">${opt('kind', 'mix', 'Prof and AI', kind === 'mix')}${opt('kind', 'prof', 'Prof only', kind === 'prof')}</div></div>` : ''}
        <button type="button" class="btn go" id="dumake">Make the duel</button></section>
      ${mine.length ? `<h2 class="sec">My duels</h2><ul class="du-mine">${mine.map(([id, r]) => { const [t, w] = state(r), o = Object.entries(r.p).filter(x => x[0] !== myKey()).map(x => x[1].n), vs = o.length ? 'with ' + o.join(', ') : r.by !== myName() ? 'from ' + r.by : 'not answered yet';
        return `<li><a href="#/duel/${id}" style="--mc:${X.tc(X.modMeta(r.m).color)}">${X.ic(r.m)}<span><b>${X.esc(what(r))}</b><small>${X.esc(vs)} · ${X.fmtDM(r.t)}</small></span><em class="${w}">${X.esc(t)}</em></a></li>`; }).join('')}</ul>` : ''}<div id="du-own"></div></div>`;
    document.querySelectorAll('[data-du]').forEach(b => b.onclick = () => { U[b.dataset.du] = b.dataset.v; if (b.dataset.du === 'mod') U.part = 'all'; listView(); const f = document.querySelector(`[data-du="${b.dataset.du}"][data-v="${b.dataset.v}"]`); if (f) f.focus({ preventScroll: true }); });
    $('#dumake').onclick = e => { e.currentTarget.disabled = true; make(U.mod, U.part, kind).then(() => { const b = $('#dumake'); if (b) b.disabled = false; }); };
    if (X.deskOk()) owner();
  }
  // for the site owner: the rules to publish, while the server refuses the results
  function owner() {
    const A = window.EFM2Account; if (!A || !A.duelGet) return;
    const show = () => { const el = $('#du-own'); if (el && SRV.st === 'no') X.rulesBox(el, 'Let the scores arrive by themselves', 'Duels already work with the links. With new rules, each friend also sees the other score without sending a link back.'); };
    if (SRV.st) return show();
    A.duelGet('00000000').then(() => { SRV.st = 'ok'; }, refused).then(show);
  }

  /* ---------- the home page, the sign-in page, the questions needed ---------- */
  function homeCard() {
    const l = Object.entries(all()).filter(x => rec(x[0]) && X.DATA[x[1].m]).sort((a, b) => (b[1].t || 0) - (a[1].t || 0)), k = myKey(), wk = Date.now() - 7 * 864e5;
    const fresh = l.find(([, r]) => r.p[k] && Object.keys(r.p).length > Math.max(1, r.sn || 0)), todo = l.find(([, r]) => !r.p[k] && r.by !== myName() && r.t > wk);
    const card = (id, r, t, go) => `<a class="resume du-c" href="#/duel/${id}"><span><b>${X.esc(t)}</b><span>Duel, ${X.esc(what(r))}</span></span><span class="go">${go}</span></a>`;
    if (fresh) return card(fresh[0], fresh[1], Object.entries(fresh[1].p).filter(x => x[0] !== k).sort((a, b) => (b[1].t || 0) - (a[1].t || 0))[0][1].n + ' has played', 'See who wins');
    return todo ? card(todo[0], todo[1], todo[1].by + ' challenges you', 'Play') : '';
  }
  // once a visit: has a friend answered one of my duels?
  function check() {
    if (SRV.asked || !account()) return; SRV.asked = true;
    const k = myKey(), l = Object.entries(all()).filter(([id, r]) => rec(id) && r.p[k] && Object.keys(r.p).length < 2 && r.t > Date.now() - 14 * 864e5).slice(0, 5);
    Promise.all(l.map(([id]) => put(id).then(() => pull(id)))).then(a => { const n = $('.hm-now'); if (!a.some(Boolean) || !n) return; const o = n.querySelector('.du-c'); if (o) o.remove(); n.insertAdjacentHTML('afterbegin', homeCard()); });
  }
  const linkCode = () => { const m = /^#\/duel\/([a-z0-9-]+)$/i.exec(location.hash); return m && m[1].includes('-') ? m[1] : null; };
  // someone who is not signed in opens a friend's link: say what waits behind the sign-in
  function invite() { const c = linkCode(), d = c && decode(c); return d ? `<p class="du-inv">${X.ic('duel')}<span><b>${X.esc(d.r.by || 'A friend')} challenges you to a duel.</b> ${plural(d.r.h.length, 'question')}: ${X.esc(what(d.r))}. Sign in to play.</span></p>` : ''; }
  // the module whose AI questions a duel page needs
  function needs(a) { if (!a) return Object.values(all()).filter(r => r && r.p && r.p[myKey()] && Object.keys(r.p).length > 1).map(r => r.m).filter((m, i, l) => l.indexOf(m) === i); const r = a.includes('-') ? (decode(a) || {}).r : rec(a); return r ? [r.m] : []; }
  // efm2/?duel=<code>: the address of a link (a message app keeps it whole, and so does "open in Safari")
  function start() { const m = /[?&]duel=([a-z0-9-]+)/i.exec(location.search); if (m && !/^#\/./.test(location.hash)) history.replaceState(null, '', location.pathname + location.search + '#/duel/' + m[1].toLowerCase()); }
  return { init(x) { X = x; }, start, view, needs, order, done, result, bindSend, pickLine, merge, homeCard, check, invite, _t: { code, decode, h6, draw, table, verdict, rec, link } };
})();
