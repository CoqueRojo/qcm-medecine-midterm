/* EFM2 · audio lessons (#/audio), asked by SAM on 22 Dec 2026: one lesson per chapter, taught and not only read, to listen to on the way.
   Data: audio/index.js (what exists: seconds, bytes, version of each file; loaded with the site), audio/<module>-<part>-<chapter>.mp3 and .json
   (the text, with the second at which each line starts), all written by build/audio/.
   One <audio> for the whole site: it goes on playing from page to page, with a small bar at the bottom, and on the lock screen of a phone.
   app.js calls EFM2AUD.init() with its helpers, routes #/audio/... to view(), and calls page() after each page.
   Progress: S.aud["<module>-<part>-<chapter>"] = { t, p: second reached, d: 1 once heard to the end }. Settings: S.pref.audio = { r: speed, n: 0 to stop after each lesson }.
   Downloads: the files go to the cache "efm2-audio", served by sw.js without network. */
window.EFM2AUD = (() => {
  const IX = window.EFM2_AUD_I || {}, IC = window.EFM2IC || (() => '');
  const CACHE = 'efm2-audio', RATES = [.8, .9, 1, 1.15, 1.25, 1.5, 1.75, 2];
  let X = null;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const split = f => { const i = (f || '').indexOf('-'); return i < 0 ? [f || '', ''] : [f.slice(0, i), f.slice(i + 1)]; };   // "neuro-N3" → part, chapter
  // the lessons of a module, a part or one chapter
  const list = (mid, f) => { const [s, c] = split(f); return X.DATA[mid].subs.map(x => [x.id, (IX[mid] || {})[x.id]]).filter(([k, o]) => o && (!s || k === s)).flatMap(([k, o]) => Object.entries(o).filter(([h]) => !c || h === c).map(([h, n]) => ({ mid, s: k, c: h, key: `${mid}-${k}-${h}`, d: n[0], b: n[1], v: n[2] }))); };
  const has = (mid, f) => list(mid, f).length > 0;
  const lesson = key => { const [mid, s, ...c] = key.split('-'); return list(mid, s + '-' + c.join('-'))[0]; };
  const url = (l, ext) => `audio/${l.key}.${ext}?v=${l.v}`;
  const name = l => X.sumTitle(l.mid, l.s, l.c);
  const page = l => `#/audio/${l.mid}/${l.s}-${l.c}`;
  const color = l => { const m = X.DATA[l.mid], sb = m.subs.find(x => x.id === l.s); return X.tc((sb || {}).color || X.modMeta(l.mid).color); };
  const clock = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
  const mins = s => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''); };
  const mb = b => (b / 1048576 < 10 ? (b / 1048576).toFixed(1) : Math.round(b / 1048576)) + ' MB';
  const st = key => (X.S().aud || {})[key] || {};
  const pref = () => { const p = X.S().pref; return p.audio = p.audio || {}; };
  const sum = (l, k) => l.reduce((t, x) => t + x[k], 0);

  /* ---------- the player ---------- */
  const au = new Audio(); au.preload = 'auto';
  let cur = null, bad = false, kept = 0, wait = 0;   // the lesson loaded, a loading error, last save, second to go to once the file is known
  const playing = () => !!cur && !bad && !au.paused && !au.ended;
  const dur = () => au.duration > 0 && isFinite(au.duration) ? au.duration : cur ? cur.d : 0;
  const now = () => wait || au.currentTime || 0;
  function note(done) {   // where the listener is
    if (!cur || (au.ended && !done)) return;
    const A = X.S().aud = X.S().aud || {}, o = A[cur.key] || {}, p = Math.floor(now());
    if (!done && p === (o.p || 0)) return;
    A[cur.key] = { t: Date.now(), p: done ? 0 : p, ...(done || o.d ? { d: 1 } : {}) };
    kept = Date.now(); X.save();
  }
  function load(l, at) {
    if (cur && cur.key !== l.key) note();
    cur = l; bad = false; wait = at != null ? at : st(l.key).p || 0;
    if (wait > l.d - 5) wait = 0;
    au.src = url(l, 'mp3'); au.defaultPlaybackRate = au.playbackRate = pref().r || 1;
    session();
  }
  function play(key, at) {
    const l = lesson(key); if (!l) return;
    if (!cur || cur.key !== key || bad) load(l, at != null ? at : cur && cur.key === key ? now() : null); else if (at != null) seek(at);
    au.play().catch(e => { if (e && e.name === 'NotAllowedError') paint(); });
    paint(true);
  }
  const toggle = key => { if (key && (!cur || cur.key !== key)) play(key); else if (playing()) au.pause(); else if (cur) play(cur.key); };
  function seek(s) { s = Math.min(Math.max(0, s), Math.max(0, dur() - .5)); if (au.readyState < 1) wait = s; else au.currentTime = s; paint(); }
  const near = n => { if (!cur) return null; const a = list(cur.mid), i = a.findIndex(x => x.key === cur.key); return a[i + n] || null; };
  function step(n) { const l = near(n); if (l) { play(l.key); follow(l); } }
  // the page of the lesson that has just ended moves on with the player
  let from = null;
  function follow(l) { if (from && location.hash === page(from)) location.replace(page(l)); from = l; }
  function close() { note(); au.pause(); au.removeAttribute('src'); au.load(); cur = null; wait = 0; if ('mediaSession' in navigator) navigator.mediaSession.metadata = null; paint(true); }
  au.addEventListener('loadedmetadata', () => { if (wait) { au.currentTime = wait; wait = 0; } paint(); });
  au.addEventListener('timeupdate', () => { if (Date.now() - kept > 20000 && playing()) note(); paint(); });
  au.addEventListener('play', () => { from = cur; paint(true); }); au.addEventListener('pause', () => { if (!au.ended) note(); paint(true); });
  au.addEventListener('ended', () => { note(true); const n = near(1); if (n && pref().n !== 0) step(1); else paint(true); });
  au.addEventListener('error', () => { if (!cur || !au.getAttribute('src')) return; wait = now(); bad = true; au.pause(); paint(true); });
  addEventListener('pagehide', () => { if (cur) note(); });
  // the lock screen, the headphones, the car
  function session() {
    if (!('mediaSession' in navigator) || !window.MediaMetadata) return;
    const ms = navigator.mediaSession;
    ms.metadata = new MediaMetadata({ title: `${cur.c} ${name(cur)}`, artist: X.modMeta(cur.mid).title, album: 'EFM2 audio lessons', artwork: [192, 512].map(n => ({ src: `img/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) });
    const on = (k, f) => { try { ms.setActionHandler(k, f); } catch (e) { } };
    on('play', () => play(cur.key)); on('pause', () => au.pause());
    on('seekbackward', e => seek(now() - (e.seekOffset || 15))); on('seekforward', e => seek(now() + (e.seekOffset || 15))); on('seekto', e => seek(e.seekTime));
    on('previoustrack', near(-1) ? () => step(-1) : null); on('nexttrack', near(1) ? () => step(1) : null);
  }
  function lock() { if ('mediaSession' in navigator && navigator.mediaSession.setPositionState && cur && au.readyState > 0) try { navigator.mediaSession.setPositionState({ duration: dur(), playbackRate: au.playbackRate, position: Math.min(now(), dur()) }); } catch (e) { } }

  /* ---------- what is on the screen follows the player ---------- */
  let bar = null, big = null, seen = false, sent = 0;   // the small bar, the large player of a lesson page, is it on the screen
  const label = on => on ? 'Pause' : 'Play';
  function paint(all) {
    if (all || Date.now() - sent > 5000) { sent = Date.now(); lock(); }
    const on = playing(), t = now(), d = dur();
    if (all) $$('[data-au]').forEach(b => {
      const me = !!cur && b.dataset.au === cur.key; b.classList.toggle('on', me && on); const i = $('.ic', b); if (i) i.outerHTML = IC(me && on ? 'pause' : b.dataset.ic || 'play');
      if (b.dataset.w) b.setAttribute('aria-label', label(me && on) + ' ' + b.dataset.w);
      const row = b.closest('li'); if (row) row.classList.toggle('now', me);
    });
    drawBar(all, on, t, d);
    if (big) big.paint(all, on, t, d);
  }
  function drawBar(all, on, t, d) {
    const show = !!cur && !/^#\/q\b/.test(location.hash) && !(big && big.l.key === cur.key && seen);
    document.body.classList.toggle('au-on', show);
    if (!show) { if (bar) bar.hidden = true; return; }
    if (!bar) {
      bar = document.createElement('section'); bar.className = 'au-bar'; bar.setAttribute('aria-label', 'Audio lesson');
      bar.innerHTML = `<i class="au-line" aria-hidden="true"><i></i></i><button type="button" class="au-pp" data-p></button><a class="au-tt" href="#/audio"><b></b><span></span></a>
        <button type="button" class="au-s" data-k="-15" aria-label="Back 15 seconds">${IC('back')}<i aria-hidden="true">15</i></button><button type="button" class="au-s au-nx" data-n aria-label="Next lesson">${IC('skip')}</button><button type="button" class="au-s" data-x aria-label="Close the player">${IC('close')}</button>`;
      document.body.appendChild(bar);
      $('[data-p]', bar).onclick = () => toggle(); $('[data-k]', bar).onclick = () => seek(now() - 15); $('[data-n]', bar).onclick = () => step(1); $('[data-x]', bar).onclick = close;
      all = true;
    }
    if (bar.hidden) { bar.hidden = false; all = true; }
    if (all) {
      const p = $('[data-p]', bar); p.innerHTML = IC(on ? 'pause' : 'play'); p.setAttribute('aria-label', label(on));
      $('.au-tt', bar).href = page(cur); $('.au-tt b', bar).textContent = `${cur.c} ${name(cur)}`; bar.style.setProperty('--cc', color(cur)); $('[data-n]', bar).disabled = !near(1);
    }
    $('.au-tt span', bar).textContent = bad ? 'It did not load. Check the connection, then press play.' : `${clock(d - t)} left`;
    $('.au-line i', bar).style.width = (d ? 100 * t / d : 0) + '%';
  }

  /* ---------- downloads ---------- */
  const can = 'caches' in window && !!navigator.serviceWorker;
  let OFF = new Set(), job = null;   // the lessons kept on this device ("key?v"), the download running
  const kept1 = l => OFF.has(l.key + '?' + l.v);
  async function look() {
    if (!can) return;
    try { const ks = await (await caches.open(CACHE)).keys(); OFF = new Set(ks.map(r => /\/audio\/(.+)\.mp3\?v=(.+)$/.exec(r.url)).filter(Boolean).map(m => m[1] + '?' + m[2])); } catch (e) { }
  }
  async function drop(c, l) { for (const k of await c.keys()) if (k.url.includes(`/audio/${l.key}.`)) await c.delete(k); }
  async function get(ls) {
    ls = ls.filter(l => !kept1(l)); if (!ls.length || job) return;
    job = { n: ls.length, i: 0, stop: false, keys: new Set(ls.map(l => l.key)) }; let err = null; dl();
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); } catch (e) { }
    for (const l of ls) {
      if (job.stop) break;
      try {
        const [a, b] = await Promise.all(['mp3', 'json'].map(async x => { const r = await fetch(url(l, x)); if (r.status !== 200) throw new Error(r.status); return r; }));
        const c = await caches.open(CACHE); await drop(c, l); await c.put(url(l, 'json'), b); await c.put(url(l, 'mp3'), a); OFF.add(l.key + '?' + l.v);
      } catch (e) { err = e; break; }
      job.i++; dl();
    }
    job = null; dl(err && (/quota/i.test(err.name + err.message) ? 'No more room on this device. Remove some lessons, or free some space.' : 'The download stopped. Check the connection, then try again.'));
  }
  async function forget(ls) { try { const c = await caches.open(CACHE); for (const l of ls) { await drop(c, l); OFF.delete(l.key + '?' + l.v); } } catch (e) { } dl(); }
  let dl = () => { };   // redraws the download box of the page on the screen
  function box(el, ls, one) {
    if (!can) { dl = () => { }; return; }
    dl = msg => {
      if (!el.isConnected) return;
      const got = ls.filter(kept1), rest = ls.filter(l => !kept1(l)), mine = job && ls.some(l => job.keys.has(l.key));
      el.innerHTML = (mine ? `<button class="btn" type="button" data-s>${IC('close')}Stop</button><span role="status">Downloading ${Math.min(job.i + 1, job.n)} of ${job.n}…</span>`
        : `${rest.length ? `<button class="btn" type="button" data-g${job ? ' disabled' : ''}>${IC('down')}${one ? 'Download' : got.length ? `Download the other ${rest.length}` : rest.length > 1 ? `Download all ${rest.length}` : 'Download'}, ${mb(sum(rest, 'b'))}</button>` : ''}${got.length ? `<button class="btn" type="button" data-r>${IC('trash')}${one ? 'Remove from this device' : `Remove ${got.length}, ${mb(sum(got, 'b'))}`}</button>` : ''}
          <span role="status">${msg || (rest.length ? 'To listen without internet.' : 'On this device: it plays without internet.')}</span>`);
      const on = (s, f) => { const b = $(s, el); if (b) b.onclick = f; };
      on('[data-g]', () => get(ls)); on('[data-r]', () => forget(got)); on('[data-s]', () => { job.stop = true; });
      $$('[data-dl]').forEach(x => { x.hidden = !kept1(lesson(x.dataset.dl)); });
    };
    look().then(() => dl());
  }

  /* ---------- links from the other pages ---------- */
  function link(mid, f) {
    const l = list(mid, f); if (!l.length) return '';
    return `<a class="shlk au-lk" href="#/audio/${mid}${f ? '/' + f : ''}"><b>Audio lessons</b><span>${l.length} lesson${l.length > 1 ? 's' : ''} to listen to, ${mins(sum(l, 'd'))}: a teacher explains each chapter, with exam traps and questions</span></a>`;
  }
  // in a chapter summary
  function button(mid, s, c) {
    const l = lesson(`${mid}-${s}-${c}`); if (!l) return '';
    return `<p class="au-in"><button class="btn" type="button" data-au="${l.key}" data-ic="audio">${IC('audio')}<span>Listen to the lesson, ${mins(l.d)}</span></button> <a href="${page(l)}">Text of the lesson</a></p>`;
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-au]'); if (b && X) toggle(b.dataset.au); });

  /* ---------- pages ---------- */
  function view(mid, f) {
    const mods = Object.keys(IX).filter(m => X.DATA[m]);
    if (!mods.length) return X.home();
    if (!mid || !mods.includes(mid)) { location.replace('#/audio/' + X.next(mods)); return; }
    if (f && !has(mid, f)) { location.replace('#/audio/' + mid); return; }
    const mm = X.modMeta(mid), [sid, cid] = split(f), cr = [X.C_S3, [mm.title, '#/s3/' + mid], ['Audio lessons', '#/audio/' + mid]]; if (cid) cr.push([cid, location.hash]);
    X.setNav('home'); X.crumbs(cr);
    cid ? one(lesson(`${mid}-${f}`)) : index(mid, sid, mods); paint(true);
  }
  const left = l => { const o = st(l.key); return o.p ? `${mins(l.d - o.p)} left` : mins(l.d); };
  function index(mid, sid, mods) {
    const esc = X.esc, m = X.DATA[mid], mm = X.modMeta(mid), sb = m.subs.find(x => x.id === sid), all = list(mid, sid), subs = m.subs.filter(x => has(mid, x.id));
    const heard = all.filter(l => st(l.key).d).length;
    // go on with the lesson stopped last, else the first one not heard yet
    const half = all.filter(l => st(l.key).p).sort((a, b) => st(b.key).t - st(a.key).t)[0], go = half || all.find(l => !st(l.key).d) || all[0];
    const tabs = (l, on) => l.map(([h, t, c]) => `<a href="${h}"${on === h ? ' class="on" aria-current="true"' : ''} style="--cc:${X.tc(c || mm.color)}">${esc(t)}</a>`).join('');
    $('#app').innerHTML = `<div class="au" style="--cc:${X.tc((sb || mm).color || mm.color)}"><header class="phead" style="--mc:${X.tc((sb || mm).color || mm.color)}"><p class="when">${esc(mm.title)}${sb ? ' · ' + esc(sb.title) : ''}</p><h1>Audio lessons</h1><p>A teacher explains each chapter in simple English, with the traps of the exam and questions to answer. ${all.length} lesson${all.length > 1 ? 's' : ''}, ${mins(sum(all, 'd'))}${heard ? `, ${heard} heard` : ''}.</p></header>
      ${mods.length > 1 ? `<nav class="cf-subs" aria-label="Modules">${tabs(mods.map(k => ['#/audio/' + k, X.modMeta(k).short || X.modMeta(k).title, X.modMeta(k).color]), '#/audio/' + mid)}</nav>` : ''}
      ${subs.length > 1 ? `<nav class="cf-subs au-parts" aria-label="Parts">${tabs([['#/audio/' + mid, 'All']].concat(subs.map(x => [`#/audio/${mid}/${x.id}`, x.title, x.color])), '#/audio/' + mid + (sid ? '/' + sid : ''))}</nav>` : ''}
      <div class="au-go"><button class="au-pp" type="button" data-au="${go.key}" data-w="${esc(go.c + ' ' + name(go))}">${IC('play')}</button><a href="${page(go)}"><span>${half ? 'Continue' : 'Start with'}</span><b>${esc(go.c)} ${esc(name(go))}</b><span>${left(go)}</span></a></div>
      <div class="au-dl" id="aubox"></div>
      ${subs.filter(x => !sid || x.id === sid).map(x => `${sid || subs.length < 2 ? '' : `<h2 class="sec">${esc(x.title)}</h2>`}<ul class="au-i" style="--cc:${X.tc(x.color || mm.color)}">${list(mid, x.id).map(l => { const o = st(l.key);
        return `<li><button class="au-pp" type="button" data-au="${l.key}" data-w="${esc(l.c + ' ' + name(l))}">${IC('play')}</button><a href="${page(l)}"><span class="code">${esc(l.c)}</span><span class="t"><b>${esc(name(l))}</b>${o.p ? `<i class="au-p" aria-hidden="true"><i style="width:${100 * o.p / l.d}%"></i></i>` : ''}</span><span class="n">${o.d && !o.p ? '<em>Heard</em>' : ''}<span data-dl="${l.key}" hidden title="On this device">${IC('down')}</span>${left(l)}</span></a></li>`; }).join('')}</ul>`).join('')}</div>`;
    big = null; box($('#aubox'), all);
  }
  function one(l) {
    const esc = X.esc, all = list(l.mid), i = all.findIndex(x => x.key === l.key), a = all[i - 1], z = all[i + 1], nm = x => `<b>${esc(x.c)} ${esc(name(x))}</b>`, col = color(l), m = X.DATA[l.mid], sb = m.subs.find(x => x.id === l.s);
    $('#app').innerHTML = `<div class="au" style="--cc:${col}"><header class="phead" style="--mc:${col}"><p class="when">${esc(sb.title)} · Audio lesson</p><h1><span class="code">${esc(l.c)}</span> ${esc(name(l))}</h1><p><a href="${X.subLink(l.mid, l.s)}/summary/${encodeURIComponent(l.c)}">Open the course summary</a> ${X.finB(l.mid, l.c)}</p></header>
      <section class="au-big" aria-label="Player"><div class="au-r"><input type="range" min="0" max="${Math.round(l.d)}" step="1" value="0" aria-label="Place in the lesson"><div class="au-c"><span data-t>0:00</span><span data-l></span></div></div>
        <div class="au-b"><button type="button" class="au-s" data-n="-1" aria-label="Previous lesson"${a ? '' : ' disabled'}>${IC('prev')}</button><button type="button" class="au-s" data-k="-15" aria-label="Back 15 seconds">${IC('back')}<i aria-hidden="true">15</i></button><button type="button" class="au-pp" data-p></button><button type="button" class="au-s" data-k="15" aria-label="Forward 15 seconds">${IC('fwd')}<i aria-hidden="true">15</i></button><button type="button" class="au-s" data-n="1" aria-label="Next lesson"${z ? '' : ' disabled'}>${IC('skip')}</button></div>
        <div class="au-o"><label>Speed <select data-r>${RATES.map(r => `<option value="${r}"${r === (pref().r || 1) ? ' selected' : ''}>${r}×</option>`).join('')}</select></label><label><input type="checkbox" data-a${pref().n === 0 ? '' : ' checked'}> Play the next lesson after this one</label></div>
        <p class="au-e" role="status"></p></section>
      <div class="au-dl" id="aubox"></div>
      <h2 class="sec">The text of the lesson</h2><p class="lead">Tap a line to hear it from there.</p><div class="au-x" id="autext"><p class="small">Loading…</p></div>
      <nav class="tpn cf-pn" aria-label="Other lessons">${a ? `<a class="tnext tprev" href="${page(a)}">← Previous: ${nm(a)}</a>` : ''}${z ? `<a class="tnext" href="${page(z)}">Next: ${nm(z)} →</a>` : ''}</nav></div>`;
    const el = $('.au-big'), r = $('input[type=range]', el), pp = $('[data-p]', el), tx = $('#autext'); let L = [], at = -1, held = false;
    const start = () => cur && cur.key === l.key ? now() : st(l.key).p || 0;
    const goTo = s => cur && cur.key === l.key ? seek(s) : play(l.key, s);
    pp.onclick = () => toggle(l.key);
    $$('[data-k]', el).forEach(b => b.onclick = () => goTo(start() + +b.dataset.k));
    $$('[data-n]', el).forEach(b => b.onclick = () => { const x = +b.dataset.n < 0 ? a : z; if (playing()) { play(x.key); } location.hash = page(x); });
    r.oninput = () => { held = true; $('[data-t]', el).textContent = clock(r.value); }; r.onchange = () => { held = false; goTo(+r.value); };
    $('[data-r]', el).onchange = e => { pref().r = +e.target.value; au.defaultPlaybackRate = au.playbackRate = +e.target.value; X.save(); };
    $('[data-a]', el).onchange = e => { pref().n = e.target.checked ? 1 : 0; X.save(); };
    big = { l, paint(all, on, t, d) {
      const me = !!cur && cur.key === l.key; if (!me) { t = st(l.key).p || 0; d = l.d; on = false; }
      if (all) { pp.innerHTML = IC(on ? 'pause' : 'play'); pp.setAttribute('aria-label', label(on)); $('.au-e', el).textContent = me && bad ? 'The lesson did not load. Check the connection, then press play.' : ''; }
      if (!held) { r.value = t; $('[data-t]', el).textContent = clock(t); } $('[data-l]', el).textContent = '−' + clock(d - t); r.setAttribute('aria-valuetext', `${clock(t)} of ${clock(d)}`); r.style.setProperty('--v', (d ? 100 * t / d : 0) + '%');
      if (!me || !L.length) return;
      let k = L.findIndex(x => x[2] > t + .15); k = (k < 0 ? L.length : k) - 1; if (k === at) return;
      const was = $('.now', tx), n = $(`[data-i="${k}"]`, tx); at = k; if (was) was.classList.remove('now'); if (!n) return; n.classList.add('now');
      // the text follows the voice, unless the reader has scrolled somewhere else
      if (on && was) { const b = was.getBoundingClientRect(), y = n.getBoundingClientRect(); if (b.bottom > 0 && b.top < innerHeight && (y.bottom > innerHeight * .72 || y.top < 80)) scrollBy({ top: y.top - innerHeight * .3, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
    } };
    if (window.IntersectionObserver) { seen = true; const o = new IntersectionObserver(e => { if (!el.isConnected) return o.disconnect(); seen = e[e.length - 1].isIntersecting; paint(true); }, { rootMargin: '-56px 0px 0px' }); o.observe(el); } else seen = false;
    const text = () => fetch(url(l, 'json')).then(x => { if (!x.ok) throw 0; return x.json(); }).then(j => {
      if (!tx.isConnected) return; L = j.L; at = -1;
      const T = { h: 'h3', p: 'p', q: 'p class="q"', a: 'p class="a"' };
      tx.innerHTML = L.map(([k, t], n) => k === 'title' ? '' : `<${T[k].split(' ')[0]}${T[k].includes(' ') ? ' ' + T[k].split(' ')[1] : ''} data-i="${n}">${k === 'h' ? `<button type="button">${esc(t)}</button>` : esc(t)}</${T[k].split(' ')[0]}>`).join('');
      tx.onclick = e => { const p = e.target.closest('[data-i]'); if (p && !String(getSelection())) goTo(L[+p.dataset.i][2]); };
      paint(true);
    }).catch(() => { if (!tx.isConnected) return; tx.innerHTML = '<p>The text did not load. Check the connection.</p><p><button class="btn go" type="button">Try again</button></p>'; $('.btn', tx).onclick = text; });
    text(); box($('#aubox'), [l], true);
  }

  return {
    init(x) { X = x; }, view, link, button, has,
    // after each page: the large player is gone with its page; no lesson plays during a QCM
    page() { if (!$('.au-big')) big = null; if (/^#\/q\b/.test(location.hash) && playing()) au.pause(); if (cur || $('[data-au]')) paint(true); },
    _t: { au, cur: () => cur, seek }   // for the tests
  };
})();
