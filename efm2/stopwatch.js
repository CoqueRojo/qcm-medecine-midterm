/* EFM2 stopwatch (SAM, 21 Dec 2026): "a stopwatch on the site, so I can work with it right on my screen".
   It floats over every page (questions, summaries, slides, exam), can be dragged anywhere, made small or closed,
   and keeps counting through page changes, reloads, other tabs and a closed browser: it keeps the time it was
   started at, not a counter. Reset only works when it is paused, so a stray tap never wipes a session.
   Opened from the stopwatch button of the top bar or "Stopwatch" in the menu (window.EFM2SW).
   Stored on this device only, in localStorage efm2-sw: {show, t0 (start time while running, else 0),
   acc (ms counted before t0), min (small), x, y (left/top in px once dragged, else null = bottom right)}. */
(function () {
  const K = 'efm2-sw';
  const blank = () => ({ show: 0, t0: 0, acc: 0, min: 0, x: null, y: null });
  let st = read(), el = null, tick = 0, big = false;
  // on a phone, on a question or an exam, it starts small so it covers less of the options (a tap on it opens it)
  const phone = window.matchMedia ? matchMedia('(max-width:760px)') : { matches: false };
  const auto = () => phone.matches && document.body.classList.contains('qmode');
  const isMin = () => !!st.min || (auto() && !big);
  function read() {
    try { const o = JSON.parse(localStorage.getItem(K)); if (o && typeof o === 'object') return Object.assign(blank(), o); } catch (e) { }
    return blank();
  }
  function write() { try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) { } }
  const ms = () => Math.max(0, st.acc + (st.t0 ? Date.now() - st.t0 : 0));
  const pad = n => String(n).padStart(2, '0');
  function fmt(t) {
    const s = Math.floor(t / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
    return (h ? h + ':' + pad(m) : pad(m)) + ':' + pad(s % 60);
  }
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const IC = {
    play: svg('<path class="f" d="M8 5.5v13l10.5-6.5z"/>'),
    pause: svg('<path class="f" d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/>'),
    reset: svg('<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.5v4h4"/>'),
    small: svg('<path d="M6 12h12"/>'),
    big: svg('<path d="M14 5h5v5M10 19H5v-5M19 5l-5.5 5.5M5 19l5.5-5.5"/>'),
    x: svg('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>')
  };

  function build() {
    el = document.createElement('div');
    el.className = 'swatch'; el.id = 'swatch';
    el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Stopwatch');
    el.innerHTML = `<span class="sw-t" role="timer" aria-live="off" title="Drag to move">00:00</span>
      <button type="button" class="sw-b sw-go" data-sw="go"></button>
      <button type="button" class="sw-b sw-re" data-sw="reset" aria-label="Reset to zero" title="Reset to zero (pause first)">${IC.reset}</button>
      <button type="button" class="sw-b sw-mn" data-sw="min"></button>
      <button type="button" class="sw-b sw-x" data-sw="close" aria-label="Hide the stopwatch" title="Hide (it keeps counting)">${IC.x}</button>`;
    document.body.appendChild(el);
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-sw]'); if (!b) return;
      const k = b.dataset.sw;
      if (k === 'go') toggleRun();
      else if (k === 'reset') reset();
      else if (k === 'min') { if (isMin()) { if (st.min) st.min = 0; else big = true; } else if (auto()) big = false; else st.min = 1; write(); draw(); place(); }
      else if (k === 'close') show(false);
    });
    drag();
    addEventListener('resize', () => { draw(); place(); });
    // leaving the questions: the next question page starts small again
    let q = auto();
    new MutationObserver(() => { const a = auto(); if (a !== q) { q = a; if (!a) big = false; draw(); place(); } }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }

  // drag the stopwatch anywhere (mouse, finger, pen); a tap on the time of the small one makes it big again
  function drag() {
    let p = null;
    el.addEventListener('pointerdown', e => {
      if (e.button > 0 || e.target.closest('button')) return;
      const r = el.getBoundingClientRect();
      p = { id: e.pointerId, sx: e.clientX, sy: e.clientY, l: r.left, t: r.top, moved: false };
      try { el.setPointerCapture(e.pointerId); } catch (er) { }
    });
    el.addEventListener('pointermove', e => {
      if (!p || e.pointerId !== p.id) return;
      const dx = e.clientX - p.sx, dy = e.clientY - p.sy;
      if (!p.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
      p.moved = true; el.classList.add('drag');
      st.x = p.l + dx; st.y = p.t + dy; place(true);
      e.preventDefault();
    });
    const end = e => {
      if (!p || e.pointerId !== p.id) return;
      const moved = p.moved; p = null; el.classList.remove('drag');
      if (moved) { place(); write(); }
      else if (isMin() && e.type === 'pointerup') { if (st.min) st.min = 0; else big = true; write(); draw(); place(); }
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }
  // keep it inside the window (a phone turned, a smaller window): never lost off screen
  function place(live) {
    if (!el) return;
    if (st.x == null || st.y == null) { el.style.left = el.style.top = ''; el.classList.remove('moved'); return; }
    const w = el.offsetWidth || 200, h = el.offsetHeight || 50, vw = document.documentElement.clientWidth, vh = innerHeight;
    const x = Math.min(Math.max(6, st.x), Math.max(6, vw - w - 6)), y = Math.min(Math.max(6, st.y), Math.max(6, vh - h - 6));
    if (!live) { st.x = x; st.y = y; }
    el.style.left = x + 'px'; el.style.top = y + 'px'; el.classList.add('moved');
  }

  function toggleRun() {
    if (st.t0) { st.acc = ms(); st.t0 = 0; } else st.t0 = Date.now();
    write(); draw();
  }
  function reset() { if (st.t0) return; st.acc = 0; write(); draw(); }
  function show(v) {
    st.show = v ? 1 : 0; write(); draw();
    if (v) place();
  }

  function draw() {
    if (!el) return;
    const run = !!st.t0, t = ms(), txt = fmt(t);
    el.hidden = !st.show;
    el.classList.toggle('run', run); el.classList.toggle('min', isMin()); el.classList.toggle('long', t >= 3600e3);
    el.querySelector('.sw-t').textContent = txt;
    const go = el.querySelector('.sw-go');
    go.innerHTML = run ? IC.pause : IC.play;
    go.setAttribute('aria-label', run ? 'Pause' : (t ? 'Resume' : 'Start'));
    go.title = run ? 'Pause' : (t ? 'Resume' : 'Start');
    const re = el.querySelector('.sw-re'); re.disabled = run || !t;
    const mn = el.querySelector('.sw-mn');
    const m = isMin();
    mn.innerHTML = m ? IC.big : IC.small;
    mn.setAttribute('aria-label', m ? 'Make it bigger' : 'Make it small'); mn.title = m ? 'Bigger' : 'Small';
    // the top bar button: lit while the stopwatch is shown; shows the time while it counts hidden
    const b = document.getElementById('swbtn');
    if (b) {
      b.setAttribute('aria-pressed', st.show ? 'true' : 'false');
      b.classList.toggle('run', run && !st.show);
      const bt = b.querySelector('.swb-t'); if (bt) bt.textContent = run && !st.show ? txt : '';
    }
    const sb = document.getElementById('sidesw'); if (sb) sb.setAttribute('aria-pressed', st.show ? 'true' : 'false');
    clearInterval(tick); tick = 0;
    if (run) tick = setInterval(draw, 250);
  }

  // another tab changed it: follow
  addEventListener('storage', e => { if (e.key === K) { st = read(); draw(); place(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) draw(); });

  function init() {
    if (!el) build();
    const b = document.getElementById('swbtn');
    if (b && !b.dataset.sw) { b.dataset.sw = '1'; b.addEventListener('click', () => show(!st.show)); }
    draw(); place();
  }
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
  window.EFM2SW = { toggle: () => show(!st.show), show, shown: () => !!st.show, sync: draw, _ms: ms };
})();
