/* EFM2 · "Key signs" (#/signs), asked by SAM on 25 Dec 2026: "learning everything takes time": for each disease, the signs that make you
   recognise it at once (to learn by heart), apart from the ones found in many diseases, and what it is taken for.
   Data: signs/index.js (what exists, loaded with the site) and signs/<module>.js (loaded with the first page that needs it), both written by
   build/signs/build.js. A sign: { n: name, k: the line to learn, c: common signs, x: not to confuse, a: 3 asked by the professor for sure,
   2 very likely (recent exam or training bank without a name), 1 in an older exam (other professor, or nobody knows), q: those questions, o: names never offered with it in the quiz, z: 1 = never in the quiz }.
   app.js calls EFM2SIGN.init(), routes #/signs/... to view() and opens each chapter summary with fill(). note() = the line of a correction.
   Progress: S.sg["<module>-<part>-<chapter>"] = { t, n: questions of the last round, ok: right, b: best %, c: rounds }. */
window.EFM2SIGN = (() => {
  const IX = window.EFM2_SIGN_I || {}, ROUND = 10, KEY = 'efm2-signs';
  let X = null;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const many = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const split = f => { const i = (f || '').indexOf('-'); return i < 0 ? [f || '', ''] : [f.slice(0, i), f.slice(i + 1)]; };   // "res-R1a" → part, chapter
  // the chapters of a module, a part or one chapter: [part, chapter, signs, already asked]
  const list = (mid, f) => { const [s, c] = split(f); return Object.entries(IX[mid] || {}).filter(([k]) => !s || k === s).flatMap(([k, o]) => Object.entries(o).filter(([h]) => !c || h === c).map(([h, n]) => [k, h, n[0], n[1]])); };
  const live = (mid, f) => split(f)[1] ? list(mid, f) : list(mid, f).filter(x => !X.notFin(mid, x[1]));
  const has = (mid, f) => list(mid, f).length > 0, count = (mid, f) => live(mid, f).reduce((t, x) => t + x[2], 0);
  const st = key => (X.S().sg || {})[key] || null;
  const D = mid => (window.EFM2_SIGN_D || {})[mid], signs = (mid, s, c) => ((D(mid) || {})[s] || {})[c] || [];
  const _p = {};
  function need(mid) {
    if (!IX[mid] || D(mid)) return Promise.resolve();
    return _p[mid] = _p[mid] || window.EFM2LOAD.script(`signs/${mid}.js?v=${encodeURIComponent(window.EFM2_V || '')}`).catch(e => { delete _p[mid]; throw e; });
  }
  const warm = mid => { need(mid).catch(() => { }); };
  // "only what was already asked": kept on the device
  const only = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
  const setOnly = v => { try { if (v) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch (e) { } };

  /* ---------- one sign ---------- */
  const INTRO = {
    all: 'In yellow, what tells you the answer at once: learn it by heart. Below, what it is confused with.',
    sem1: 'In yellow, what tells you the answer at once: learn it by heart. In grey, what you find in many diseases: it never decides.',
    anat3: 'In yellow, what is true of this one only: learn it by heart. Below, the one it is confused with.'
  };
  const SHORT = { anat3: 'Anatomy', vf: 'Vital', phy2: 'Physio', sem1: 'Semio', bioc: 'Biochem', hist: 'History' }; // same names as the menu
  const ASK = ['', 'In an older exam', 'Probably by the prof', 'Asked by the prof'], hot = x => x.a > 0;
  const asked = x => x.a ? `<span class="ks-a${x.a === 3 ? '' : ' o'}">${ASK[x.a]}</span>` : '';
  const card = (x, tag) => `<li class="ks-c${hot(x) ? ' ks-top' : ''}"><${tag} class="ks-h"><span>${x.n}</span>${asked(x)}</${tag}>
    <p class="ks-k"><mark>${x.k}</mark></p>${x.c ? `<p class="ks-m"><b>Seen in many diseases</b> ${x.c}</p>` : ''}${x.x ? `<p class="ks-x"><b>Do not confuse</b> ${x.x}</p>` : ''}</li>`;
  const cards = (l, tag) => `<ul class="ks-l">${l.map(x => card(x, tag)).join('')}</ul>`;
  // hidden: the yellow lines are covered, a tap shows one
  function cover(box, btn) {
    const set = on => {
      box.classList.toggle('hid', on); btn.setAttribute('aria-pressed', on); btn.textContent = on ? 'Show the signs' : 'Hide the signs';
      $$('.ks-c', box).forEach(c => { const k = $('.ks-k', c); c.classList.remove('see'); if (on) { k.tabIndex = 0; k.setAttribute('role', 'button'); k.setAttribute('aria-label', 'Hidden signs, press to see them'); } else ['tabindex', 'role', 'aria-label'].forEach(a => k.removeAttribute(a)); });
    };
    const see = e => { const k = e.target.closest('.ks-k'); if (!k || !box.classList.contains('hid')) return; k.closest('.ks-c').classList.add('see'); ['tabindex', 'role', 'aria-label'].forEach(a => k.removeAttribute(a)); };
    btn.onclick = () => set(!box.classList.contains('hid'));
    box.addEventListener('click', see);
    box.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.ks-k[role]')) { e.preventDefault(); see(e); } });
  }

  /* ---------- the quiz: the signs are given, find the disease ---------- */
  const pool = (mid, f, a) => live(mid, f).flatMap(([s, c]) => signs(mid, s, c).filter(x => !x.z && (!a || hot(x))).map(x => ({ s, c, x })));
  const words = n => (n.toLowerCase().match(/[a-z]{5,}/g) || []).filter(w => !/^(syndrome|disease|right|heart|failure|chronic|acute)$/.test(w));
  const apart = (a, b) => a.n !== b.n && a.k !== b.k && !(a.o || []).includes(b.n) && !(b.o || []).includes(a.n);
  // three other names: from the same chapter first, then from the same part, never one that would be right too
  function offers(mid, q) {
    const w = words(q.x.n), ok = [], names = new Set([q.x.n]);
    const take = (l, far) => { for (const o of mix(l)) if (ok.length < 3 && !names.has(o.x.n) && apart(q.x, o.x) && !(far && words(o.x.n).some(v => w.includes(v)))) { names.add(o.x.n); ok.push(o.x.n); } };
    take(pool(mid, `${q.s}-${q.c}`)); take(pool(mid, q.s).filter(o => o.c !== q.c), 1);
    return mix(ok.concat(q.x.n));
  }
  function quiz(box, mid, f, back, given) {
    const all = pool(mid, f, !split(f)[1] && only()), Q = given || mix(all).slice(0, ROUND), one = !!split(f)[1], miss = []; let i = 0, ok = 0;
    const top = () => { const y = box.getBoundingClientRect().top; if (y < 70 || y > innerHeight * .5) scrollBy({ top: y - 120 }); };
    const ask = () => {
      const q = Q[i], O = offers(mid, q);
      box.innerHTML = `<div class="cf-q ks-q" tabindex="-1"><div class="cf-qh"><span class="cf-p" aria-hidden="true">${Q.map((x, j) => `<i class="${j < i ? (miss.includes(x) ? 'ko' : 'ok') : j === i ? 'on' : ''}"></i>`).join('')}</span><span class="cf-c">${i + 1} / ${Q.length}</span><button class="btn" type="button" data-x>Stop</button></div>
        <p class="cf-qt">What is it?</p><p class="cf-qv">${q.x.k}</p>
        <div class="cf-o">${O.map((n, j) => `<button type="button" data-o="${j}">${n}</button>`).join('')}</div><div class="cf-f" role="status"></div></div>`;
      const w = $('.cf-q', box);
      const answer = j => {
        const F = window.EFM2FLAG; if (w.dataset.d) return; w.dataset.d = 1;
        const good = O[j] === q.x.n; good ? ok++ : miss.push(q);
        $$('[data-o]', box).forEach(b => { const n = O[+b.dataset.o]; b.disabled = true; if (n === q.x.n) b.classList.add('ok'); else if (+b.dataset.o === j) b.classList.add('ko'); });
        $('.cf-p .on', box).className = 'on ' + (good ? 'ok' : 'ko');
        $('.cf-f', box).innerHTML = `<p class="cf-r ${good ? 'ok' : 'ko'}">${good ? 'Right' : `No, it is <b>${q.x.n}</b>`}</p>${cards([q.x], 'h3')}<button class="btn go" type="button" data-n>${i + 1 < Q.length ? 'Next' : 'See the result'}</button>
          ${F ? `<div class="fl-at">${F.btn(`sign:${mid}-${q.s}-${q.c}:${F.plain(q.x.n).slice(0, 40)}`, { m: mid, c: q.c, q: F.plain(q.x.k), a: F.plain(q.x.n), k: 'Key signs', h: `#/signs/${mid}/${q.s}-${encodeURIComponent(q.c)}` })}</div>` : ''}`;
        const n = $('[data-n]', box); n.onclick = () => { i++; i < Q.length ? ask() : end(); };
        n.focus({ preventScroll: true });
        const over = n.getBoundingClientRect().bottom - innerHeight + 16; if (over > 0) scrollBy({ top: over, behavior: 'smooth' });
      };
      $('[data-x]', box).onclick = back;
      $$('[data-o]', box).forEach(b => b.onclick = () => answer(+b.dataset.o));
      w.onkeydown = e => { const n = +e.key; if (n >= 1 && n <= O.length && !w.dataset.d) { e.preventDefault(); answer(n - 1); } };
      w.focus({ preventScroll: true });
    };
    const end = () => {
      if (one && !given) { const S = X.S(), key = mid + '-' + f, o = st(key) || {}, p = Math.round(100 * ok / Q.length); (S.sg = S.sg || {})[key] = { t: Date.now(), n: Q.length, ok, b: Math.max(p, o.b || 0), c: (o.c || 0) + 1 }; X.save(); }
      box.innerHTML = `<div class="cf-q cf-e" tabindex="-1"><p class="cf-sc"><b>${ok} / ${Q.length}</b> ${miss.length ? 'Learn these ones again:' : 'You recognise them all.'}</p>${miss.length ? cards(miss.map(q => q.x), 'h3') : ''}
        <p class="cf-bar">${miss.length ? `<button class="btn go" type="button" data-m>Ask me the ${miss.length > 1 ? miss.length + ' missed ones' : 'missed one'} again</button>` : ''}<button class="btn${miss.length ? '' : ' go'}" type="button" data-a>${all.length > ROUND ? ROUND + ' other questions' : 'Again'}</button><button class="btn" type="button" data-b>Back to the signs</button></p></div>`;
      const go = (s, fn) => { const b = $(s, box); if (b) b.onclick = fn; };
      go('[data-m]', () => quiz(box, mid, f, back, mix(miss))); go('[data-a]', () => quiz(box, mid, f, back)); go('[data-b]', () => { back(); top(); });
      $('.cf-q', box).focus({ preventScroll: true }); top();
    };
    ask(); top();
  }

  /* ---------- the signs of one chapter, in a box (its page, and the top of its summary) ---------- */
  function chapter(box, mid, s, c, tag) {
    const l = signs(mid, s, c), f = s + '-' + c, n = Math.min(ROUND, pool(mid, f).length), r = st(`${mid}-${f}`);
    // what the professor asked comes first
    box.innerHTML = `<div class="cf-bar">${n > 1 ? `<button class="btn go" type="button" data-kq>Which one is it? ${many(n, 'question')}</button>` : ''}<button class="btn" type="button" data-kh aria-pressed="false">Hide the signs</button>${r ? `<span class="cf-s">Last time ${r.ok} / ${r.n}${r.c > 1 ? `, best ${r.b} %` : ''}</span>` : ''}</div>${cards(l.slice().sort((a, b) => (b.a || 0) - (a.a || 0)), tag || 'h3')}`;
    cover($('.ks-l', box), $('[data-kh]', box));
    const b = $('[data-kq]', box); if (b) b.onclick = () => quiz(box, mid, f, () => chapter(box, mid, s, c, tag));
  }
  function fill(box, mid, s, c) {
    if (!box) return;
    box.innerHTML = '<div class="ld-box"></div>';
    const it = window.EFM2LOAD.follow(need(mid), `signs/${mid}.js`); window.EFM2LOAD.mini(box.firstChild, it, 'Key signs');
    need(mid).then(() => { if (box.isConnected) chapter(box, mid, s, c); }, () => {
      if (!box.isConnected) return;
      box.innerHTML = '<p>The key signs did not load. Check the connection.</p><p><button class="btn go" type="button">Try again</button></p>';
      $('.btn', box).onclick = () => fill(box, mid, s, c);
    });
  }
  // the line of a correction: the sign this question was about
  function note(q) {
    const o = (D(q.mod) || {})[q.sub]; if (!o) return '';
    const l = []; for (const k in o) for (const x of o[k]) if (x.q && x.q.includes(q.id) && !l.some(y => y.n === x.n)) l.push(x);
    return l.length ? `<div class="ks-n"><b>To know by heart</b>${l.slice(0, 3).map(x => `<span><strong>${x.n}:</strong> ${x.k}</span>`).join('')}</div>` : '';
  }

  /* ---------- pages ---------- */
  function view(mid, f) {
    const mods = Object.keys(IX).filter(m => X.DATA[m]);
    if (!mods.length) return X.home();
    if (!mid || !mods.includes(mid)) { location.replace('#/signs/' + X.next(mods)); return; }
    if (f && !has(mid, f)) { location.replace('#/signs/' + mid); return; }
    const tok = location.hash;
    if (D(mid)) return page(mid, f);
    $('#app').innerHTML = window.EFM2LOAD.html('Opening the key signs');
    window.EFM2LOAD.wait(need(mid)).then(() => { if (location.hash === tok) page(mid, f); }, () => {
      if (location.hash !== tok) return;
      $('#app').innerHTML = '<div class="soonbox"><div><b>The key signs did not load.</b><p>Check your connection.</p><p><button class="btn go" type="button">Try again</button></p></div></div>';
      $('#app .btn').onclick = () => view(mid, f);
    });
  }
  function page(mid, f) {
    const m = X.DATA[mid], mm = X.modMeta(mid), esc = X.esc, [sid, cid] = split(f), sb = m.subs.find(x => x.id === sid), col = X.tc((sb || mm).color || mm.color);
    const cr = [X.C_S3, [mm.title, '#/s3/' + mid], ['Key signs', '#/signs/' + mid]]; if (cid) cr.push([cid, location.hash]);
    X.setNav('home'); X.crumbs(cr);
    if (cid) {
      const all = list(mid, sid), i = all.findIndex(x => x[1] === cid), a = all[i - 1], z = all[i + 1], to = x => `#/signs/${mid}/${x[0]}-${x[1]}`, name = x => `<b>${esc(x[1])} ${esc(X.sumTitle(mid, x[0], x[1]))}</b>`;
      $('#app').innerHTML = `<header class="phead" style="--mc:${col}"><p class="when">${esc(mm.title)} · Key signs</p><h1><span class="code">${esc(cid)}</span> ${esc(X.sumTitle(mid, sid, cid))}</h1><p><a href="${X.subLink(mid, sid)}/summary/${encodeURIComponent(cid)}">Open the course summary</a> ${X.finB(mid, cid)}</p></header>
        <div class="ks-box cf" id="ksbox" style="--cc:${col}"></div>
        <nav class="tpn cf-pn" aria-label="Other chapters">${a ? `<a class="tnext tprev" href="${to(a)}">← Previous: ${name(a)}</a>` : ''}${z ? `<a class="tnext" href="${to(z)}">Next: ${name(z)} →</a>` : ''}</nav>`;
      return chapter($('#ksbox'), mid, sid, cid, 'h2');
    }
    const subs = m.subs.filter(x => has(mid, x.id)), mods = Object.keys(IX).filter(k => X.DATA[k]);
    $('#app').innerHTML = `<header class="phead" style="--mc:${col}"><p class="when">${esc(mm.title)}${sb ? ' · ' + esc(sb.title) : ''}</p><h1>Key signs</h1><p>${INTRO[mid] || INTRO.all}</p>
        ${mods.length > 1 ? `<nav class="ks-mods" aria-label="Modules">${mods.map(k => `<a href="#/signs/${k}"${k === mid ? ' aria-current="true"' : ''}>${SHORT[k] || esc(X.modMeta(k).title)}</a>`).join('')}</nav>` : ''}</header>
      ${subs.length > 1 ? `<nav class="cf-subs" aria-label="Parts">${[['', 'All']].concat(subs.map(x => [x.id, x.title, x.color])).map(([k, t, c]) => `<a href="#/signs/${mid}${k ? '/' + k : ''}"${k === sid ? ' class="on" aria-current="true"' : ''} style="--cc:${X.tc(c || mm.color)}">${esc(t)}</a>`).join('')}</nav>` : ''}
      <div class="ks-box cf" id="ksbox" style="--cc:${col}"></div>`;
    const box = $('#ksbox'), nTop = list(mid, sid).filter(x => !X.notFin(mid, x[1])).reduce((t, x) => t + x[3], 0);
    const draw = () => {
      const a = nTop > 0 && only(), L = live(mid, f), n = Math.min(ROUND, pool(mid, f, a).length);
      box.innerHTML = `<div class="cf-bar">${n > 1 ? `<button class="btn go" type="button" data-kq>Which one is it? ${many(n, 'question')}</button>` : ''}<button class="btn" type="button" data-kh aria-pressed="false">Hide the signs</button>
        ${nTop ? `<div class="seg" role="group" aria-label="What to show"><button type="button" data-ko="0" aria-pressed="${!a}" class="${a ? '' : 'on'}">All ${count(mid, f)}</button><button type="button" data-ko="1" aria-pressed="${a}" class="${a ? 'on' : ''}">Already asked, ${nTop}</button></div>` : ''}</div>
        <div class="ks-all">${L.map(([s, c]) => { const l = signs(mid, s, c).filter(x => !a || hot(x)); if (!l.length) return '';
          const sc = m.subs.find(x => x.id === s); return `<section style="--cc:${X.tc((sc && sc.color) || mm.color)}"><h2 class="ks-ch"><a href="#/signs/${mid}/${s}-${c}"><span class="code">${esc(c)}</span> ${esc(X.sumTitle(mid, s, c))}</a></h2>${cards(l, 'h3')}</section>`; }).join('')}</div>`;
      cover($('.ks-all', box), $('[data-kh]', box));
      const b = $('[data-kq]', box); if (b) b.onclick = () => quiz(box, mid, f, draw);
      $$('[data-ko]', box).forEach(b => b.onclick = () => { setOnly(b.dataset.ko === '1'); draw(); });
    };
    draw();
  }

  return { init(x) { X = x; }, view, fill, has, count, need, warm, note, _t: { IX, D, pool, offers, apart, live } };   // _t: for build/tests/signs.js
})();
