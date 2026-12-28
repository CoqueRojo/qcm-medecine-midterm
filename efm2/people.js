/* EFM2 · "Everyone's progress" (#/people), asked by SAM on 21 Dec 2026: how far each person of the site is. Site owner only.
   Each signed-in person leaves one small summary board/<uid> = { n, e, ph, t, J } (J: JSON text made by build()): questions done
   and points by module and by chapter, summaries read, questions and time of the last 14 days, last mock exams.
   Not in it: the answers themselves, the CC marks, the predicted marks, the cards and the calendar.
   app.js sends it (share()) and routes #/people and #/people/<uid> here; the Firestore rules let only the owner read it. */
window.EFM2PEOPLE = (() => {
  let X = null;                                  // helpers of app.js
  const C = { l: null, t: 0, sort: 'last' };     // the list read last, kept one minute (fewer reads on the free Firebase plan)
  const DAYS = 14;
  // the AI questions load module by module: their ids tell the module when they are not loaded
  const PRE = { anat: 'anat3', vf: 'vf', phy: 'phy2', sem: 'sem1', bioc: 'bioc', hist: 'hist' };
  const modOfId = id => { const m = /^(?:ai|fin|pas|var)(anat|vf|phy|sem|bioc|hist)/.exec(id); return m ? PRE[m[1]] : /^td\d/.test(id) ? 'bioc' : null; };
  const isAI = q => q.cat === 'gen' || q.cat === 'cas' || q.cat === 'td';
  const add = o => Object.values(o || {}).reduce((a, v) => a + (+v || 0), 0);
  const lastDays = n => { const now = Date.now(), out = []; for (let k = n - 1; k >= 0; k--) out.push(X.dayKey(now - k * 864e5)); return out; };

  /* ---------- the summary of the person signed in ---------- */
  function build() {
    const S = X.S(), T = X.timeByDay(), by = X.qByDay(), m = {}, c = {};
    // before the daily counter existed (17 Dec 2026) the answer log tells the questions of a day
    const lg = {}; for (const [t] of X.answerLog()) { const d = X.dayKey(t); lg[d] = (lg[d] || 0) + 1; }
    for (const mm of X.MODS) {
      const M = X.DATA[mm.id]; if (!M) continue;
      const st = X.qStats(M.q.filter(q => q.cat !== 'other')); let rd = 0, ns = 0; const cc = {};
      for (const ch of M.chapters) {
        const x = X.chState(mm.id, ch.sub, ch.id); ns += x.sums.length; rd += x.read;
        if (x.st.ans || x.read) cc[ch.id] = [x.st.ans, x.st.n, x.st.pts, x.read];
      }
      m[mm.id] = { a: st.ans, n: st.n, p: st.pts, ai: 0, r: rd, s: ns, t: Math.round(Object.values(T).reduce((a, o) => a + (+o[mm.id] || 0), 0)) };
      if (Object.keys(cc).length) c[mm.id] = cc;
    }
    for (const [id, r] of Object.entries(S.q)) { if (!r || !r.a) continue; const q = X.q(id), k = q ? (isAI(q) ? q.mod : null) : modOfId(id); if (k && m[k]) m[k].ai++; }
    const d = {}, tm = {};
    for (const k of lastDays(DAYS)) { const n = Math.max(by[k] || 0, lg[k] || 0), s = add(T[k]); if (n) d[k] = n; if (s) tm[k] = s; }
    const sk = X.streak();
    const o = { v: 1, g: sk.g, sk: sk.n, d, tm, tt: Object.values(T).reduce((a, o) => a + add(o), 0), m, c,
      xn: S.ex.length, x: S.ex.slice(-10).map(e => [e.t, e.mod, e.p != null ? e.p : e.ok, e.n, String(e.title || '').replace(/^Exam · /, '').slice(0, 60)]) };
    // the mistakes this person reported (report.js); the rules refuse 40 000 characters: the oldest ones are left out first
    o.rp = X.reports(); while (o.rp.length && JSON.stringify(o).length > 38000) o.rp.pop();
    if (!o.rp.length) delete o.rp;
    return o;
  }

  /* ---------- reading: other people wrote these, so every number is made a number and every text is escaped ---------- */
  const N = v => { v = +v; return isFinite(v) && v > 0 ? v : 0; };
  const obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  function read(x) {
    let j = {}; try { j = obj(JSON.parse(x.J)); } catch (e) { }
    const p = { uid: String(x.uid), n: String(x.n || x.e || 'Someone'), e: String(x.e || ''), ph: /^https:\/\//.test(x.ph || '') ? x.ph : '', t: N(x.t), sk: N(j.sk), tt: N(j.tt), d: obj(j.d), tm: obj(j.tm), m: {}, c: obj(j.c), xn: N(j.xn), rp: X.readReports(j.rp),
      x: (Array.isArray(j.x) ? j.x : []).filter(Array.isArray).map(e => ({ t: N(e[0]), mod: String(e[1]), p: N(e[2]), n: N(e[3]), title: String(e[4] || '') })) };
    p.a = p.q = p.p = p.ai = p.r = p.s = 0;
    for (const mm of X.MODS) {
      const o = obj(obj(j.m)[mm.id]), y = p.m[mm.id] = { a: N(o.a), n: N(o.n), p: N(o.p), ai: N(o.ai), r: N(o.r), s: N(o.s), t: N(o.t) };
      p.a += y.a; p.q += y.n; p.p += y.p; p.ai += y.ai; p.r += y.r; p.s += y.s;
    }
    const wk = lastDays(7); p.w = wk.reduce((a, d) => a + N(p.d[d]), 0); p.wt = wk.reduce((a, d) => a + N(p.tm[d]), 0);
    return p;
  }
  // how far in a module: its exam questions done, or its summaries read when it has no exam question (History & Art)
  const far = y => y.n ? Math.min(100, Math.round(100 * y.a / y.n)) : y.s ? Math.min(100, Math.round(100 * y.r / y.s)) : 0;
  const ago = t => { const s = Math.max(0, (Date.now() - t) / 1000); return s < 90 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' h ago' : s < 172800 ? 'yesterday' : X.fmtDate(t); };
  const av = p => `<i class="onl-av">${p.ph ? `<img src="${X.esc(p.ph)}" alt="" referrerpolicy="no-referrer">` : `<span>${X.esc(p.n.trim().charAt(0).toUpperCase() || '?')}</span>`}</i>`;
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  // everyone's summary, read once a minute at most; also used by the reports of mistakes. Refused: the error of Firebase
  function people() {
    const A = window.EFM2Account, me = X.user();
    if (!me || !me.uid || !A || !A.board) return Promise.reject({ code: 'signin' });
    if (C.l && C.who === me.uid && Date.now() - C.t < 60000) return Promise.resolve(C.l);
    return X.shareNow().then(() => A.board()).then(l => { C.l = l.map(read); C.t = Date.now(); C.who = me.uid; return C.l; });
  }

  /* ---------- the pages ---------- */
  const here = uid => location.hash === '#/people' + (uid ? '/' + encodeURIComponent(uid) : '');
  function view(uid) {
    X.setNav(''); X.crumbs(uid ? [["Everyone's progress", '#/people'], ['…', location.hash]] : [["Everyone's progress", '#/people']]);
    const me = X.user(), app = document.getElementById('app');
    app.innerHTML = `<header class="phead"><h1>Everyone's progress</h1></header><div id="ppl"><p class="small">Loading…</p></div>`;
    const el = document.getElementById('ppl');
    const show = () => { const p = uid && C.l.find(x => x.uid === uid); if (uid) p ? person(p) : el.innerHTML = '<p>This person is not in the list. <a href="#/people">See everyone</a></p>'; else list(); };
    if (me && C.l && C.who === me.uid && Date.now() - C.t < 60000) return show();
    people().then(() => {
      if (here(uid) && document.contains(el)) show();
    }).catch(e => {
      if (!here(uid) || !document.contains(el)) return;
      if (/permission/i.test((e && e.code) || '')) X.rulesBox(el);
      else if (e && e.code === 'signin') el.innerHTML = '<p class="small">Sign in with Google to see this page.</p>';
      else el.innerHTML = '<p class="small">Could not reach the list. Check your connection and open this page again.</p>';
    });
  }
  const SORTS = { last: ['Last visit', (a, b) => b.t - a.t], week: ['This week', (a, b) => b.w - a.w || b.t - a.t], all: ['Questions done', (a, b) => (b.a + b.ai) - (a.a + a.ai) || b.t - a.t] };
  function list() {
    const el = document.getElementById('ppl'), l = C.l.slice().sort(SORTS[C.sort][1]), me = X.user();
    const today = X.dayKey(Date.now()), act = l.filter(p => N(p.d[today]) || N(p.tm[today])).length;
    if (!l.length) { el.innerHTML = '<p>Nobody yet. Each person appears here after their next visit, once signed in with Google.</p>'; return; }
    el.innerHTML = `<div class="hx-k ppl-k"><div><span class="svn s">${l.length}</span><span class="svl">${l.length === 1 ? 'person' : 'people'}</span></div><div><span class="svn s">${act}</span><span class="svl">active today</span></div><div><span class="svn s">${l.reduce((a, p) => a + p.w, 0)}</span><span class="svl">questions in 7 days</span></div></div>
      <div class="seg ppl-s" role="radiogroup" aria-label="Order of the list">${Object.entries(SORTS).map(([k, [t]]) => `<button role="radio" aria-checked="${C.sort === k}" class="${C.sort === k ? 'on' : ''}" data-ps="${k}">${t}</button>`).join('')}</div>
      <ul class="ppl-l">${l.map(p => `<li><a href="#/people/${encodeURIComponent(p.uid)}">${av(p)}
        <span class="ppl-w"><b>${X.esc(p.n)}${p.uid === me.uid ? ' <em>you</em>' : ''}</b><small>${ago(p.t)}</small></span>
        <span class="ppl-q"><b>${p.a + p.ai}</b> questions done<small>${p.w} in 7 days · ${X.hm(p.wt)}</small></span>
        <span class="ppl-m">${X.MODS.map(mm => { const f = far(p.m[mm.id]); return `<span style="--mc:${X.tc(mm.color)}" title="${X.esc(mm.title)}: ${f}%"><i><u style="width:${f}%"></u></i><small>${X.esc(mm.short)}</small><em>${f}%</em></span>`; }).join('')}</span></a></li>`).join('')}</ul>
      <p class="small">The percentages are the exam questions done in each module (for History &amp; Art, the summaries read). Tap a person to see their chapters. Someone who has not opened the site since 22 December is not in the list yet. Only you can see this page.</p>`;
    el.querySelectorAll('[data-ps]').forEach(b => b.onclick = () => { C.sort = b.dataset.ps; list(); const n = document.querySelector(`[data-ps="${C.sort}"]`); if (n) n.focus(); });
  }
  function daysChart(p) {
    const ds = lastDays(DAYS), v = ds.map(d => N(p.d[d])), top = Math.max(10, ...v), W = 560, H = 140, P = { t: 18, b: 24 }, bw = W / DAYS, ih = H - P.t - P.b;
    return `<svg class="hx-c" viewBox="0 0 ${W} ${H}" role="img" aria-label="Questions a day, the last 14 days: ${v.join(', ')}"><line x1="0" x2="${W}" y1="${H - P.b}" y2="${H - P.b}" class="gl"/>${ds.map((d, k) => {
      const x = k * bw, h = ih * v[k] / top, r = Math.min(4, h), t = Date.parse(d + 'T12:00:00Z'), now = k === DAYS - 1;
      return `<g><title>${X.fmtDate(t)}: ${plural(v[k], 'question')}, ${X.hm(N(p.tm[d]))}</title><rect x="${x}" y="0" width="${bw}" height="${H}" class="hit"/>${v[k] ? `<path class="bar${now ? ' now' : ''}" d="M${x + 4} ${H - P.b}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 8 - 2 * r}q${r} 0 ${r} ${r}v${h - r}z"/><text x="${x + bw / 2}" y="${H - P.b - h - 5}" text-anchor="middle" class="ax">${v[k]}</text>` : ''}${k % 2 ? `<text x="${x + bw / 2}" y="${H - 7}" text-anchor="middle" class="ax${now ? ' b' : ''}">${now ? 'today' : X.fmtDM(t)}</text>` : ''}</g>`;
    }).join('')}</svg>`;
  }
  function person(p) {
    X.crumbs([["Everyone's progress", '#/people'], [p.n, location.hash]]);
    const mods = X.MODS.filter(mm => X.DATA[mm.id]).map(mm => {
      const y = p.m[mm.id], M = X.DATA[mm.id], cs = obj(p.c[mm.id]);
      const rows = M.subs.map(s => { const chs = M.chapters.filter(c => c.sub === s.id); if (!chs.length) return '';
        return `<div class="srow"><span class="sn" style="--sc:${X.tc(s.color)}">${X.esc(s.title)}</span><div class="cells" style="--sc:${X.tc(s.color)}">${chs.map(c => {
          const z = Array.isArray(cs[c.id]) ? cs[c.id].map(N) : [0, 0, 0, 0], all = X.chSums(mm.id, s.id, c.id).length, rd = all && z[3] >= all, weak = z[0] && z[2] / z[0] < .5;
          const tip = `${c.id} · ${c.t}: ${z[0] ? `${z[0]} of ${z[1]} questions done, ${X.fp(z[2])}/${z[0]} points` : 'no exam question done'}${rd ? ', summary read' : ''}`;
          return `<span class="cell${rd ? ' read' : ''}${weak ? ' weak' : ''}" role="img" style="--f:${z[1] ? Math.min(100, Math.round(100 * z[0] / z[1])) : 0}%" title="${X.esc(tip)}" aria-label="${X.esc(tip)}"><span>${X.esc(c.id)}</span></span>`; }).join('')}</div></div>`; }).join('');
      const bits = [y.n ? `${y.a} of ${y.n} exam questions${y.a ? ` (${X.fp(y.p)}/${y.a} points)` : ''}` : '', y.ai ? `${y.ai} AI question${y.ai === 1 ? '' : 's'} or case${y.ai === 1 ? '' : 's'}` : '', y.s ? `${y.r} of ${y.s} summaries read` : '', y.t ? X.hm(y.t) : ''].filter(Boolean);
      return `<div class="ppl-d" style="--mc:${X.tc(mm.color)}"><div class="ppl-dh"><b>${X.esc(mm.title)}</b><em>${far(y)}%</em></div><i class="ppl-b"><u style="width:${far(y)}%"></u></i><p class="small">${bits.join(' · ')}</p>
        <details><summary>Chapters</summary>${rows}</details></div>`; }).join('');
    const ex = p.x.slice().reverse();
    document.querySelector('#app .phead').innerHTML = `<h1>${X.esc(p.n)}</h1><p>${X.esc(p.e)}${p.e ? ' · ' : ''}last visit ${ago(p.t)}</p>`;
    document.getElementById('ppl').innerHTML = `<div class="hx-k ppl-k four"><div><span class="svn s">${p.a + p.ai}</span><span class="svl">questions done</span></div><div><span class="svn s">${p.a ? Math.round(100 * p.p / p.a) + '%' : '—'}</span><span class="svl">of the points, exam questions</span></div><div><span class="svn s">${X.hm(p.tt)}</span><span class="svl">revision time, ${X.hm(p.wt)} in 7 days</span></div><div><span class="svn s">${p.sk}</span><span class="svl">day${p.sk === 1 ? '' : 's'} in a row at the goal</span></div></div>
      <figure class="hx-f ppl-f"><figcaption>Questions a day, the last 14 days</figcaption>${daysChart(p)}</figure>
      <h2 class="sec">Modules, in exam order</h2>${mods}
      <p class="key ppl-key"><span><i class="cell k1"></i>questions done (fills up)</span><span><i class="cell read k2"></i>summary read</span><span><i class="cell weak k3"></i>under half the points</span></p>
      ${ex.length ? `<h2 class="sec">Mock exams (${p.xn})</h2><section class="hx hx-ex"><div class="hx-w"><table><thead><tr><th>When</th><th>Module</th><th>Points</th></tr></thead><tbody>${ex.map(e => { const mm = X.modMeta(e.mod);
        return `<tr style="--cc:${X.tc(mm.color || '#888')}"><td>${X.fmtDate(e.t)}</td><td><i class="hx-dot"></i>${X.esc(mm.short || e.mod)}<small>${X.esc(e.title)}</small></td><td><b>${X.fp(e.p)}</b>/${e.n}</td></tr>`; }).join('')}</tbody></table></div></section>` : ''}
      <p class="small">As saved at their last visit. <a href="#/people">Back to everyone</a></p>`;
  }
  return { init(x) { X = x; }, build, view, people, ago, forget() { C.l = null; } };
})();
