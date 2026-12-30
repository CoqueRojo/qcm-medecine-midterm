/* EFM2 · "Don't mix up" (#/mix), asked by SAM on 22 Dec 2026.
   What looks alike in a chapter, side by side in one small table (left / right heart failure…), then a mini-quiz made from the same
   tables: one line of a table is shown, choose the column it belongs to.
   Data: confuse/index.js (what exists, loaded with the site) and confuse/<module>.js (the tables, loaded with the first page that needs them),
   both written by build/confuse/build.py. A table: { t: title, c: columns, r: [[criterion, cells, cells asked (all if absent)]], n: clues }.
   app.js calls EFM2CONF.init() with its helpers, routes #/mix/... to view(), and puts the tables in each chapter summary with fill().
   Progress: S.mix["<module>-<part>-<chapter>"] = { t, n: questions of the last round, ok: right, b: best %, c: rounds }. */
window.EFM2CONF = (() => {
  const IX = window.EFM2_CONF_I || {};
  let X = null;
  const ROUND = 10;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const V = () => encodeURIComponent(window.EFM2_V || '');
  const split = f => { const i = (f || '').indexOf('-'); return i < 0 ? [f || '', ''] : [f.slice(0, i), f.slice(i + 1)]; };   // "neuro-N3" → part, chapter
  // the chapters of a module, a part or one chapter: [part, chapter, tables, questions]
  const list = (mid, f) => { const [s, c] = split(f); return Object.entries(IX[mid] || {}).filter(([k]) => !s || k === s).flatMap(([k, o]) => Object.entries(o).filter(([h]) => !c || h === c).map(([h, n]) => [k, h, n[0], n[1]])); };
  // the same without the chapters that are not on the final, unless one of them is asked for by name
  const live = (mid, f) => split(f)[1] ? list(mid, f) : list(mid, f).filter(x => !X.notFin(mid, x[1]));
  const has = (mid, f) => list(mid, f).length > 0;
  const count = l => l.reduce((t, x) => t + x[2], 0);
  const st = key => (X.S().mix || {})[key] || null;
  const many = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;

  /* ---------- the tables of a module, loaded once ---------- */
  const _p = {};
  const D = mid => (window.EFM2_CONF_D || {})[mid];
  function need(mid) {
    if (D(mid)) return Promise.resolve();
    return _p[mid] = _p[mid] || window.EFM2LOAD.script(`confuse/${mid}.js?v=${V()}`).catch(e => { delete _p[mid]; throw e; });
  }
  const tabs = (mid, s, c) => ((D(mid) || {})[s] || {})[c] || [];

  /* ---------- links from the other pages ---------- */

  /* ---------- one table ---------- */
  function table(t) {
    const n = t.c.length;
    return `<section class="cf-t n${n}"><h3>${t.t}</h3><table role="table"><thead role="rowgroup"><tr role="row"><td role="cell"></td>${t.c.map((c, i) => `<th scope="col" role="columnheader" class="k${i + 1}">${c}</th>`).join('')}</tr></thead>
      <tbody role="rowgroup">${t.r.map(([k, cells]) => `<tr role="row"><th scope="row" role="rowheader">${k}</th>${cells.map((x, i) => `<td role="cell" class="k${i + 1}${x ? '' : ' no'}"><b class="cf-w" aria-hidden="true">${t.c[i]}</b><span>${x || '—'}</span></td>`).join('')}</tr>`).join('')}</tbody></table>
      ${(t.n || []).map(x => `<p class="cf-n">${x}</p>`).join('')}</section>`;
  }

  /* ---------- the tables and the quiz of one chapter, in a box ---------- */
  function chapter(box, mid, s, c) {
    const T = tabs(mid, s, c), key = `${mid}-${s}-${c}`, r = st(key), n = Math.min(ROUND, pool(mid, s + '-' + c).length);
    box.innerHTML = `<div class="cf-bar"><button class="btn go" type="button" data-cq>Mini-quiz, ${many(n, 'question')}</button><button class="btn" type="button" data-ch aria-pressed="false">Hide the answers</button>${r ? `<span class="cf-s">Last time ${r.ok} / ${r.n}${r.c > 1 ? `, best ${r.b} %` : ''}</span>` : ''}</div>
      <p class="small cf-tip" hidden>Say each answer, then tap the box to check.</p>
      <div class="cf-l">${T.map(table).join('')}</div>`;
    const l = $('.cf-l', box), hb = $('[data-ch]', box);
    hb.onclick = () => {
      const on = l.classList.toggle('hid'); hb.setAttribute('aria-pressed', on); hb.textContent = on ? 'Show the answers' : 'Hide the answers'; $('.cf-tip', box).hidden = !on;
      $$('tbody td:not(.no)', l).forEach(x => { x.classList.remove('see'); if (on) { x.tabIndex = 0; x.setAttribute('aria-label', 'Hidden answer, press to see it'); } else { x.removeAttribute('tabindex'); x.removeAttribute('aria-label'); } });
    };
    const see = x => { if (x && l.classList.contains('hid')) { x.classList.add('see'); x.removeAttribute('aria-label'); } };
    l.onclick = e => see(e.target.closest('tbody td'));
    l.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tbody td')) { e.preventDefault(); see(e.target); } };
    $('[data-cq]', box).onclick = () => quiz(box, mid, s + '-' + c, () => chapter(box, mid, s, c));
  }
  // in a chapter summary: the box is filled when the tables have come
  function fill(box, mid, s, c) {
    if (!box) return;
    box.innerHTML = '<div class="ld-box"></div>';
    const it = window.EFM2LOAD.follow(need(mid), `confuse/${mid}.js`); window.EFM2LOAD.mini(box.firstChild, it, 'Tables');
    need(mid).then(() => { if (box.isConnected) chapter(box, mid, s, c); }, () => {
      if (!box.isConnected) return;
      box.innerHTML = '<p>The tables did not load. Check the connection.</p><p><button class="btn go" type="button">Try again</button></p>';
      $('.btn', box).onclick = () => fill(box, mid, s, c);
    });
  }

  /* ---------- the mini-quiz ---------- */
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // one entry per line of a table: the answer shows the whole line, so a line is asked once per round
  const pool = (mid, f) => live(mid, f).flatMap(([s, c]) => tabs(mid, s, c).flatMap(t => t.r.map(r => ({ s, c, t, r, a: r[2] || r[1].map((_, i) => i) })).filter(x => x.a.length)));
  function pick(mid, f) {
    // the tables take turns, so that one long table does not fill the round
    const by = new Map(); mix(pool(mid, f)).forEach(q => { by.has(q.t) ? by.get(q.t).push(q) : by.set(q.t, [q]); });
    const L = [...by.values()], out = [];
    for (let k = 0; out.length < ROUND && L.some(l => l.length > k); k++) for (const l of L) if (l[k] && out.length < ROUND) out.push(l[k]);
    return mix(out).map(q => ({ ...q, i: q.a[Math.floor(Math.random() * q.a.length)] }));
  }
  function quiz(box, mid, f, back, only) {
    const Q = only || pick(mid, f), one = !!split(f)[1]; let i = 0, ok = 0; const miss = [];
    const top = () => { const y = box.getBoundingClientRect().top; if (y < 70 || y > innerHeight * .5) scrollBy({ top: y - 120 }); };
    const ask = () => {
      const q = Q[i], [k, cells] = q.r, ord = mix([...q.t.c.keys()]);   // the choices change places every time (SAM, 30 Dec 2026)
      box.innerHTML = `<div class="cf-q" tabindex="-1"><div class="cf-qh"><span class="cf-p" aria-hidden="true">${Q.map((x, j) => `<i class="${j < i ? (miss.includes(x) ? 'ko' : 'ok') : j === i ? 'on' : ''}"></i>`).join('')}</span><span class="cf-c">${i + 1} / ${Q.length}</span><button class="btn" type="button" data-x>Stop</button></div>
        <p class="cf-qt">${one ? '' : `<span class="code">${X.esc(q.c)}</span>`}${q.t.t}</p>
        <p class="cf-qk">${k}</p><p class="cf-qv">${cells[q.i]}</p>
        <div class="cf-o n${q.t.c.length}">${ord.map(j => `<button type="button" class="k${j + 1}" data-o="${j}">${q.t.c[j]}</button>`).join('')}</div>
        <div class="cf-f" role="status"></div></div>`;
      $('[data-x]', box).onclick = back;
      $$('[data-o]', box).forEach(b => b.onclick = () => answer(+b.dataset.o));
      const w = $('.cf-q', box); w.onkeydown = e => { const n = +e.key; if (n >= 1 && n <= q.t.c.length && !w.dataset.d) { e.preventDefault(); answer(ord[n - 1]); } };
      w.focus({ preventScroll: true });
    };
    const answer = j => {
      const q = Q[i], w = $('.cf-q', box), good = j === q.i, F = window.EFM2FLAG; if (w.dataset.d) return;
      w.dataset.d = 1; good ? ok++ : miss.push(q);
      $$('[data-o]', box).forEach(b => { const o = +b.dataset.o; b.disabled = true; if (o === q.i) b.classList.add('ok'); else if (o === j) b.classList.add('ko'); });
      $('.cf-p .on', box).className = 'on ' + (good ? 'ok' : 'ko');
      $('.cf-f', box).innerHTML = `<p class="cf-r ${good ? 'ok' : 'ko'}">${good ? 'Right' : `No, it is <b>${q.t.c[q.i]}</b>`}</p>${table({ t: '', c: q.t.c, r: [q.r] }).replace('<h3></h3>', '')}${(q.t.n || []).map(x => `<p class="cf-n">${x}</p>`).join('')}
        <button class="btn go" type="button" data-n>${i + 1 < Q.length ? 'Next' : 'See the result'}</button><div class="fl-at">${F.btn(`mix:${mid}-${q.s}-${q.c}:${F.plain(q.r[0]).slice(0, 40)}`, { m: mid, c: q.c, q: F.plain(`${q.t.t}: ${q.r[0]}, ${q.r[1][q.i]}`), a: F.plain(q.t.c[q.i]), k: "Don't mix up", h: `#/mix/${mid}/${q.s}-${encodeURIComponent(q.c)}` })}</div>`;
      const n = $('[data-n]', box); n.onclick = () => { i++; i < Q.length ? ask() : end(); };
      n.focus({ preventScroll: true });
      const over = n.getBoundingClientRect().bottom - innerHeight + 16; if (over > 0) scrollBy({ top: over, behavior: 'smooth' });
    };
    const end = () => {
      if (one && !only) {
        const S = X.S(), key = mid + '-' + f, o = st(key) || {}, p = Math.round(100 * ok / Q.length);
        (S.mix = S.mix || {})[key] = { t: Date.now(), n: Q.length, ok, b: Math.max(p, o.b || 0), c: (o.c || 0) + 1 }; X.save();
      }
      box.innerHTML = `<div class="cf-q cf-e" tabindex="-1"><p class="cf-sc"><b>${ok} / ${Q.length}</b> ${miss.length ? (ok ? 'Look at what you mixed up:' : 'Read the tables again, then try once more.') : 'You do not mix them up any more.'}</p>
        ${miss.length ? `<ul>${miss.map(q => `<li><span class="cf-qt">${one ? '' : `<a class="code" href="#/mix/${mid}/${q.s}-${q.c}">${X.esc(q.c)}</a>`}${q.t.t}</span><span><em>${q.r[0]}:</em> ${q.r[1][q.i]} <i aria-hidden="true">→</i> <b>${q.t.c[q.i]}</b></span></li>`).join('')}</ul>` : ''}
        <p class="cf-bar">${miss.length ? `<button class="btn go" type="button" data-m>Ask me the ${miss.length > 1 ? miss.length + ' missed ones' : 'missed one'} again</button>` : ''}<button class="btn${miss.length ? '' : ' go'}" type="button" data-a>${pool(mid, f).length > ROUND ? `${ROUND} other questions` : 'Again'}</button><button class="btn" type="button" data-b>Back to the tables</button></p></div>`;
      const go = (s, fn) => { const b = $(s, box); if (b) b.onclick = fn; };
      go('[data-m]', () => quiz(box, mid, f, back, mix(miss))); go('[data-a]', () => quiz(box, mid, f, back)); go('[data-b]', () => { back(); top(); });
      $('.cf-q', box).focus({ preventScroll: true }); top();
    };
    ask(); top();
  }

  /* ---------- pages ---------- */
  function view(mid, f) {
    const mods = Object.keys(IX).filter(m => X.DATA[m]);
    if (!mods.length) return X.home();
    if (!mid || !mods.includes(mid)) { location.replace('#/mix/' + X.next(mods)); return; }
    if (f && !has(mid, f)) { location.replace('#/mix/' + mid); return; }
    const tok = location.hash;
    if (D(mid)) return page(mid, f);
    $('#app').innerHTML = window.EFM2LOAD.html('Opening the tables');
    window.EFM2LOAD.wait(need(mid)).then(() => { if (location.hash === tok) page(mid, f); }, () => {
      if (location.hash !== tok) return;
      $('#app').innerHTML = '<div class="soonbox"><div><b>The tables did not load.</b><p>Check your connection.</p><p><button class="btn go" type="button">Try again</button></p></div></div>';
      $('#app .btn').onclick = () => view(mid, f);
    });
  }
  function page(mid, f) {
    const m = X.DATA[mid], mm = X.modMeta(mid), esc = X.esc, [sid, cid] = split(f), sb = m.subs.find(x => x.id === sid), l = live(mid, f);
    const cr = [X.C_S3, [mm.title, '#/s3/' + mid], ["Don't mix up", '#/mix/' + mid]]; if (cid) cr.push([cid, location.hash]);
    X.setNav('home'); X.crumbs(cr);
    const col = X.tc((sb || mm).color || mm.color);
    if (cid) {
      const all = list(mid, sid), i = all.findIndex(x => x[1] === cid), a = all[i - 1], z = all[i + 1], to = x => `#/mix/${mid}/${x[0]}-${x[1]}`, name = x => `<b>${esc(x[1])} ${esc(X.sumTitle(mid, x[0], x[1]))}</b>`;
      $('#app').innerHTML = `<header class="phead" style="--mc:${col}"><p class="when">${esc(mm.title)} · Don't mix up</p><h1><span class="code">${esc(cid)}</span> ${esc(X.sumTitle(mid, sid, cid))}</h1><p><a href="${X.subLink(mid, sid)}/summary/${encodeURIComponent(cid)}">Open the course summary</a> ${X.finB(mid, cid)}</p></header>
        <div class="cf" id="cfbox" style="--cc:${col}"></div>
        <nav class="tpn cf-pn" aria-label="Other chapters">${a ? `<a class="tnext tprev" href="${to(a)}">← Previous: ${name(a)}</a>` : ''}${z ? `<a class="tnext" href="${to(z)}">Next: ${name(z)} →</a>` : ''}</nav>`;
      return chapter($('#cfbox'), mid, sid, cid);
    }
    const subs = m.subs.filter(x => has(mid, x.id));
    $('#app').innerHTML = `<header class="phead" style="--mc:${col}"><p class="when">${esc(mm.title)}${sb ? ' · ' + esc(sb.title) : ''}</p><h1>Don't mix up</h1><p>The look-alikes of each chapter, side by side: ${count(l)} small tables for ${many(l.length, 'chapter')}. Read them, hide the answers, or take the mini-quiz.</p></header>
      ${subs.length > 1 ? `<nav class="cf-subs" aria-label="Parts">${[['', 'All']].concat(subs.map(x => [x.id, x.title, x.color])).map(([k, t, c]) => `<a href="#/mix/${mid}${k ? '/' + k : ''}"${k === sid ? ' class="on" aria-current="true"' : ''} style="--cc:${X.tc(c || mm.color)}">${esc(t)}</a>`).join('')}</nav>` : ''}
      <div class="cf" id="cfbox" style="--cc:${col}"></div>`;
    const box = $('#cfbox');
    const draw = () => {
      box.innerHTML = `<div class="cf-bar"><button class="btn go" type="button" data-cq>${ROUND} mixed questions${sb ? ' on ' + esc(sb.title) : ''}</button></div>` + subs.filter(x => !sid || x.id === sid).map(x => `${sid || subs.length < 2 ? '' : `<h2 class="sec">${esc(x.title)}</h2>`}
        <ul class="cf-i" style="--cc:${X.tc(x.color || mm.color)}">${list(mid, x.id).map(([s, c, n]) => { const r = st(`${mid}-${s}-${c}`);
          return `<li><a href="#/mix/${mid}/${s}-${c}"><span class="code">${esc(c)}</span><span class="t"><b>${esc(X.sumTitle(mid, s, c))}</b>${X.notFin(mid, c) ? X.finB(mid, c) : ''}<small>${tabs(mid, s, c).map(t => t.t.replace(/\?$/, '')).join(' · ')}</small></span><span class="n">${r ? `<em class="${r.ok === r.n ? 'ok' : ''}">${r.ok} / ${r.n}</em>` : many(n, 'table')}</span></a></li>`; }).join('')}</ul>`).join('');
      $('[data-cq]', box).onclick = () => quiz(box, mid, f, draw);
    };
    draw();
  }

  return { init(x) { X = x; }, view, fill, has, count: (mid, f) => count(live(mid, f)) };
})();
