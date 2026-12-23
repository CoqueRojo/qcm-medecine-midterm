/* EFM2 · "Label the diagrams" (#/lab), asked by SAM on 21 Dec 2026.
   The real figures of the lectures with their printed labels covered: name every label, then see the original ones.
   Two ways: pick each name from the word bank, or say it from memory and uncover it.
   Data: labels/index.js (counts, loaded with the site) and labels/<module>.js (boxes and answers, loaded with the first diagram),
   both written by build/labels/emit.py. app.js calls EFM2LAB.init() with its helpers and routes #/lab/... to view().
   Progress: S.lab[<diagram>] = { t, n: labels asked, ok: right the last time, b: best, c: times done }. */
window.EFM2LAB = (() => {
  const IX = window.EFM2_LABIX || {};
  let X = null, Q = null;                      // X: helpers of app.js, Q: the diagram being done
  const V = () => encodeURIComponent(window.EFM2_V || '');
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const st = k => (X.S().lab || {})[k] || null;
  const inScope = (c, f) => !f || c === f || c.startsWith(f + '-');     // f: a part (neuro) or a chapter (neuro-N3)
  const list = (mid, f) => Object.entries(IX[mid] || {}).filter(([c]) => inScope(c, f)).flatMap(([, l]) => l);
  const sum = (mid, f) => { const l = list(mid, f), d = l.filter(x => st(x[0])); return { n: l.length, labels: l.reduce((t, x) => t + x[1], 0), done: d.length, full: d.filter(x => st(x[0]).ok >= st(x[0]).n).length }; };
  const has = (mid, f) => list(mid, f).length > 0;
  const chCode = c => c.slice(c.indexOf('-') + 1), subOf = c => c.slice(0, c.indexOf('-'));

  /* ---------- the data of a module, loaded once ---------- */
  const _p = {};
  function need(mid) {
    if ((window.EFM2_LABELS || {})[mid]) return Promise.resolve();
    return _p[mid] = _p[mid] || window.EFM2LOAD.script(`labels/${mid}.js?v=${V()}`).catch(e => { delete _p[mid]; throw e; });
  }
  const all = mid => (window.EFM2_LABELS || {})[mid] || [];
  const mode = () => { try { return localStorage.getItem('efm2-labm') === 'mem' ? 'mem' : 'bank'; } catch (e) { return 'bank'; } };

  /* ---------- links from the other pages ---------- */
  function link(mid, f) {
    if (!has(mid, f)) return '';
    const s = sum(mid, f);
    return `<a class="shlk lbx-lk" href="#/lab/${mid}${f ? '/' + f : ''}"><b>Label the diagrams</b><span>${s.n} figure${s.n > 1 ? 's' : ''} from the lectures with the ${s.labels} labels covered: name them all${s.done ? `. ${s.done} of ${s.n} done` : ''}</span></a>`;
  }
  // in a chapter, next to its questions
  function chLink(mid, c) {
    if (!has(mid, c)) return '';
    const s = sum(mid, c);
    return `<a class="tbig lbx-tb" href="#/lab/${mid}/${c}"><b>Label ${s.n > 1 ? 'the ' + s.n + ' diagrams' : 'the diagram'} of this chapter</b><span>${s.labels} labels covered on the course figures. ${s.done ? `${s.done} of ${s.n} done` : 'Not started'}</span></a>`;
  }

  /* ---------- pages ---------- */
  function wait() { $('#app').innerHTML = window.EFM2LOAD.html('Opening the diagrams'); }
  function view(mid, f) {
    stop();
    const mods = Object.keys(IX).filter(m => X.DATA[m]);
    if (!mods.length) return X.home();
    if (!mid || !mods.includes(mid)) { location.replace('#/lab/' + mods[0]); return; }
    const tok = location.hash, fig = f && !has(mid, f);     // not a part, not a chapter: a diagram
    if (fig && !list(mid).some(x => x[0] === f)) { location.replace('#/lab/' + mid); return; }
    if (!all(mid).length) {
      wait();
      return window.EFM2LOAD.wait(need(mid)).then(() => { if (location.hash === tok) view(mid, f); }, () => {
        if (location.hash !== tok) return;
        $('#app').innerHTML = '<div class="lbx-err"><p>The diagrams did not load. Check the connection.</p><button class="btn go" type="button">Try again</button></div>';
        $('#app .btn').onclick = () => view(mid, f);
      });
    }
    fig ? play(mid, all(mid).find(x => x.k === f)) : index(mid, f);
  }
  const crumb = (mid, f, t) => {
    const mm = X.modMeta(mid), l = [X.C_S3, [mm.title, '#/s3/' + mid], ['Label the diagrams', '#/lab/' + mid]];
    if (f && f.includes('-')) l.push([chCode(f), `#/lab/${mid}/${f}`]);
    if (t) l.push([t, location.hash]);
    X.crumbs(l);
  };
  const badge = k => { const r = st(k); return !r ? '' : r.ok >= r.n ? '<em class="lbx-s ok">All right</em>' : `<em class="lbx-s">${r.ok} / ${r.n}</em>`; };
  let SHOW = 'all';                            // all · new · redo, kept while the site is open
  function index(mid, f) {
    const m = X.DATA[mid], mm = X.modMeta(mid), s = sum(mid, f), esc = X.esc, F = all(mid).filter(x => inScope(x.c, f));
    const one = f && f.includes('-'), sid = f ? (one ? subOf(f) : f) : '';
    X.setNav('home'); crumb(mid, f);
    const want = x => SHOW === 'all' || (SHOW === 'new' ? !st(x.k) : st(x.k) && st(x.k).ok < st(x.k).n);
    const next = F.find(x => !st(x.k)) || F.find(x => st(x.k).ok < st(x.k).n) || F[0];
    const t = one ? X.sumTitle(mid, sid, chCode(f)) : sid ? (m.subs.find(x => x.id === sid) || {}).title : '';
    let h = `<header class="phead" style="--mc:${X.tc(((m.subs.find(x => x.id === sid)) || mm).color || mm.color)}"><p class="when">${esc(mm.title)}${t ? ' · ' + esc(one ? chCode(f) + ' ' + t : t) : ''}</p><h1>Label the diagrams</h1>
      <p>The figures of the lectures with their labels covered. Name every label, then uncover the real ones. ${s.n} figure${s.n > 1 ? 's' : ''}, ${s.labels} labels${s.done ? ` · ${s.done} done, ${s.full} without a mistake` : ''}.</p>
      <p class="lbx-go"><a class="btn go big" href="#/lab/${mid}/${next.k}">${s.done ? 'Continue' : 'Start'}</a>${f ? `<a class="btn" href="#/lab/${mid}">All of ${esc(mm.short)}</a>` : ''}</p></header>`;
    if (!one) h += `<nav class="lbx-subs" aria-label="Parts">${m.subs.filter(x => has(mid, x.id)).map(x => `<a href="#/lab/${mid}${sid === x.id ? '' : '/' + x.id}" class="${sid === x.id ? 'on' : ''}"${sid === x.id ? ' aria-current="true"' : ''} style="--cc:${X.tc(x.color)}">${esc(x.title)}<small>${sum(mid, x.id).done}/${sum(mid, x.id).n}</small></a>`).join('')}</nav>`;
    h += `<div class="seg lbx-seg" role="group" aria-label="Show">${[['all', 'All'], ['new', 'Not done'], ['redo', 'With mistakes']].map(([k, l]) => `<button type="button" data-show="${k}" aria-pressed="${SHOW === k}" class="${SHOW === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    let n = 0;
    for (const sb of m.subs) {
      const L = F.filter(x => subOf(x.c) === sb.id && want(x)); if (!L.length) continue; n += L.length;
      if (!f) h += `<h2 class="sec">${esc(sb.title)} <small>${esc(sb.prof)}</small></h2>`;
      for (const c of [...new Set(L.map(x => x.c))]) h += `<section class="lbx-ch" style="--cc:${X.tc(sb.color)}">${one ? '' : `<h3><a href="#/lab/${mid}/${c}"><span class="code">${esc(chCode(c))}</span>${esc(X.sumTitle(mid, sb.id, chCode(c)))}</a>${X.finB(mid, chCode(c))}</h3>`}
        <ul class="lbx-grid">${L.filter(x => x.c === c).map(x => `<li><a href="#/lab/${mid}/${x.k}"><span class="lbx-th"><img src="labels/t/${x.k}.webp?v=${V()}" alt="" loading="lazy" decoding="async"></span><b>${esc(x.t)}</b><span class="lbx-m">${asked(x).length} labels${badge(x.k)}</span></a></li>`).join('')}</ul></section>`;
    }
    if (!n) h += `<p class="lbx-none">${SHOW === 'new' ? 'You have done every figure here.' : 'No figure with a mistake here.'}</p>`;
    $('#app').innerHTML = h;
    $$('[data-show]').forEach(b => b.onclick = () => { SHOW = b.dataset.show; index(mid, f); });
  }
  const asked = x => x.a.map((_, i) => i).filter(i => !(x.x || []).includes(i));

  /* ---------- one diagram ---------- */
  const same = (a, b) => a.toLowerCase() === b.toLowerCase();
  function source(mid, x) {
    const D = window.EFM2_DECKS || {}, k = Object.values(D).find(v => v.d === x.d), s = (window.EFM2_SUMSRC || {})[mid + '-' + x.c];
    const e = Array.isArray(s) ? s[0] : s, f = k ? k.f : e && e.f;
    return f ? `${f.replace(/[ .]+(pdf|pptx?)$/i, '').trim()}, slide ${x.n}` : '';
  }
  function play(mid, x, only) {
    // only: the labels to ask again (the missed ones); the others show their real label
    Q = { mid, x, m: mode(), ask: only || asked(x), again: !!only, ans: {}, i: 0, done: false, z: 0 };
    const F = all(mid), p = F.indexOf(x), esc = X.esc, sb = X.DATA[mid].subs.find(s => s.id === subOf(x.c)) || {};
    X.setNav('home'); crumb(mid, x.c, x.t);
    const W = {}; Q.ask.forEach(i => { const a = x.a[i], k = Object.keys(W).find(w => same(w, a)) || a; W[k] = (W[k] || 0) + 1; });
    Q.words = Object.entries(W).sort((a, b) => a[0].localeCompare(b[0]));
    $('#app').innerHTML = `<article class="lbx" style="--cc:${X.tc(sb.color)}">
      <header class="lbx-h"><div><p class="lbx-k"><a href="#/lab/${mid}/${x.c}"><i aria-hidden="true">‹</i><span class="code">${esc(chCode(x.c))}</span><span>${esc(X.sumTitle(mid, sb.id, chCode(x.c)))}</span></a></p><h1>${esc(x.t)}</h1></div>
        <nav class="lbx-pn" aria-label="Other diagrams">${p > 0 ? `<a class="btn" href="#/lab/${mid}/${F[p - 1].k}" aria-label="Previous diagram">←</a>` : ''}${p < F.length - 1 ? `<a class="btn" href="#/lab/${mid}/${F[p + 1].k}" aria-label="Next diagram">→</a>` : ''}</nav></header>
      <div class="lbx-w"><div class="lbx-l"><div class="lbx-st" id="lbxst" tabindex="-1"><div class="lbx-im" id="lbxim" style="--ar:${x.w / x.h}"><img width="${x.w}" height="${x.h}" alt="${esc(x.t)}, labels covered" draggable="false">${x.b.map((b, i) => `<button type="button" class="lbx-b" data-i="${i}" style="left:${b[0] / 100}%;top:${b[1] / 100}%;width:${b[2] / 100}%;height:${b[3] / 100}%"></button>`).join('')}</div></div>
        <div class="lbx-bar"><div class="lbx-n" id="lbxn"></div><div class="lbx-zm"><button class="btn" type="button" data-z="-1" aria-label="Zoom out">−</button><button class="btn" type="button" data-z="1" aria-label="Zoom in">+</button></div></div></div>
      <div class="lbx-p" id="lbxp"></div></div>
      </article>`;
    const im = $('#lbxim img');
const src = `labels/${x.k}.webp?v=${V()}`;
    // the figure: a bar over its place while it comes; one more try by itself, then a button
    const pic = (u, again) => {
      const r = window.EFM2LOAD.img(u), show = () => { im.src = u; };
      if (r.ok) return show();
      let off = null; const t = setTimeout(() => { if (im.isConnected) off = window.EFM2LOAD.mini($('#lbxim'), () => r.p, 'Figure'); }, 200), end = () => { clearTimeout(t); if (off) off(); };
      r.done.then(() => { end(); show(); }, () => {
        end(); if (!im.isConnected) return;
        if (!again) { setTimeout(() => { if (im.isConnected) pic(u + '&r=1', true); }, 900); return; }
        $('#lbxp').innerHTML = '<div class="lbx-err"><p>The figure did not load. Check the connection.</p><button class="btn go" type="button">Try again</button></div>'; $('#lbxp .btn').onclick = () => view(mid, x.k);
      });
    };
    pic(src);
    $$('.lbx-b').forEach(b => b.onclick = () => tap(+b.dataset.i));
    $$('[data-z]').forEach(b => b.onclick = () => zoom(Q.z * (b.dataset.z > 0 ? 1.35 : 1 / 1.35), true));
    pinch($('#lbxst'));
    addEventListener('resize', size); document.addEventListener('keydown', key);
    size(); draw();
  }
  function stop() { Q = null; removeEventListener('resize', size); document.removeEventListener('keydown', key); }

  /* the figure fits its frame; on a small screen it opens larger, so that the numbers can be read, and follows the label asked */
  function fit() {
    const s = $('#lbxst'); if (!s) return 0;
    const ar = Q.x.w / Q.x.h, w = s.clientWidth;
    return Math.min(w, maxH() * ar);
  }
  // the same limits as in v4.css: one screen on a phone, side by side when it is turned
  const maxH = () => innerHeight <= 520 ? Math.max(170, innerHeight - 112) : innerWidth < 900 ? Math.max(200, innerHeight * .4) : Math.max(320, innerHeight - 250);
  function size() {
    if (!Q || !$('#lbxst')) return;
    const f = fit(); Q.f = f;
    const hs = Q.ask.map(i => Q.x.b[i][3] / 1e4 * f * Q.x.h / Q.x.w).sort((a, b) => a - b), mid = hs[hs.length >> 1] || 20;
    if (!Q.user) Q.z = Math.min(2.6, Math.max(1, 15 / mid));
    zoom(Q.z);
  }
  function zoom(z, user) {
    if (!Q) return;
    const s = $('#lbxst'), im = $('#lbxim'); if (!s) return;
    if (user) Q.user = true;
    const cx = (s.scrollLeft + s.clientWidth / 2) / im.offsetWidth, cy = (s.scrollTop + s.clientHeight / 2) / im.offsetHeight;
    Q.z = Math.min(4, Math.max(1, z)); const w = Q.f * Q.z, h = w * Q.x.h / Q.x.w;
    im.style.width = w + 'px'; im.style.height = h + 'px';
    s.style.height = Math.min(h, Math.max(Q.f * Q.x.h / Q.x.w, Math.min(maxH(), h))) + 'px';
    s.classList.toggle('pan', Q.z > 1.01);
    s.scrollLeft = cx * w - s.clientWidth / 2; s.scrollTop = cy * h - s.clientHeight / 2;
    $$('.lbx-b').forEach(text);
    const zb = $$('[data-z]'); zb[0].disabled = Q.z <= 1.01; zb[1].disabled = Q.z >= 3.99;
    if (!user) follow(true);
  }
  // two fingers zoom the figure, not the page
  function pinch(el) {
    let d0 = 0, z0 = 1; const d = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    el.addEventListener('touchstart', e => { if (e.touches.length === 2 && Q) { d0 = d(e.touches); z0 = Q.z; } }, { passive: true });
    el.addEventListener('touchmove', e => { if (e.touches.length === 2 && d0 && Q) { e.preventDefault(); zoom(z0 * d(e.touches) / d0, true); } }, { passive: false });
    el.addEventListener('touchend', () => { d0 = 0; });
  }
  function follow(now) {
    const s = $('#lbxst'), b = Q && !Q.done && $(`.lbx-b[data-i="${Q.ask[Q.i]}"]`); if (!b || !s.classList.contains('pan')) return;
    const l = b.offsetLeft + b.offsetWidth / 2 - s.clientWidth / 2, t = b.offsetTop + b.offsetHeight / 2 - s.clientHeight / 2;
    const calm = now || matchMedia('(prefers-reduced-motion: reduce)').matches;
    s.scrollTo({ left: l, top: t, behavior: calm ? 'auto' : 'smooth' });
  }
  // the biggest text that fits its box; a longer one is cut (its full name is in the word bank)
  function text(b) {
    if (!b.firstChild) return;
    const h = b.clientHeight, lo = b.classList.contains('num') ? 6 : 9; b.classList.remove('cut');
    let f = Math.min(14, Math.max(lo, h * .8)); b.style.fontSize = f + 'px';
    const over = () => b.scrollHeight > h + 1 || b.scrollWidth > b.clientWidth + 1;
    while (f > lo && over()) b.style.fontSize = (f -= .5) + 'px';
    if (!b.classList.contains('num') && over()) { b.classList.add('cut'); b.style.lineHeight = h + 'px'; b.style.fontSize = Math.min(12, Math.max(7, h * .72)) + 'px'; } else b.style.lineHeight = '';
  }
  const num = i => Q.ask.indexOf(i) + 1;
  const right = i => Q.m === 'mem' ? Q.ans[i] === true : Q.ans[i] != null && same(Q.ans[i], Q.x.a[i]);
  function boxes() {
    const { x } = Q;
    $$('.lbx-b').forEach(b => {
      const i = +b.dataset.i, n = num(i), a = Q.ans[i]; let c = 'lbx-b', t = '', l = '';
      if (!n) { const hid = (x.x || []).includes(i); c += hid ? ' hid' : ' open'; b.disabled = true; l = hid ? 'Covered, not asked' : x.a[i]; }
      else if (Q.done) { c += right(i) ? ' open ok' : ' open bad'; l = `${n}: ${x.a[i]}, ${right(i) ? 'right' : 'missed'}`; }
      else {
        if (i === Q.ask[Q.i]) c += ' cur';
        if (Q.m === 'mem' && (Q.up === i || a != null)) { c += ' open' + (a == null ? '' : a ? ' ok' : ' bad'); l = `${n}: ${x.a[i]}`; }
        else if (Q.m === 'bank' && a != null) { c += ' set'; t = a; l = `Label ${n}: ${a}`; }
        else { c += ' num'; t = n; l = `Label ${n}, not named yet`; }
      }
      b.className = c; b.setAttribute('aria-label', l); b.dataset.n = n || '';
      if (b.textContent !== String(t)) b.textContent = t; if (t !== '') text(b); 
    });
  }
  function draw() { boxes(); nav(); Q.done ? result() : Q.m === 'mem' ? memory() : bank(); follow(); }
  const seg = () => `<div class="seg lbx-md" role="group" aria-label="How to answer">${[['bank', 'Word bank'], ['mem', 'From memory']].map(([k, t]) => `<button type="button" data-md="${k}" aria-pressed="${Q.m === k}" class="${Q.m === k ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const nav = () => $('#lbxn').innerHTML = Q.done ? '<b>The real labels</b>' : `<button class="btn" type="button" data-go="-1" aria-label="Previous label">‹</button><b aria-live="polite">Label ${Q.i + 1} <span>of ${Q.ask.length}</span></b><button class="btn" type="button" data-go="1" aria-label="Next label">›</button>`;
  function common() {
    $$('[data-md]').forEach(b => b.onclick = () => { if (b.dataset.md === Q.m) return; try { localStorage.setItem('efm2-labm', b.dataset.md); } catch (e) { } play(Q.mid, Q.x, Q.again ? Q.ask : null); });
    $$('[data-go]').forEach(b => b.onclick = () => go(+b.dataset.go));
  }
  const go = d => { Q.i = (Q.i + d + Q.ask.length) % Q.ask.length; Q.up = null; draw(); };
  const nextEmpty = () => { for (let k = 1; k <= Q.ask.length; k++) { const j = (Q.i + k) % Q.ask.length; if (Q.ans[Q.ask[j]] == null) return j; } return -1; };
  function tap(i) {
    if (Q.done || !num(i)) return;
    const j = num(i) - 1;
    if (Q.m === 'mem') { if (Q.i === j && Q.up == null && Q.ans[i] == null) Q.up = i; else if (Q.i !== j) { Q.i = j; Q.up = null; } }
    else Q.i = j;
    draw();
  }
  function bank() {
    const used = w => Q.ask.filter(i => Q.ans[i] != null && same(Q.ans[i], w)).length, n = Q.ask.filter(i => Q.ans[i] != null).length, cur = Q.ans[Q.ask[Q.i]];
    const p = $('#lbxp'), sc = $('.lbx-ws', p), top = sc ? sc.scrollTop : 0, fw = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.w : null;
    p.innerHTML = `<p class="lbx-hint">Which one is it?</p>
      <ul class="lbx-ws" role="list">${Q.words.map(([w, c], k) => { const left = c - used(w), on = cur != null && same(cur, w); return `<li><button type="button" data-w="${k}" class="${on ? 'on' : left < 1 ? 'used' : ''}"${on ? ' aria-pressed="true"' : ''}>${X.esc(w)}${c > 1 ? `<small>×${c}</small>` : ''}</button></li>`; }).join('')}</ul>
      <div class="lbx-ft">${seg()}<button class="btn ${n === Q.ask.length ? 'go' : ''} big" type="button" id="lbxck"${n ? '' : ' disabled'}>Check</button><span class="small">${n} of ${Q.ask.length} named</span></div>`;
    common();
    $('.lbx-ws', p).scrollTop = top;
    $$('[data-w]', p).forEach(b => b.onclick = () => put(+b.dataset.w));
    if (fw != null) { const b = $(`[data-w="${fw}"]`, p); if (b) b.focus({ preventScroll: true }); }
    $('#lbxck').onclick = finish;
  }
  // a word already used everywhere it can go moves to this label: that is how an answer is corrected
  function put(k) {
    const [w, c] = Q.words[k], i = Q.ask[Q.i];
    if (Q.ans[i] != null && same(Q.ans[i], w)) { delete Q.ans[i]; draw(); return; }
    const at = Q.ask.filter(j => Q.ans[j] != null && same(Q.ans[j], w)); if (at.length >= c) delete Q.ans[at[0]];
    Q.ans[i] = w; const j = nextEmpty(); if (j >= 0) Q.i = j; draw();
  }
  function memory() {
    const i = Q.ask[Q.i], shown = Q.up === i || Q.ans[i] != null, n = Q.ask.filter(j => Q.ans[j] != null).length;
    $('#lbxp').innerHTML = `${shown ? `<p class="lbx-a" role="status">${X.esc(Q.x.a[i])}</p><div class="lbx-kn"><button class="btn big ok" type="button" data-kn="1">I knew it</button><button class="btn big bad" type="button" data-kn="0">I missed it</button></div>`
      : `<p class="lbx-hint">Say its name, then uncover it.</p><button class="btn go big" type="button" id="lbxup">Uncover</button>`}
      <div class="lbx-ft">${seg()}${n ? '<button class="btn" type="button" id="lbxck">See my score</button>' : ''}<span class="small">${n} of ${Q.ask.length} done</span></div>`;
    common();
    const u = $('#lbxup'); if (u) u.onclick = () => { Q.up = i; draw(); const k = $('[data-kn="1"]'); if (k) k.focus({ preventScroll: true }); };
    $$('[data-kn]').forEach(b => b.onclick = () => { Q.ans[i] = b.dataset.kn === '1'; Q.up = null; const j = nextEmpty(); if (j < 0) return finish(); Q.i = j; draw(); const k = $('#lbxup'); if (k) k.focus({ preventScroll: true }); });
    const c = $('#lbxck'); if (c) c.onclick = finish;
  }
  function finish() {
    Q.done = true; const S = X.S(), k = Q.x.k, ok = Q.ask.filter(right).length;
    // the score kept is the one of the whole figure: a second try on the missed labels does not change it
    if (!Q.again) { S.lab = S.lab || {}; const o = S.lab[k] || {}; S.lab[k] = { t: Date.now(), n: Q.ask.length, ok, b: Math.max(ok, o.n === Q.ask.length ? o.b || 0 : 0), c: (o.c || 0) + 1 }; X.save(); }
    draw(); const r = $('#lbxp'); if (r) r.scrollTop = 0; const h = $('.lbx-sc'); if (h) h.focus({ preventScroll: true });
    const n = after(); if (n) new Image().src = `labels/${n.k}.webp?v=${V()}`;
  }
  const after = () => { const F = all(Q.mid), p = F.indexOf(Q.x); return F[p + 1] || null; };
  function result() {
    const { x, ask, mid } = Q, esc = X.esc, miss = ask.filter(i => !right(i)), ok = ask.length - miss.length, n = after(), sb = subOf(x.c), code = chCode(x.c);
    $('#lbxp').innerHTML = `<div class="lbx-sc${miss.length ? '' : ' full'}" tabindex="-1" role="status"><b>${ok} / ${ask.length}</b><span>${!miss.length ? 'Every label is right.' : miss.length === 1 ? 'One label to learn again.' : miss.length + ' labels to learn again.'}</span></div>
      <div class="lbx-ac">${miss.length ? `<button class="btn go" type="button" id="lbxre">Redo the ${miss.length > 1 ? miss.length + ' missed' : 'missed one'}</button>` : ''}${n ? `<a class="btn ${miss.length ? '' : 'go'}" href="#/lab/${mid}/${n.k}">Next diagram</a>` : `<a class="btn" href="#/lab/${mid}">All the diagrams</a>`}<button class="btn" type="button" id="lbxag">Start again</button></div>
      <ol class="lbx-r">${ask.map((i, k) => { const g = right(i); return `<li class="${g ? 'ok' : 'bad'}"><button type="button" data-see="${i}"><i>${k + 1}</i><span>${esc(x.a[i])}${g ? '' : `<small>${Q.m === 'mem' ? (Q.ans[i] === false ? 'You missed it' : 'Not done') : Q.ans[i] ? 'You put: ' + esc(Q.ans[i]) : 'Left empty'}</small>`}</span></button></li>`; }).join('')}</ol>
      <p class="lbx-more">${X.chReady(mid, sb, code) ? `<a href="${X.subLink(mid, sb)}/summary/${encodeURIComponent(code)}">Read the chapter</a>` : ''}${x.d ? `<a href="slides/${x.d}/${x.n}.webp" target="_blank" rel="noopener">See the whole slide</a>` : ''}</p>${source(mid, x) ? `<p class="small lbx-src">Figure from the lecture: ${esc(source(mid, x))}.</p>` : ''}`;
    const re = $('#lbxre'); if (re) re.onclick = () => { play(mid, x, miss); };
    $('#lbxag').onclick = () => play(mid, x);
    $$('[data-see]').forEach(b => b.onclick = () => {
      $$('.lbx-b.see').forEach(y => y.classList.remove('see')); const y = $(`.lbx-b[data-i="${b.dataset.see}"]`); y.classList.add('see');
      const s = $('#lbxst'); s.scrollTo({ left: y.offsetLeft + y.offsetWidth / 2 - s.clientWidth / 2, top: y.offsetTop + y.offsetHeight / 2 - s.clientHeight / 2 });
    });
  }
  // arrows: the label before or after
  function key(e) {
    if (!Q || Q.done || !$('#lbxst') || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || document.body.classList.contains('side-open')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(e.key === 'ArrowRight' ? 1 : -1); }
  }
  return { init(h) { X = h; }, view, stop, link, chLink, has, sum };
})();
