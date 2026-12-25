/* EFM2 · the loading bar (SAM, 23 Dec 2026): on a slow Wi-Fi, a bar that fills from 0 to 100 % in place of the small ECG sign.
   First script of the page: it also fills the opening screen (#boot, drawn by index.html before anything else has come).
   The percentage is real: bytes received over the size announced by the server. Before the first byte the bar only creeps up to
   about 10 %, so it starts moving; if the network stops, the bar stops too and a line says so.
   Nothing shows before 0.25 s: a page already on the device opens as before.
   - html(label): the bar for a whole page, put in #app while its files come. wait(promise): fills to 100 % before the page is drawn.
   - script(src), img(src): load a file and follow it. mini(box, get): the small bar over a slide or a figure. */
window.EFM2LOAD = (() => {
  const HIDE = 250, END = 240;                         // ms before a bar shows; ms to fill the last part
  const BOOT_BYTES = 1795000;                          // scripts and styles of index.html, unpacked (checked by build/tests/loading.js)
  const PACK = 3.7;                                    // our .js files are about 3.7 times bigger once unpacked (gzip)
  const now = () => performance.now(), web = /^https?:$/.test(location.protocol);
  const boot = document.getElementById('boot');
  let open = !!boot, bootSum = 0, raf = 0, last = 0;
  let st = { a: 0, b: .72, v: 0, t: 0, items: [], boot: true, end: false, label: '' };
  let moved = now(), real0 = -1;
  const live = new Set(), minis = new Set();

  /* ---------- how far ---------- */
  // near the end the size is only an estimate for packed files: slow down instead of passing 100 %
  const soft = x => x <= .8 ? x : .8 + .19 * (1 - Math.exp(-(x - .8) / .19));
  const mean = l => l.reduce((t, x) => t + x.p, 0) / l.length;
  function real() { return st.items.length ? mean(st.items) : st.boot ? Math.min(1, bootSum / BOOT_BYTES) : 0; }
  function goal() {
    if (st.end) return 1;
    const t = now() - st.t, creep = st.guess ? .9 * (1 - Math.exp(-t / 2500)) : .1 * (1 - Math.exp(-t / 1500));
    return st.a + (st.b - st.a) * Math.max(real(), creep);
  }
  const ease = (v, to, dt, k) => Math.max(v, v + (to - v) * (1 - Math.exp(-dt / k)));
  function paint(el, v, end) {
    const n = end && v > .985 ? 100 : Math.min(99, Math.floor(v * 100));
    el.style.setProperty('--p', n === 100 ? 1 : v.toFixed(4));
    if (el._n === n) return;
    el._n = n; el.querySelector('.ld-n').textContent = n; el.setAttribute('aria-valuenow', n);
  }
  const bars = document.getElementsByClassName('ld-m');
  function frame(t) {
    raf = 0;
    const dt = Math.min(100, t - last || 16); last = t;
    if (bars.length) {
      st.v = ease(st.v, goal(), dt, st.end ? 55 : 170);
      const r = real(); if (r !== real0) { real0 = r; moved = now(); }
      const el = now() - st.t, idle = now() - moved;
      const say = st.end ? '' : idle > 9000 && !st.guess ? 'Nothing is coming from the network. Check your Wi-Fi.' : el > 5000 ? 'The connection is slow. It is still loading.' : '';
      for (const b of bars) {
        paint(b, st.v, st.end);
        const s = b.querySelector('.ld-s'); if (s && s.textContent !== say) s.textContent = say;
      }
    }
    for (const m of minis) { if (!m.el.isConnected) { minis.delete(m); continue; } m.v = ease(m.v, Math.max(m.get(), .1 * (1 - Math.exp(-(now() - m.t) / 1500))), dt, 120); paint(m.el, m.v); }
    if (bars.length || minis.size) run();
  }
  function run() { if (!raf) raf = requestAnimationFrame(frame); }

  /* ---------- the bar of a page ---------- */
  const bar = (cls, label) => `<div class="ld ${cls}" role="progressbar" aria-label="${label || 'Loading'}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
      <p class="ld-h"><span class="ld-l">${label || 'Loading'}</span><span class="ld-c"><b class="ld-n">0</b>%</span></p><div class="ld-t"><i></i></div>${cls === 'ld-m' ? '<p class="ld-s" role="status"></p>' : ''}</div>`;
  // o.a → o.b: the part of the bar this step fills (the opening has three steps); o.guess: a step without a known size
  function html(label, o) {
    o = o || {}; const v = open ? st.v : 0;
    st = { a: o.a || (open ? v : 0), b: o.b || (open ? .99 : 1), v, t: now(), items: [...live], guess: o.guess, end: false, label };
    moved = now(); real0 = -1;
    if (open) { const l = boot.querySelector('.ld-l'); if (l) l.textContent = label; }
    run();
    return `<div class="splash">${bar('ld-m', label)}</div>`;
  }
  // the page can be drawn: the bar goes to 100 % first, only if it was already on the screen
  function wait(p) {
    const s = st;
    return p.then(x => {
      if (open || st !== s || now() - s.t < HIDE + 60 || !bars.length) return x;
      s.end = true; run();
      return new Promise(ok => setTimeout(() => ok(x), END));
    });
  }
  // the progress of a file asked for by another part of the page
  function follow(p, part) { let d = 0; p.then(() => { d = 1; }, () => { }); return () => { if (d) return 1; for (const x of live) if (x.src.includes(part)) return x.p; return 0; }; }
  function mini(box, get, label) {
    const d = document.createElement('div'); d.innerHTML = bar('ld-i', label);
    const m = { el: d.firstChild, get, v: 0, t: now() };
    box.appendChild(m.el); minis.add(m); run();
    return () => { minis.delete(m); m.el.remove(); };
  }

  /* ---------- the files ---------- */
  // reads a file and says how much has come; text: gives the text back
  async function grab(src, it, text) {
    const r = await fetch(src);
    if (!r.ok) throw new Error(r.status + ' ' + src);
    const size = (+r.headers.get('content-length') || 0) * (r.headers.get('content-encoding') ? PACK : 1);
    const dec = text && new TextDecoder(); let out = '';
    if (!r.body || !r.body.getReader) return text ? r.text() : r.blob();
    const rd = r.body.getReader(); let got = 0;
    for (; ;) {
      const { done, value } = await rd.read(); if (done) break;
      got += value.length; it.p = size ? soft(got / size) : soft(got / (got + 60000));
      if (dec) out += dec.decode(value, { stream: true });
    }
    return dec ? out + dec.decode() : '';
  }
  function tag(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error(src)); }; document.head.appendChild(s); }); }
  function script(src) {
    if (!web) return tag(src);
    const it = { p: 0, src }; live.add(it); st.items.push(it);
    return grab(src, it, true).then(t => {
      const s = document.createElement('script'); s.textContent = t + '\n//# sourceURL=' + src; document.head.appendChild(s); s.remove();
      it.p = 1; live.delete(it);
    }, e => { live.delete(it); throw e; });
  }
  // a picture; the same one asked twice (the next slide, prepared before the tap) is one download, already part of the way
  const IMG = new Map();
  function img(src) {
    let r = IMG.get(src);
    if (r) { IMG.delete(src); IMG.set(src, r); return r; }
    r = { p: 0, ok: false }; IMG.set(src, r);
    for (const [k, x] of IMG) { if (IMG.size <= 12) break; if (x.ok) IMG.delete(k); }
    r.done = (web ? grab(src, r) : Promise.resolve()).then(() => new Promise((ok, no) => {
      const im = r.im = new Image(); im.onload = ok; im.onerror = () => no(new Error(src)); im.src = src;
    })).then(() => { r.p = 1; r.ok = true; }, e => { if (IMG.get(src) === r) IMG.delete(src); throw e; });
    r.done.catch(() => { });
    return r;
  }

  /* ---------- the opening of the site ---------- */
  function close() {
    if (!open) return; open = false;
    if (now() < HIDE + 60) { boot.remove(); return; }
    st.end = true; run(); boot.classList.add('out');
    setTimeout(() => boot.remove(), END + 260);
  }
  if (open) {
    const own = u => u.startsWith(location.origin) && /\.(?:js|css)(?:\?|$)/.test(u), seen = new Set();
    const count = l => { for (const e of l) if (own(e.name) && !seen.has(e.name)) { seen.add(e.name); bootSum += e.decodedBodySize || 55000; } };
    try { new PerformanceObserver(l => count(l.getEntries())).observe({ type: 'resource', buffered: true }); } catch (e) { }
    // a file of the page itself did not come: say it, instead of a bar that waits for ever or a site with a part missing.
    // Without any network the site still opens with what the device has, if it can.
    let lost = false;
    addEventListener('error', e => { const x = e.target; if (x && x.tagName === 'SCRIPT' && x.src && own(x.src) && x.parentNode === document.body) lost = true; }, true);
    document.addEventListener('DOMContentLoaded', () => {
      if (!open || !lost) return;
      const a = document.getElementById('app'); if (!navigator.onLine && a && a.firstElementChild) return;
      boot.classList.add('bad');
      boot.querySelector('.ld').outerHTML = '<div class="ld-e" role="alert"><b>The site did not load.</b><p>The connection was lost on the way.</p><button type="button">Try again</button></div>';
      boot.querySelector('button').onclick = () => location.reload();
    });
    // the opening screen leaves when the first page is drawn under it
    const ready = () => { const a = document.getElementById('app'); return a && a.firstElementChild && !a.querySelector('.splash') && !boot.classList.contains('bad'); };
    const mo = new MutationObserver(() => { if (ready()) { mo.disconnect(); close(); } });
    mo.observe(document.body, { childList: true, subtree: true });
    run();
  }
  return { html, wait, mini, follow, script, img, _t: { bytes: BOOT_BYTES, st: () => st } };
})();
