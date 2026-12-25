/* EFM2 · "Quick fire" (#/quick), asked by SAM on 24 Dec 2026: like the app Gizmo, with better questions.
   Four options, one right answer, a countdown, the options in a new order each time. A missed question comes back a few questions later,
   then on the next days; a known one comes back later and later.
   Data: quick/index.js (how many questions per chapter, loaded with the site) and quick/<module>.js (the questions, loaded with the first
   page that needs them), written by build/quick/build.py. A question: [code, question, options (the first is right), why, slides].
   Slides: "12", "8,12" (the deck of the chapter) or "N7:13" (another chapter of the part), "exam" (past exam, on no slide); nothing = on no slide.
   app.js calls EFM2QUICK.init() with its helpers, routes #/quick/... to view(), and merges two devices with merge().
   Progress: S.qf["<module>-<part>-<chapter>"] = { t, q: { code: [level, minute of the last answer] } }. Level 0 = missed. */
window.EFM2QUICK = (() => {
  const IX = window.EFM2_QUICK_I || {};
  let X = null;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const V = () => encodeURIComponent(window.EFM2_V || ''), now = () => Math.floor(Date.now() / 6e4);
  const split = f => { const i = (f || '').indexOf('-'); return i < 0 ? [f || '', ''] : [f.slice(0, i), f.slice(i + 1)]; };   // "neuro-N3" → part, chapter
  // the chapters of a module, a part or one chapter: [part, chapter, questions]
  const list = (mid, f) => { const [s, c] = split(f); return Object.entries(IX[mid] || {}).filter(([k]) => !s || k === s).flatMap(([k, o]) => Object.entries(o).filter(([h]) => !c || h === c).map(([h, n]) => [k, h, n])); };
  // the same without the chapters that are not on the final, unless one of them is asked for by name
  const live = (mid, f) => split(f)[1] ? list(mid, f) : list(mid, f).filter(x => !X.notFin(mid, x[1]));
  const has = (mid, f) => list(mid, f).length > 0;
  const count = (mid, f) => live(mid, f).reduce((t, x) => t + x[2], 0);
  const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  /* ---------- the questions of a module, loaded once ---------- */
  const _p = {};
  const D = mid => (window.EFM2_QUICK_D || {})[mid];
  function need(mid) {
    if (D(mid)) return Promise.resolve();
    return _p[mid] = _p[mid] || window.EFM2LOAD.script(`quick/${mid}.js?v=${V()}`).catch(e => { delete _p[mid]; throw e; });
  }

  /* ---------- memory: days before a question comes back, by level ---------- */
  const DAYS = [0, 1, 3, 7, 14, 30];
  const recs = key => (((X.S().qf || {})[key]) || {}).q || {};
  const due = r => r[0] === 0 || now() - r[1] >= DAYS[Math.min(r[0], 5)] * 1440;
  function note(key, code, lv) { const S = X.S(), Q = S.qf = S.qf || {}, k = Q[key] = Q[key] || { q: {} }; k.t = Date.now(); k.q[code] = [lv, now()]; X.save(); }
  // known = the last answer was right (a question whose words were changed since is not counted when the questions are loaded)
  function known(mid, f) {
    return live(mid, f).reduce((t, [s, c, n]) => { const r = recs(`${mid}-${s}-${c}`), d = D(mid), ids = d ? d[s][c].map(q => q[0]) : Object.keys(r); return t + Math.min(n, ids.filter(i => r[i] && r[i][0] > 0).length); }, 0);
  }
  // an answer given on another page (weak.js): same levels as in a round
  function mark(key, code, good) { const r = recs(key)[code], lv = r ? r[0] : -1; if (!good || lv < 1 || due(r)) note(key, code, !good ? 0 : lv < 0 ? 2 : Math.min(5, lv + 1)); }
  // two devices: question by question, the last answer wins
  function merge(A, B) {
    for (const [k, b] of Object.entries(B || {})) {
      if (!b || typeof b.q !== 'object' || !b.q) continue;
      const a = A[k] = A[k] || { t: 0, q: {} }; a.t = Math.max(a.t || 0, b.t || 0);
      for (const [i, r] of Object.entries(b.q)) if (Array.isArray(r) && (!a.q[i] || r[1] > a.q[i][1])) a.q[i] = r;
    }
  }
  // a reset: the answers given before r0 go
  function drop(o, r0) { for (const [k, a] of Object.entries(o)) { if (!a || !a.q) { delete o[k]; continue; } for (const [i, r] of Object.entries(a.q)) if (!Array.isArray(r) || r[1] * 6e4 < r0 - 6e4) delete a.q[i]; if (!Object.keys(a.q).length) delete o[k]; } }

  /* ---------- the slides that say it: buttons, opened full screen over the round ---------- */
  function source(key, sl) {
    if (!sl) return '';
    if (sl === 'exam') return '<span class="qf-src"><span>From a past exam, not on a slide</span></span>';
    const [mid, sid, cid] = key.split('-');
    return `<span class="qf-src">${sl.split(',').map(s => {
      const [a, b] = s.split(':'), c = b ? a : cid, i = b || a, d = X.deck(mid, sid, c), t = `${d && d.u || 'Slide'} ${i}${b ? ' of ' + X.esc(c) : ''}`;
      return d ? `<button type="button" data-qfs="${mid}|${sid}|${X.esc(c)}|${i}">${t}</button>` : `<span>${t}</span>`; }).join('')}</span>`;
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-qfs]'); if (b && X) { const [m, s, c, i] = b.dataset.qfs.split('|'); X.slide(m, s, c, +i); } });

  /* ---------- links from the other pages ---------- */
  function link(mid, f) {
    const n = count(mid, f); if (!n) return '';
    return `<a class="shlk qf-lk" href="#/quick/${mid}${f ? '/' + f : ''}"><b>Quick fire</b><span>${n} short questions against the clock, one right answer. What you miss comes back.</span></a>`;
  }

  /* ---------- settings, kept on the device ---------- */
  const NS = [10, 20, 40], SP = [['slow', 'Slow', 1.6], ['normal', 'Normal', 1], ['fast', 'Fast', .7]];
  const P = (() => { let p = {}; try { p = JSON.parse(localStorage.getItem('efm2-quick')) || {}; } catch (e) { } return { n: NS.includes(p.n) ? p.n : 20, sp: SP.some(x => x[0] === p.sp) ? p.sp : 'normal' }; })();
  const keep = () => { try { localStorage.setItem('efm2-quick', JSON.stringify(P)); } catch (e) { } };
  // seconds for a question: the time to read it, then a few to answer
  const plain = t => t.replace(/<[^>]+>/g, '').replace(/&\w+;/g, ' ');
  const secs = q => { const w = plain(q[1] + ' ' + q[2].join(' ')).split(/\s+/).length; return Math.round(Math.min(18, Math.max(8, 5 + w * .3)) * SP.find(x => x[0] === P.sp)[2]); };

  /* ---------- the questions of a round ---------- */
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // the chapters take turns, so that a long one does not fill the round
  const turns = l => { const by = new Map(); l.forEach(x => { by.has(x.key) ? by.get(x.key).push(x) : by.set(x.key, [x]); }); const L = mix([...by.values()]), out = []; for (let k = 0; L.some(g => g.length > k); k++) for (const g of L) if (g[k]) out.push(g[k]); return out; };
  function pick(mid, f, n) {
    const all = mix(live(mid, f).flatMap(([s, c]) => { const key = `${mid}-${s}-${c}`, r = recs(key); return D(mid)[s][c].map(q => ({ key, s, c, q, r: r[q[0]] })); }));
    const back = turns(all.filter(x => x.r && due(x.r) && !x.r[0])).concat(turns(all.filter(x => x.r && due(x.r) && x.r[0]))), fresh = turns(all.filter(x => !x.r));
    const rest = all.filter(x => x.r && !due(x.r)).sort((a, b) => (a.r[1] + DAYS[Math.min(a.r[0], 5)] * 1440) - (b.r[1] + DAYS[Math.min(b.r[0], 5)] * 1440));
    // at most 60 % of old ones while there are new ones: the chapter goes on
    const nb = Math.min(back.length, Math.max(Math.ceil(n * .6), n - fresh.length));
    return mix(back.slice(0, nb).concat(fresh.slice(0, n - nb), rest).slice(0, n));
  }

  /* ---------- a round ---------- */
  let STOP = null;   // ends the round on the screen: its clock and its keys
  function stop() { if (STOP) { STOP(); STOP = null; } }
  const busy = () => !!STOP && !!$('#qfr');
  function round(mid, f, Q0) {
    stop();
    const Q = Q0.map(x => ({ ...x })), total = Q.length, one = !!split(f)[1], miss = []; let i = 0, ok = 0, row = 0, best = 0, first = 0, raf = 0, timer = 0, state = '';
    const app = $('#app');
    const quit = () => { cancelAnimationFrame(raf); clearTimeout(timer); document.removeEventListener('keydown', key); };
    STOP = quit;
    app.innerHTML = `<div class="qf-r" id="qfr"><div class="qf-h"><button class="btn" type="button" data-x>Stop</button><span class="qf-p" role="img"><i></i></span><span class="qf-c"></span><span class="qf-s" hidden></span></div>
      <div class="qf-k" tabindex="-1"></div></div>`;
    const box = $('#qfr'), K = $('.qf-k', box);
    $('[data-x]', box).onclick = () => first ? end() : view(mid, f);
    const head = () => {
      $('.qf-p i', box).style.width = 100 * first / total + '%'; $('.qf-p', box).setAttribute('aria-label', `${first} of ${total} questions done`);
      $('.qf-c', box).textContent = `${Math.min(first + (Q[i] && Q[i].again || state ? 0 : 1), total)} / ${total}`;
      const s = $('.qf-s', box); s.hidden = row < 3; s.textContent = row + ' in a row';
    };
    const ask = () => {
      const x = Q[i], q = x.q; state = '';
      // a new order each time, and never the same place as the last time this question was seen
      let o = mix([0, 1, 2, 3]); while (x.at === o.indexOf(0)) o = mix(o); x.at = o.indexOf(0); x.o = o;
      const T = secs(q) * 1000; let left = T, last = 0;
      K.innerHTML = `<div class="qf-t" aria-hidden="true"><i></i></div>
        <p class="qf-w"><span class="code">${X.esc(x.c)}</span>${x.again ? '<em>Again</em>' : ''}<b class="qf-n" aria-hidden="true">${Math.ceil(T / 1000)}</b></p>
        <p class="qf-q">${q[1]}</p>
        <div class="qf-o">${o.map((k, j) => `<button type="button" data-o="${j}"><kbd aria-hidden="true">${j + 1}</kbd><span>${q[2][k]}</span></button>`).join('')}</div><div class="qf-f" role="status"></div>`;
      $$('[data-o]', K).forEach(b => b.onclick = () => answer(+b.dataset.o));
      const bar = $('.qf-t i', K), num = $('.qf-n', K), t = $('.qf-t', K);
      // the clock runs on drawn frames only: it waits when the page is hidden
      const step = at => {
        if (!box.isConnected) return quit(); if (state) return;
        if (last) left -= Math.min(at - last, 250); last = at;
        bar.style.transform = `scaleX(${Math.max(0, left / T)})`; const s = Math.max(0, Math.ceil(left / 1000)); if (num.textContent !== String(s)) num.textContent = s;
        t.classList.toggle('low', left < T * .3); num.classList.toggle('low', left < T * .3);
        if (left <= 0) return answer(-1);
        raf = requestAnimationFrame(step);
      };
      cancelAnimationFrame(raf); raf = requestAnimationFrame(step); head();
      K.focus({ preventScroll: true });
    };
    const answer = j => {
      if (state) return; state = 'done'; cancelAnimationFrame(raf);
      const x = Q[i], q = x.q, good = j >= 0 && x.o[j] === 0, lv = x.r ? x.r[0] : -1;
      $$('[data-o]', K).forEach(b => { const n = +b.dataset.o; b.disabled = true; if (x.o[n] === 0) b.classList.add('ok'); else if (n === j) b.classList.add('ko'); });
      if (!x.again) { first++; if (good) ok++; else miss.push(x); }
      if (good) { row++; best = Math.max(best, row); } else row = 0;
      // right at the first try: up one level (a new one starts at 2, it comes back in 3 days); right after a miss: tomorrow
      const to = !good ? 0 : x.again ? 1 : lv < 0 ? 2 : Math.min(5, lv + 1);
      // training again before its day does not push a known question further away
      if (!good || x.again || lv < 1 || due(x.r)) note(x.key, q[0], to);
      if (!good && (x.tries || 0) < 3) Q.splice(Math.min(Q.length, i + 4), 0, { ...x, again: 1, tries: (x.tries || 0) + 1 });
      head();
      const F = window.EFM2FLAG, flag = `<div class="fl-at">${F.btn(`qf:${x.key}:${q[0]}`, { m: mid, c: x.c, q: F.plain(q[1]), a: F.plain(q[2][0]), k: 'Quick fire', h: `#/quick/${mid}/${x.s}-${encodeURIComponent(x.c)}` })}</div>`;
      const src = source(x.key, q[4]), wait = () => { const n = $('[data-n]', K); n.onclick = next; n.focus({ preventScroll: true }); };
      if (good) {
        $('.qf-f', K).innerHTML = `<p class="qf-y">Right</p>${src}${flag}`; timer = setTimeout(next, 750);
        // the slide was asked for: the round waits
        // (or a mistake is being reported)
        const s = $('.qf-f', K); s.onclick = e => { if (!s.isConnected || !e.target.closest('button') || $('[data-n]', K)) return; clearTimeout(timer); $('.fl-at', s).insertAdjacentHTML('beforebegin', '<button class="btn go" type="button" data-n>Next</button>'); wait(); };
        return;
      }
      $('.qf-f', K).innerHTML = `<p class="qf-z">${j < 0 ? 'Too late' : 'No'}: <b>${q[2][0]}</b></p><p>${q[3]}</p>${src}<button class="btn go" type="button" data-n>Next</button>${flag}`;
      wait(); const n = $('[data-n]', K);
      const over = n.getBoundingClientRect().bottom - innerHeight + ($('#tabbar') && $('#tabbar').offsetHeight || 0) + 16; if (over > 0) scrollBy({ top: over, behavior: 'smooth' });
    };
    const next = () => { clearTimeout(timer); if (!box.isConnected) return quit(); i++; if (i < Q.length) { ask(); if (box.getBoundingClientRect().top < 0) scrollTo(0, 0); } else end(); };
    function key(e) {
      if (!box.isConnected) return quit(); if (e.ctrlKey || e.metaKey || e.altKey) return;
      const n = +e.key; if (!state && n >= 1 && n <= 4) { e.preventDefault(); answer(n - 1); }
    }
    document.addEventListener('keydown', key);
    const end = () => {
      stop(); const p = first ? ok / first : 0, all = count(mid, f), kn = known(mid, f);
      app.innerHTML = `<div class="qf-r qf-e" id="qfr" tabindex="-1"><p class="qf-sc"><b>${ok} / ${first}</b><span>${p === 1 ? 'All right at the first try.' : p >= .8 ? 'Solid. The missed ones will come back.' : p >= .5 ? 'Good start. Go again while it is fresh.' : 'Read the summary once, then go again.'}</span></p>
        <p class="qf-m"><span class="qf-b" aria-hidden="true"><i style="width:${100 * kn / all}%"></i></span>${kn} of ${many(all, 'question')} known here${best >= 5 ? `, best run ${best} in a row` : ''}</p>
        <p class="qf-a"><button class="btn go" type="button" data-a>Next round</button><button class="btn" type="button" data-b>Back to the list</button>${one ? `<a class="btn" href="${X.subLink(mid, split(f)[0])}/summary/${encodeURIComponent(split(f)[1])}">Course summary</a>` : ''}</p>
        ${miss.length ? `<h2 class="sec">Missed</h2><ul class="qf-l">${miss.map(x => `<li><span class="code">${X.esc(x.c)}</span><p>${x.q[1]} <b>${x.q[2][0]}</b></p><small>${x.q[3]}${source(x.key, x.q[4])}</small></li>`).join('')}</ul>` : ''}</div>`;
      $('[data-a]', app).onclick = () => round(mid, f, pick(mid, f, P.n)); $('[data-b]', app).onclick = () => view(mid, f);
      $('#qfr').focus({ preventScroll: true }); scrollTo(0, 0);
    };
    ask(); scrollTo(0, 0);
  }

  /* ---------- pages ---------- */
  function view(mid, f) {
    stop();
    const mods = Object.keys(IX).filter(m => X.DATA[m]);
    if (!mods.length) return X.home();
    if (!mid || !mods.includes(mid)) { location.replace('#/quick/' + X.next(mods)); return; }
    if (f && !has(mid, f)) { location.replace('#/quick/' + mid); return; }
    const tok = location.hash;
    if (D(mid)) return page(mid, f);
    $('#app').innerHTML = window.EFM2LOAD.html('Opening the questions');
    window.EFM2LOAD.wait(need(mid)).then(() => { if (location.hash === tok) page(mid, f); }, () => {
      if (location.hash !== tok) return;
      $('#app').innerHTML = '<div class="soonbox"><div><b>The questions did not load.</b><p>Check your connection.</p><p><button class="btn go" type="button">Try again</button></p></div></div>';
      $('#app .btn').onclick = () => view(mid, f);
    });
  }
  const meter = (k, n) => `<span class="qf-b" aria-hidden="true"><i style="width:${n ? 100 * k / n : 0}%"></i></span>`;
  function page(mid, f) {
    const m = X.DATA[mid], mm = X.modMeta(mid), esc = X.esc, [sid, cid] = split(f), sb = m.subs.find(x => x.id === sid), col = X.tc((sb || mm).color || mm.color);
    const cr = [X.C_S3, [mm.title, '#/s3/' + mid], ['Quick fire', '#/quick/' + mid]]; if (cid) cr.push([cid, location.hash]);
    X.setNav('home'); X.crumbs(cr);
    const n = count(mid, f), k = known(mid, f), subs = m.subs.filter(x => has(mid, x.id)), title = cid ? `<span class="code">${esc(cid)}</span> ${esc(X.sumTitle(mid, sid, cid))}` : 'Quick fire';
    const seg = (id, lab, opts, v) => `<div class="qf-set"><span id="qf-${id}">${lab}</span><div class="seg" role="group" aria-labelledby="qf-${id}">${opts.map(([x, t]) => `<button type="button" data-${id}="${x}" class="${x === v ? 'on' : ''}" aria-pressed="${x === v}">${t}</button>`).join('')}</div></div>`;
    $('#app').innerHTML = `<header class="phead" style="--mc:${col}"><p class="when">${esc(mm.title)}${cid ? ' · Quick fire' : sb ? ' · ' + esc(sb.title) : ''}</p><h1>${title}</h1><p>One right answer, a few seconds. A missed question comes back in the round, then on the next days.</p></header>
      <section class="qf-go" style="--cc:${col}"><div class="qf-g1"><p><b>${k}</b> of ${n} known</p>${meter(k, n)}</div>
        ${seg('n', 'Questions', NS.map(x => [x, x]), P.n)}${seg('sp', 'Speed', SP, P.sp)}
        <button class="btn go" type="button" data-go>Start</button></section>
      ${mid && Object.keys(IX).length > 1 && !f ? `<nav class="qf-subs" aria-label="Modules">${Object.keys(IX).filter(x => X.DATA[x]).map(x => { const y = X.modMeta(x); return `<a href="#/quick/${x}"${x === mid ? ' class="on" aria-current="true"' : ''} style="--cc:${X.tc(y.color)}">${esc(y.short)}</a>`; }).join('')}</nav>` : ''}
      ${cid ? `<p class="qf-ot"><a href="${X.subLink(mid, sid)}/summary/${encodeURIComponent(cid)}">Open the course summary</a><a href="#/quick/${mid}/${sid}">Every chapter of ${esc(sb ? sb.title : mm.title)}</a></p>` : subs.filter(x => !sid || x.id === sid).map(x => `<h2 class="sec qf-h2"${subs.length < 2 ? ' hidden' : ''}>${sid ? esc(x.title) : `<a href="#/quick/${mid}/${x.id}">${esc(x.title)}</a>`}</h2>
        <ul class="qf-i" style="--cc:${X.tc(x.color || mm.color)}">${list(mid, x.id).map(([s, c, q]) => { const y = known(mid, s + '-' + c);
          return `<li><a href="#/quick/${mid}/${s}-${c}"><span class="code">${esc(c)}</span><span class="t"><b>${esc(X.sumTitle(mid, s, c))}</b>${X.finB(mid, c)}</span>${meter(y, q)}<span class="n">${y ? `${y} / ${q}` : many(q, 'question')}</span></a></li>`; }).join('')}</ul>`).join('')}`;
    const app = $('#app'), set = (a, fn) => $$(`[data-${a}]`, app).forEach(b => b.onclick = () => { fn(b.dataset[a]); keep(); $$(`[data-${a}]`, app).forEach(y => { y.classList.toggle('on', y === b); y.setAttribute('aria-pressed', y === b); }); });
    set('n', v => { P.n = +v; }); set('sp', v => { P.sp = v; });
    $('[data-go]', app).onclick = () => round(mid, f, pick(mid, f, P.n));
  }

  return { init(x) { X = x; }, view, stop, busy, link, has, count, merge, drop, need, data: D, due, mark, source };
})();
