/* EFM2 stopwatch + Pomodoro (SAM, 21 Dec 2026): "a stopwatch on the site, so I can work with it right on my screen",
   then "the Pomodoro timer, it's great" (work 45 min, break 10 min, with a sound).
   One floating window over every page (questions, summaries, slides, exam), two tabs: Stopwatch and Pomodoro.
   Drag it anywhere, make it small or hide it. Both keep going through page changes, reloads, other tabs and a
   closed browser: they keep the time they were started at, not a counter. Each runs on its own.
   Stopwatch: reset only when paused, so a stray tap never wipes a session.
   Pomodoro: a work block, then the break starts by itself with a sound; at the end of the break a sound and it
   waits for "Start" (so it never runs for hours alone). The sound is scheduled with Web Audio when a block
   starts, so it rings on time even when the tab is in the background (browsers slow timers there).
   Opened from the "Stopwatch" button of the top bar, the stopwatch button of the question header or the menu.
   Stored on this device only, in localStorage efm2-sw:
   {show, min, x, y (left/top once dragged, else null = bottom right), used (opened once), mode 'sw'|'po',
    t0, acc (stopwatch: start time while running, ms counted before),
    pw, pb (work / break minutes), ph 'w'|'b', p0, pacc (start of the running part, ms already done in the block),
    pn, pd (work blocks done today, that day), snd (sound on)} */
