/* EFM2 · "Report a mistake" on every question, and #/reports where the site owner reads them (SAM, 25 Dec 2026).
   A report stays with the progress of the person who wrote it: S.rp[id] = { r: reason, x: message, q, a, m, c, o, h, k, t, off }.
   It leaves inside the small summary board/<uid> of people.js (field rp of its JSON), so the Firestore rules of
   "Everyone's progress" are enough: only the owner reads it. Without network, or before the rules, it waits and leaves later.
   The owner's "done" marks are in the owner's own progress: S.rpd['<uid>|<id>'] = { d: time of the report, t }.
   Ids: a question of the bank keeps its own id; the others are qf: (quick fire), mix: (look-alikes), lab: (diagrams), vp: (patients), pic: (pictures). */
window.EFM2FLAG = (() => {
  let X = null, D = null, TAB = 'new', L = null;
  const CTX = {};   // what is on the screen, by id: the text to send along with the report
  const WHY = ['The answer is wrong', 'The explanation is wrong', 'Typo or unclear question', 'Wrong or missing picture', 'Something else'];
  const MAX = 40, LONG = 300, LET = 'ABCDEFGH';
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4M6 4.5h11.5l-2.6 4 2.6 4H6"/></svg>';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const plain = t => { const d = new DOMParser().parseFromString(String(t == null ? '' : t), 'text/html'); return d.body.textContent.replace(/\s+/g, ' ').trim(); };
  const cut = (t, n) => { t = String(t || '').trim(); return t.length > n ? t.slice(0, n - 1).trim() + '…' : t; };
  const mine = id => { const r = (X.S().rp || {})[id]; return r && !r.off ? r : null; };

  /* ---------- the button ----------
     c = { m: module, c: chapter, q: question and a: right answer (plain text), o: order of the options on the screen, h: address, k: kind } */
  const label = id => mine(id) ? 'Mistake reported' : 'Report a mistake';
  function btn(id, c) {
    CTX[id] = c || {};
    return `<button class="flag${mine(id) ? ' on' : ''}" type="button" data-flag="${X.esc(id)}">${ICON}<span>${label(id)}</span></button>`;
  }
  const bank = (q, perm) => btn(q.id, { m: q.mod, c: q.ch, q: q.q, a: q.a.map(i => q.o[i]).join(' · '), o: (perm || []).join('') });
  const redraw = id => $$('[data-flag]').forEach(b => { if (b.dataset.flag !== id) return; b.classList.toggle('on', !!mine(id)); $('span', b).textContent = label(id); });

  /* ---------- the form ---------- */
  function ask(id) {
    if (D) D.close();
    const c = CTX[id] || {}, old = mine(id), w = D = document.createElement('dialog');
    w.className = 'fl-d'; w.setAttribute('aria-labelledby', 'fl-t');
    w.innerHTML = `<form method="dialog" novalidate><h2 id="fl-t">What is wrong?</h2>${c.q ? `<p class="fl-q">${X.esc(cut(c.q, 140))}</p>` : ''}
      <div class="fl-r" role="radiogroup" aria-labelledby="fl-t">${WHY.map((t, i) => `<label><input type="radio" name="fl-w" value="${i}"${old && old.r === i ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>
      <label class="fl-l" for="fl-x">Tell more, if you can</label><textarea class="txt" id="fl-x" rows="3" maxlength="${LONG}" aria-describedby="fl-e" placeholder="The right answer, or the slide that says it">${X.esc(old ? old.x : '')}</textarea>
      <p class="fl-e" id="fl-e" role="alert"></p>
      <div class="fl-b"><button class="btn go" type="submit">${old ? 'Send again' : 'Send'}</button><button class="btn" type="button" data-x>Cancel</button>${old ? '<button class="fl-u" type="button" data-u>Take it back</button>' : ''}</div>
      <p class="small">The owner of the site gets it with your name.</p></form>`;
    // the page behind has its own keys (A to D, Enter, arrows): they stay out of the form
    w.addEventListener('keydown', e => e.stopPropagation());
    w.onclick = e => { if (e.target === w) w.close(); };
    w.addEventListener('input', () => { $('#fl-e', w).textContent = ''; $('#fl-x', w).removeAttribute('aria-invalid'); });
    const gone = () => w.close(); addEventListener('hashchange', gone);
    w.onclose = () => { removeEventListener('hashchange', gone); w.remove(); if (D === w) D = null; };
    $('[data-x]', w).onclick = () => w.close();
    if (old) $('[data-u]', w).onclick = () => { w.close(); send(id, { off: 1 }); };
    $('form', w).onsubmit = e => {
      e.preventDefault();
      const r = $('input:checked', w), x = $('#fl-x', w).value.replace(/\s+/g, ' ').trim().slice(0, LONG), er = $('#fl-e', w);
      if (!r) { er.textContent = 'Nothing is picked. Choose one of the lines above, so that we know what is wrong.'; $('input', w).focus(); return; }
      if (+r.value === WHY.length - 1 && !x) { er.textContent = 'You picked “Something else”: write in the box what is wrong.'; $('#fl-x', w).setAttribute('aria-invalid', 'true'); $('#fl-x', w).focus(); return; }
      w.close(); send(id, { r: +r.value, x });
    };
    document.body.appendChild(w); w.showModal();
  }
  function send(id, v) {
    const S = X.S(), c = CTX[id] || {}, now = Date.now();
    (S.rp = S.rp || {})[id] = v.off ? { off: 1, t: now } : { r: v.r, x: v.x, q: cut(c.q, 140), a: cut(c.a, 100), m: c.m || '', c: c.c || '', o: c.o || '', h: c.h || '', k: c.k || '', t: now };
    X.save(); redraw(id);
    const thanks = v.off ? 'Report taken back.' : 'Thank you! Your report is sent.';
    // a slow network does not keep the person waiting: the report is saved and leaves with the next summary
    Promise.race([X.send(), new Promise(ok => setTimeout(() => ok(false), 8000))]).then(ok => X.toast(ok ? thanks : v.off ? 'Report taken back.' : 'Your report is saved. It leaves by itself when the connection allows it.'));
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-flag]'); if (b && X) ask(b.dataset.flag); });

  // for the summary board/<uid>: the last reports, short
  const out = () => Object.entries(X.S().rp || {}).filter(([, r]) => r && !r.off).sort((a, b) => b[1].t - a[1].t).slice(0, MAX).map(([id, r]) => [id, r.r, r.x, r.q, r.a, r.m, r.c, r.o, r.h, r.k, r.t]);

  /* ---------- the owner's page. Other people wrote these: every text is escaped, every number is made a number ---------- */
  const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const read = l => (Array.isArray(l) ? l : []).filter(Array.isArray).slice(0, MAX).map(r => ({ id: str(r[0], 80), r: WHY[+r[1]] ? +r[1] : WHY.length - 1, x: str(r[2], LONG), q: str(r[3], 160), a: str(r[4], 120), m: str(r[5], 10), c: str(r[6], 10),
    o: /^[0-7]{2,8}$/.test(r[7]) ? String(r[7]) : '', h: /^#\/[\w\-/.%~]*$/.test(r[8]) ? r[8] : '', k: str(r[9], 30), t: +r[10] || 0 })).filter(r => r.id);
  const all = people => people.flatMap(p => (p.rp || []).map(r => ({ ...r, uid: p.uid, n: p.n, key: p.uid + '|' + r.id }))).sort((a, b) => b.t - a.t);
  const done = r => { const d = (X.S().rpd || {})[r.key]; return !!d && d.d >= r.t; };   // a report sent again after it was done comes back
  const count = () => X.people().then(l => all(l).filter(r => !done(r)).length);
  const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  function view() {
    X.setNav(''); X.crumbs([['Mistakes reported', '#/reports']]);
    $('#app').innerHTML = `<header class="phead"><h1>Mistakes reported</h1><p>What people sent with "Report a mistake". <a href="#/online">Who is online</a></p></header><div id="flr"><p class="small">Loading…</p></div>`;
    const el = $('#flr'), here = () => location.hash === '#/reports' && el.isConnected;
    X.people().then(l => {
      L = all(l);
      // the questions in full: only the modules that are asked for
      return Promise.all([...new Set(L.filter(r => X.DATA[r.m] && !X.q(r.id)).map(r => r.m))].map(m => X.needMod(m).catch(() => { }))).then(() => { if (here()) list(el); });
    }).catch(e => {
      if (!here()) return;
      const c = (e && e.code) || e;
      if (/permission/i.test(c)) X.rulesBox(el);
      else el.innerHTML = c === 'signin' ? '<p>Sign in with Google to see this page.</p>' : '<p>Could not reach the list. Check your connection and open this page again.</p>';
    });
  }
  function card(r) {
    const e = X.esc, q = X.q(r.id), mm = X.modMeta(r.m), others = L.filter(y => y.id === r.id && y.uid !== r.uid).length;
    // the options in the order that person had on the screen, so that "it should be B" can be read
    const ord = q ? (r.o.length === q.o.length && new Set(r.o).size === q.o.length && [...r.o].every(i => q.o[+i] != null) ? [...r.o].map(Number) : q.o.map((_, i) => i)) : [];
    return `<li class="fl-c" data-key="${e(r.key)}"><div class="fl-h"><b>${WHY[r.r]}</b><span>${e(r.n)}, ${X.when(r.t)}</span></div>${r.x ? `<blockquote>${e(r.x)}</blockquote>` : ''}
      <p class="fl-w">${e([mm.title || r.m, r.c, q ? '' : r.k].filter(Boolean).join(' · '))}${others ? ` · <strong>${many(others, 'other person').replace('persons', 'people')} reported it too</strong>` : ''}</p>
      ${q && q.case ? `<p class="fl-w">${e(q.case)}</p>` : ''}<p class="fl-s">${e(q ? q.q : r.q || r.id)}</p>
      ${q ? `<ol class="fl-o">${ord.map((i, k) => `<li${q.a.includes(i) ? ' class="ok"' : ''}><i>${LET[k]}</i><span>${e(q.o[i])}</span>${q.a.includes(i) ? '<em>marked right</em>' : ''}</li>`).join('')}</ol>${q.e ? `<details><summary>Explanation</summary><p>${X.tokens(X.cap(q.e), ord)}</p></details>` : ''}`
        : r.a ? `<p class="fl-a">Marked right: <b>${e(r.a)}</b></p>` : ''}
      <div class="fl-b"><button class="btn" type="button" data-d>${done(r) ? 'Put it back in New' : 'Mark as done'}</button>${r.h ? `<a class="btn" href="${e(r.h)}">Open the page</a>` : ''}<code>${e(r.id)}</code></div></li>`;
  }
  // everything needed to correct the questions, without the names
  const words = l => 'Mistakes reported on the EFM2 site. Check each one against the course, then correct the question:\n\n' + l.map((r, k) => { const q = X.q(r.id);
    return `${k + 1}. ${r.id} (${[r.m, r.c, r.k].filter(Boolean).join(', ')})\n   Problem: ${WHY[r.r]}${r.x ? '\n   Message: ' + r.x : ''}\n   Question: ${q ? q.q : r.q}\n   Marked right: ${q ? q.a.map(i => q.o[i]).join(' / ') : r.a}${q && r.o && /\b[A-H]\b/.test(r.x) ? '\n   Their letters: ' + [...r.o].map((i, j) => `${LET[j]} = ${q.o[+i]}`).join('; ') : ''}`; }).join('\n\n');
  function list(el) {
    const N = L.filter(r => !done(r)), O = L.filter(done), l = TAB === 'new' ? N : O;
    el.innerHTML = `<div class="fl-top"><div class="seg" role="radiogroup" aria-label="Which reports">${[['new', 'New', N], ['done', 'Done', O]].map(([k, t, y]) => `<button type="button" role="radio" aria-checked="${TAB === k}" class="${TAB === k ? 'on' : ''}" data-tab="${k}">${t} (${y.length})</button>`).join('')}</div>${l.length && TAB === 'new' ? '<button class="btn" type="button" id="flcopy">Copy the list for Claude</button>' : ''}</div>
      ${l.length ? `<ul class="fl-ul">${l.map(card).join('')}</ul>` : `<p>${TAB === 'new' ? (O.length ? 'Nothing new. Everything is done.' : 'Nobody has reported a mistake yet.') : 'Nothing is marked as done yet.'}</p>`}`;
    $$('[data-tab]', el).forEach(b => b.onclick = () => { TAB = b.dataset.tab; list(el); $(`[data-tab="${TAB}"]`, el).focus(); });
    $$('[data-d]', el).forEach(b => b.onclick = () => {
      const r = L.find(y => y.key === b.closest('li').dataset.key), S = X.S(), at = $$('[data-d]', el).indexOf(b);
      (S.rpd = S.rpd || {})[r.key] = { d: done(r) ? 0 : r.t, t: Date.now() }; X.save(); list(el);
      const B = $$('[data-d]', el), n = B[Math.min(at, B.length - 1)] || $('[data-tab].on', el); n.focus({ preventScroll: true });
    });
    const c = $('#flcopy', el); if (c) c.onclick = () => (navigator.clipboard ? navigator.clipboard.writeText(words(N)) : Promise.reject()).then(() => X.toast('Copied. Paste it to Claude.'), () => X.toast('This browser did not allow the copy.', true));
  }
  // on "Who is online": how many are waiting
  function badge(el) {
    if (!el) return;
    count().then(n => { if (el.isConnected) { el.textContent = n ? `Mistakes reported (${n} new)` : 'Mistakes reported'; el.classList.toggle('on', !!n); } }).catch(() => { });
  }
  return { init(h) { X = h; }, btn, bank, plain, out, read, view, badge };
})();