(function () {
  const K = 'efm2-sw';
  const PRESETS = [[25, 5], [45, 10], [50, 10], [90, 15]];
  const blank = () => ({ show: 0, min: 0, x: null, y: null, used: 0, mode: 'sw', t0: 0, acc: 0, pw: 45, pb: 10, ph: 'w', p0: 0, pacc: 0, pn: 0, pd: '', snd: 1 });
  let st = read(), el = null, tick = 0, big = false, setOpen = false, flash = '';
  // on a phone, on a question or an exam, it starts small so it covers less of the options (a tap on it opens it)
  const phone = window.matchMedia ? matchMedia('(max-width:760px)') : { matches: false };
  const auto = () => phone.matches && document.body.classList.contains('qmode');
  const isMin = () => !!st.min || (auto() && !big);
  function read() {
    try { const o = JSON.parse(localStorage.getItem(K)); if (o && typeof o === 'object') return Object.assign(blank(), o); } catch (e) { }
    return blank();
  }
  function write() { try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) { } }
  const pad = n => String(n).padStart(2, '0');
  function fmt(t) {
    const s = Math.floor(t / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
    return (h ? h + ':' + pad(m) : pad(m)) + ':' + pad(s % 60);
  }
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  // stopwatch
  const ms = () => Math.max(0, st.acc + (st.t0 ? Date.now() - st.t0 : 0));
  // Pomodoro
  const poLen = () => (st.ph === 'b' ? st.pb : st.pw) * 60000;
  const poEl = () => Math.max(0, st.pacc + (st.p0 ? Date.now() - st.p0 : 0));
  const poLeft = () => Math.max(0, poLen() - poEl());
  const poDone = () => st.pd === today() ? st.pn : 0;

  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const IC = {
    play: svg('<path class="f" d="M8 5.5v13l10.5-6.5z"/>'),
    pause: svg('<path class="f" d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/>'),
    reset: svg('<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.5v4h4"/>'),
    skip: svg('<path class="f" d="M6 6v12l8.5-6z"/><path d="M17.5 6v12"/>'),
    gear: svg('<path d="M4.5 7.5h9M18.5 7.5h1M4.5 16.5h2M10.5 16.5h9"/><circle cx="16" cy="7.5" r="2.3"/><circle cx="8.3" cy="16.5" r="2.3"/>'),
    small: svg('<path d="M6 12h12"/>'),
    big: svg('<path d="M14 5h5v5M10 19H5v-5M19 5l-5.5 5.5M5 19l5.5-5.5"/>'),
    x: svg('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>')
  };

  /* ---------- sound: a soft chime from Web Audio (no file to load) ---------- */
  let AC = null, sched = null;   // sched: {at (ms timestamp of the block end), nodes}
  function audio() {   // only from a tap or a click: browsers start sound on a gesture only
    try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; }
    return AC;
  }
  // three notes going up for the break, going down for back to work
  function chimeAt(when, kind) {
    const nodes = [];
    if (!AC || AC.state !== 'running') return nodes;
    const f = kind === 'b' ? [659, 784, 988] : [988, 784, 659];
    for (let r = 0; r < 2; r++) f.forEach((hz, i) => {
      const t = when + r * 1.1 + i * 0.22, o = AC.createOscillator(), g = AC.createGain();
      o.type = 'sine'; o.frequency.value = hz;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      o.connect(g).connect(AC.destination); o.start(t); o.stop(t + 0.75); nodes.push(o);
    });
    return nodes;
  }
  function unsched() { if (sched) { sched.nodes.forEach(o => { try { o.stop(); } catch (e) { } }); sched = null; } }
  // keep one chime planned for the end of the running block
  function plan() {
    if (!st.p0 || !st.snd || !AC || AC.state !== 'running') { if (!st.p0 || !st.snd) unsched(); return; }
    const at = Date.now() + poLeft();
    if (sched && Math.abs(sched.at - at) < 1500) return;
    unsched();
    sched = { at, nodes: chimeAt(AC.currentTime + (at - Date.now()) / 1000, st.ph === 'w' ? 'b' : 'w') };
    if (!sched.nodes.length) sched = null;
  }
  function ring(kind) {
    if (st.snd && AC && AC.state === 'running') chimeAt(AC.currentTime + 0.05, kind);
    try { if (navigator.vibrate) navigator.vibrate([300, 150, 300]); } catch (e) { }
  }

  // the block is over: work → break (it goes on by itself), break → stop and wait for the next work block
  function poSync() {
    if (!st.p0 || poEl() < poLen()) return false;
    const over = poEl() - poLen(), fresh = over < 90e3, planned = sched && Math.abs(sched.at - (Date.now() - over)) < 2500;
    unsched();
    if (st.ph === 'w') {
      const d = today(); if (st.pd !== d) { st.pd = d; st.pn = 0; } st.pn++;
      st.ph = 'b';
      if (over >= st.pb * 60000) { st.ph = 'w'; st.p0 = 0; st.pacc = 0; }   // away for the whole break: wait for Start
      else { st.pacc = over; st.p0 = Date.now(); }
      if (fresh) { if (!planned) ring('b'); flash = 'Break time'; }
    } else {
      st.ph = 'w'; st.p0 = 0; st.pacc = 0;
      if (fresh) { if (!planned) ring('w'); flash = 'Back to work'; }
    }
    if (flash && document.hidden) document.title = '⏰ ' + flash + ' · EFM2';
    write(); return true;
  }

  function build() {
    el = document.createElement('div');
    el.className = 'swatch'; el.id = 'swatch';
    el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Stopwatch and Pomodoro timer');
    el.innerHTML = `<div class="sw-top">
        <div class="sw-seg" role="tablist" aria-label="Timer"><button type="button" role="tab" data-sw="m-sw">Stopwatch</button><button type="button" role="tab" data-sw="m-po">Pomodoro</button></div>
        <button type="button" class="sw-b sw-mn" data-sw="min" aria-label="Make it small" title="Small">${IC.small}</button>
        <button type="button" class="sw-b sw-x" data-sw="close" aria-label="Hide" title="Hide (it keeps going)">${IC.x}</button></div>
      <div class="sw-main">
        <div class="sw-tw" title="Drag to move"><span class="sw-ph"></span><span class="sw-t" role="timer" aria-live="off">00:00</span></div>
        <button type="button" class="sw-b sw-go" data-sw="go"></button>
        <button type="button" class="sw-b sw-re" data-sw="reset"></button>
        <button type="button" class="sw-b sw-sk" data-sw="skip">${IC.skip}</button>
        <button type="button" class="sw-b sw-gr" data-sw="set" aria-label="Pomodoro settings" title="Work and break times, sound">${IC.gear}</button>
        <button type="button" class="sw-b sw-ex" data-sw="min" aria-label="Make it bigger" title="Bigger">${IC.big}</button></div>
      <div class="sw-set" hidden>
        <div class="sw-pr">${PRESETS.map(([w, b]) => `<button type="button" data-sw="pre" data-w="${w}" data-b="${b}">${w} / ${b}</button>`).join('')}</div>
        <p class="sw-hint">minutes of work / break</p>
        <label class="sw-snd"><input type="checkbox" data-sw="snd"> Sound at the end of each block</label></div>
      <i class="sw-bar" aria-hidden="true"><b></b></i>`;
    document.body.appendChild(el);
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-sw]'); if (!b) return;
      const k = b.dataset.sw;
      if (k === 'go') toggleRun();
      else if (k === 'reset') reset();
      else if (k === 'skip') skip();
      else if (k === 'set') { setOpen = !setOpen; draw(); place(); }
      else if (k === 'pre') preset(+b.dataset.w, +b.dataset.b);
      else if (k === 'snd') { st.snd = b.checked ? 1 : 0; if (st.snd) { audio(); ring('b'); } write(); plan(); }
      else if (k === 'm-sw' || k === 'm-po') { st.mode = k.slice(2); if (st.mode === 'sw') setOpen = false; write(); draw(); place(); }
      else if (k === 'min') { if (isMin()) { if (st.min) st.min = 0; else big = true; } else if (auto()) big = false; else st.min = 1; write(); draw(); place(); }
      else if (k === 'close') show(false);
    });
    drag();
    addEventListener('resize', () => { draw(); place(); });
    // leaving the questions: the next question page starts small again
    let q = auto();
    new MutationObserver(() => { const a = auto(); if (a !== q) { q = a; if (!a) big = false; draw(); place(); } }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }

  // drag it anywhere (mouse, finger, pen); a tap on the time of the small one makes it big again
  function drag() {
    let p = null;
    el.addEventListener('pointerdown', e => {
      if (e.button > 0 || e.target.closest('button,input,label')) return;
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
    if (st.mode === 'po') {
      audio(); flash = '';
      if (st.p0) { st.pacc = poEl(); st.p0 = 0; } else st.p0 = Date.now();
    } else if (st.t0) { st.acc = ms(); st.t0 = 0; } else st.t0 = Date.now();
    write(); draw();
  }
  function reset() {
    if (st.mode === 'po') { if (st.p0) return; st.ph = 'w'; st.pacc = 0; flash = ''; }
    else { if (st.t0) return; st.acc = 0; }
    write(); draw();
  }
  // end the block now: work → break (not counted as done), break → ready for work
  function skip() {
    audio(); unsched(); flash = '';
    const run = !!st.p0;
    st.ph = st.ph === 'w' ? 'b' : 'w'; st.pacc = 0; st.p0 = run || st.ph === 'b' ? Date.now() : 0;
    write(); draw();
  }
  function preset(w, b) {
    st.pw = w; st.pb = b;
    if (st.pacc >= poLen() && !st.p0) st.pacc = 0;
    write(); draw();
  }
  function show(v) {
    st.show = v ? 1 : 0; if (v) st.used = 1; write(); draw();
    if (v) place();
  }

  function draw() {
    if (!el) return;
    poSync();
    const po = st.mode === 'po', swRun = !!st.t0, poRun = !!st.p0, run = po ? poRun : swRun;
    const t = po ? poLeft() : ms(), txt = fmt(t);
    el.hidden = !st.show;
    el.classList.toggle('po', po); el.classList.toggle('brk', po && st.ph === 'b');
    el.classList.toggle('run', run); el.classList.toggle('min', isMin()); el.classList.toggle('long', t >= 3600e3);
    el.classList.toggle('flash', !!flash && po);
    el.querySelectorAll('.sw-seg button').forEach(b => { const on = b.dataset.sw === 'm-' + st.mode; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    el.querySelector('.sw-t').textContent = txt;
    const n = poDone();
    el.querySelector('.sw-ph').textContent = !po ? '' : flash ? flash : st.ph === 'b' ? 'Break' : 'Work ' + (n + 1) + (n ? ' · ' + n + ' done today' : '');
    const go = el.querySelector('.sw-go'), started = po ? st.pacc > 0 || st.ph === 'b' : t > 0;
    go.innerHTML = run ? IC.pause : IC.play;
    const gl = run ? 'Pause' : started ? 'Resume' : po ? 'Start working' : 'Start';
    go.setAttribute('aria-label', gl); go.title = gl;
    const re = el.querySelector('.sw-re'); re.innerHTML = IC.reset;
    re.disabled = run || !started;
    const rl = po ? 'Back to the start of a work block (pause first)' : 'Reset to zero (pause first)';
    re.setAttribute('aria-label', rl); re.title = rl;
    const sk = el.querySelector('.sw-sk'), sl = st.ph === 'w' ? 'Go to the break now' : 'End the break now';
    sk.setAttribute('aria-label', sl); sk.title = sl;
    el.querySelector('.sw-gr').classList.toggle('on', setOpen);
    const se = el.querySelector('.sw-set'); se.hidden = !(po && setOpen);
    se.querySelectorAll('[data-sw=pre]').forEach(b => b.classList.toggle('on', +b.dataset.w === st.pw && +b.dataset.b === st.pb));
    se.querySelector('[data-sw=snd]').checked = !!st.snd;
    el.querySelector('.sw-bar b').style.width = po ? (100 * Math.min(1, poEl() / poLen())).toFixed(2) + '%' : '0';
    // the top bar button: lit while shown; while hidden and running it shows the time (Pomodoro first)
    const b = document.getElementById('swbtn');
    if (b) {
      const hidRun = !st.show && (swRun || poRun), bt = b.querySelector('.swb-t');
      b.setAttribute('aria-pressed', st.show ? 'true' : 'false');
      b.classList.toggle('run', hidRun); b.classList.toggle('brk', hidRun && poRun && st.ph === 'b');
      b.classList.toggle('new', !st.used);   // a soft pulse until it has been opened once
      if (bt) bt.textContent = !hidRun ? '' : poRun ? (st.ph === 'b' ? 'Break ' : '') + fmt(poLeft()) : fmt(ms());
    }
    document.querySelectorAll('[data-swq]').forEach(q => { q.setAttribute('aria-pressed', st.show ? 'true' : 'false'); q.classList.toggle('on', !!st.show); });
    const sb = document.getElementById('sidesw'); if (sb) sb.setAttribute('aria-pressed', st.show ? 'true' : 'false');
    plan();
    const need = swRun || poRun;
    if (need && !tick) tick = setInterval(draw, 250);
    else if (!need && tick) { clearInterval(tick); tick = 0; }
  }

  // the stopwatch button of the question header (drawn by app.js with every question)
  document.addEventListener('click', e => { const q = e.target.closest && e.target.closest('[data-swq]'); if (q) { e.preventDefault(); show(!st.show); } });
  // another tab changed it: follow
  addEventListener('storage', e => { if (e.key === K) { st = read(); draw(); place(); } });
  let title0 = '';
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) title0 = document.title;
    else { if (/^⏰/.test(document.title)) document.title = title0 && !/^⏰/.test(title0) ? title0 : 'EFM2 Revision · S3 UM6SS'; draw(); }
  });
  // a tap anywhere lets the browser play the sound again after a reload (sound needs a gesture)
  addEventListener('pointerdown', () => { if ((st.p0 && st.snd) && (!AC || AC.state !== 'running')) { audio(); setTimeout(plan, 50); } }, true);

  function init() {
    if (!el) build();
    const b = document.getElementById('swbtn');
    if (b && !b.dataset.sw) { b.dataset.sw = '1'; b.addEventListener('click', () => show(!st.show)); }
    draw(); place();
  }
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
  window.EFM2SW = { toggle: () => show(!st.show), show, shown: () => !!st.show, sync: draw, _ms: ms, _po: () => ({ ph: st.ph, left: poLeft(), n: poDone(), run: !!st.p0 }) };
})();
