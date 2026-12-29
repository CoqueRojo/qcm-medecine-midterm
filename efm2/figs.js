/* ==============================================================
   EFM2 · the pictures of the summaries (SAM, 27 Dec 2026: "the pictures are ugly and badly shown in the summaries").
   Every drawing, course picture and photo gets the same plate: the picture, then one line with its caption and its slide.
   - A drawing is shown at the size where its labels read like the text of the page (TXT), whatever its own scale: before,
     the same site had labels from 5 to 32 px. Its view box is cut to what is really drawn, so nothing touches the edge.
   - A picture that stays readable in a third of the section sits on the right and the text flows around it (.fg-f);
     the others take the whole width, above the text.
   - A tap opens it full screen, with the other pictures of the chapter (arrows, swipe, second tap = twice as big).
   dress(article) is called by renderSum (app.js) before Essentials is mounted. Styles: figs.css. Test: build/tests/figs.js.
   ===================================================================== */
window.EFM2FIG = (() => {
  const TXT = 14, SIDEW = 316, SIDETXT = 11, ZI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 4.5h5v5M19.5 4.5l-6 6M9.5 19.5h-5v-5M4.5 19.5l6-6"/></svg>';
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
  const REF = /\s*\(((?:after |from )?(?:slides?|pages?|s|p)\.? ?\d(?:[\d\s,–+-]|and |s(?=\d))*)\)\s*\.?\s*$/i;
  const FONT = ['400 14px "Mona Sans"', '700 14px "Mona Sans"'];

  // size of the letters of a drawing, in its own units: the one most of its characters have
  function letters(svg) {
    const m = {}; let all = 0;
    svg.querySelectorAll('text').forEach(t => { [...(t.querySelector('tspan') ? t.querySelectorAll('tspan') : [t])].forEach(x => { const n = x.textContent.trim().length, s = parseFloat(getComputedStyle(x).fontSize); if (n && s) { m[s] = (m[s] || 0) + n; all += n; } }); });
    let c = 0; for (const s of Object.keys(m).map(Number).sort((a, b) => a - b)) { c += m[s]; if (c >= all / 2) return s; }
    return 0;
  }
  // the view box, cut to the drawing (or grown to it: some labels went past the edge)
  function crop(svg) {
    if (svg.closest('.dps') || svg.querySelector('[clip-path],clipPath,mask')) return;   // .dps: one drawing cut in pieces by its view boxes
    let b; try { b = svg.getBBox(); } catch (e) { return; }
    if (!(b.width > 1 && b.height > 1)) return;
    const pad = (letters(svg) || b.width / 40) * .5;
    svg.setAttribute('viewBox', [b.x - pad, b.y - pad, b.width + 2 * pad, b.height + 2 * pad].map(x => +x.toFixed(1)).join(' '));
  }
  const vbox = svg => svg.viewBox.baseVal;
  // the width at which the labels are n px high
  const widthFor = (svg, n) => { const v = vbox(svg), f = letters(svg); return f ? v.width * n / f : Math.min(440, v.width * 1.5); };
  const share = (x, w) => { const c = x.closest('.fcard'); if (c) c.style.setProperty('--g', Math.round(w)); };
  function fit(svg) {
    if (!svg.isConnected) return;
    crop(svg);
    const v = vbox(svg); if (!v.width) return;
    const w = Math.max(Math.min(widthFor(svg, TXT), 780, 520 * v.width / v.height), letters(svg) ? Math.min(widthFor(svg, 10), 780) : 0);
    svg.style.setProperty('--w', Math.round(w) + 'px');
    svg.style.aspectRatio = v.width + '/' + v.height;
    share(svg, svg.closest('.dps') ? 1200 : w);
  }
  function ratio(img, on) {
    const f = () => { if (img.naturalWidth) on(img.naturalWidth / img.naturalHeight, img.naturalWidth); };
    if (img.complete) f(); else img.addEventListener('load', f, { once: true });
  }

  // white in the four corners: a drawing on paper; else a photo, which goes to the edges of its plate
  function paper(img) {
    try {
      const c = document.createElement('canvas'), n = 24; c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); g.drawImage(img, 0, 0, n, n);
      const d = g.getImageData(0, 0, n, n).data, at = (x, y) => { const k = 4 * (y * n + x); return Math.min(d[k], d[k + 1], d[k + 2]); };
      return [[1, 1], [n - 2, 1], [1, n - 2], [n - 2, n - 2]].filter(([x, y]) => at(x, y) > 225).length > 1;
    } catch (e) { return true; }
  }
  // full rows of the same height, about H px: every way to cut the list in rows is tried. r: the shapes, most: pictures per row, min: narrowest
  function cut(r, W, H, gap, most, min) {
    const n = r.length; let best = null;
    for (let m = 0; m < 1 << (n - 1); m++) {
      const l = [[0]]; for (let i = 1; i < n; i++) m >> (i - 1) & 1 ? l.push([i]) : l[l.length - 1].push(i);
      const hs = l.map(a => (W - gap * (a.length - 1)) / a.reduce((s, i) => s + r[i], 0));
      const c = hs.reduce((s, h, k) => s + Math.log(h / H) ** 2 + (l[k].length > most ? 9 : 0) + (Math.min(...l[k].map(i => r[i])) * h < min ? 1 : 0), 0) / l.length + .02 * l.length;
      if (!best || c < best.c) best = { c, l, hs };
    }
    return best;
  }
  const part = (a, i, r, gap, max = 1) => `0 0 calc((100% - ${gap * (a.length - 1)}px)*${(Math.min(1, max) * r[i] / a.reduce((x, j) => x + r[j], 0)).toFixed(5)} - .1px)`;
  // the pictures of a lecture: each plate as wide as its picture needs
  function rows(g) {
    const it = [...g.children].filter(x => x.classList.contains('fg')), W = g.clientWidth, n = it.length; if (!n || !W) return;
    const ph = W < 560, H = ph ? 140 : 235, gap = ph ? 8 : 13, r = it.map(x => Math.min(2.4, Math.max(ph ? .85 : .8, parseFloat(x.style.getPropertyValue('--r')) || 1.3)));
    const best = cut(r, W, H, gap, ph ? 2 : 3, ph ? 130 : 185);
    best.l.forEach((a, k) => { a.forEach(i => {
      it[i].style.flex = part(a, i, r, gap);
      it[i].classList.toggle('fg-nw', r[i] * best.hs[k] < 250);
      it[i].querySelector('.fg-s').style.height = Math.round(Math.min(best.hs[k], H * 1.45)) + 'px';
    }); });
  }

  // several photos in one plate: the same rows, the caption of each under it
  function photos(s) {
    const it = [...s.children], W = s.clientWidth; if (!it.length || !W) return;
    const H = W < 400 ? 150 : 210, r = it.map(x => parseFloat(x.style.getPropertyValue('--r')) || 1.3), best = cut(r, W, H, 3, 5, 105);
    best.l.forEach((a, k) => a.forEach(i => { it[i].style.flex = part(a, i, r, 3, H * 1.75 / best.hs[k]); }));
  }

  // "Epi-, meso-, hypotympanum (slide 44)" → the caption, then "Slide 44" apart on the right
  function caption(from) {
    const c = el('div', 'fg-c'), t = el('div', 'fg-t'); c.append(t);
    let ref = '';
    from.forEach(n => {
      const p = el('p', n.classList && n.classList.contains('dpf-s') ? 'fg-by' : ''); while (n.firstChild) p.append(n.firstChild); n.remove();
      let last = p.lastChild; while (last && last.nodeType === 1 && last.lastChild && !p.classList.contains('fg-by')) last = last.lastChild;
      const m = !ref && last && last.nodeType === 3 && REF.exec(last.data);
      if (m) { ref = m[1].replace(/^s\.? ?(?=\d)/i, 'slide ').replace(/^p\.? ?(?=\d)/i, 'page ').replace(/([\s,–])s(?=\d)/g, '$1').replace(/^slide (?=\d+\s*[–,+-])/, 'slides '); last.data = last.data.slice(0, m.index); }
      if (p.textContent.trim()) t.append(p);
    });
    if (ref) c.append(el('span', 'fg-n', ref[0].toUpperCase() + ref.slice(1)));
    return c;
  }

  function drawing(v) {
    v.classList.add('fg-svg'); v.removeAttribute('width'); v.removeAttribute('height'); v.style.maxWidth = ''; v.style.overflow = '';
    if (v.querySelector('[textLength]')) v.classList.add('fg-tl');
  }
  function plate(fig, again) {
    if (fig.querySelector('.dpv') || !fig.querySelector('svg,img')) return;   // a small table drawn as a figure
    const dpf = fig.querySelector('.dpf'), cells = dpf ? [...dpf.querySelectorAll('.dpf-i')] : [], many = cells.length > 1;
    fig.classList.add('fg');
    const s = el('div', 'fg-s');
    let cap;
    if (many) {
      s.classList.add('fg-row');
      cells.forEach(c => { c.classList.add('fg-i'); s.append(c); });
      cap = caption([...fig.querySelectorAll('.cap,.dpf-n,.dpf-s')]);
      fig.classList.add('fg-m');
    } else {
      const caps = [...fig.querySelectorAll('.cap,.dpf-i>p,.dpf-n,.dpf-s,figcaption')];
      const dps = fig.querySelector('.dps');
      cap = caption(caps);
      if (dps) s.append(dps); else fig.querySelectorAll('svg,img').forEach(x => s.append(x));
    }
    if (dpf && dpf.classList.contains('wide')) fig.classList.add('fg-w');
    fig.textContent = ''; fig.append(s, cap);
    const z = el('button', 'fg-z', ZI); z.type = 'button'; z.setAttribute('aria-label', 'Enlarge: ' + (cap.textContent.trim() || fig.textContent.trim() || 'the picture').slice(0, 90));
    cap.append(z); if (cap.children.length === 2 && !cap.firstChild.childNodes.length) cap.classList.add('fg-e');
    s.querySelectorAll('svg').forEach(drawing);
    s.querySelectorAll('img').forEach(i => {
      i.draggable = false; if (!i.alt) i.alt = (i.closest('.fg-i') || cap).textContent.trim();
      const photo = !!i.closest('.fg-i') || /(^|\/)pics\//.test(i.getAttribute('src') || '');
      if (photo) i.classList.add('fg-ph');
      const src = i.getAttribute('src'), dense = +i.dataset.d || 1, png = /\/(bc|end)\/[^/]+\.(png|webp)$/.test(src);   // a drawing saved as it is in the book: letters of about 13 px
      const pt = /\.svg$/.test(src);   // a drawing in its own file, in points: its letters are 7 to 8 pt
      ratio(i, (r, w) => { w /= dense; (i.closest('.fg-i') || i).style.setProperty('--r', r.toFixed(3)); i.style.setProperty('--nw', Math.round(pt ? w * 2.1 : png ? w * 1.08 : w * .9) + 'px'); if (pt) i.classList.add('fg-pt'); else i.style.setProperty('--mx', Math.round(w * (dense > 1.3 ? 1.4 : w < 700 ? 1.05 : 1.2)) + 'px'); if (png && paper(i) && w * SIDETXT / 13 > SIDEW - 26) i.classList.add('fg-big'); share(fig, many ? 1200 : pt ? w * 2 : png ? w * 1.2 : Math.min(560, r * 320));
        if (fig.closest('.fg-g')) { fig.style.setProperty('--r', r.toFixed(3)); if (!paper(i)) fig.classList.add('fg-full'); }
        again(); });
    });
  }

  function dress(root) {
    if (!root) return;
    // a picture that arrives, or another width of page: placed again, once
    let t = 0, ready = false; const again = () => { if (ready && !t) t = requestAnimationFrame(() => { t = 0; if (root.isConnected) lay(); }); };
    let w0 = root.clientWidth; const ro = window.ResizeObserver && new ResizeObserver(() => { if (!root.isConnected) ro.disconnect(); else if (root.clientWidth !== w0) { w0 = root.clientWidth; again(); } }); if (ro) ro.observe(root);
    root.querySelectorAll('.slides:has(>figure),.row:has(>.im)').forEach(g => g.classList.add('fg-g'));
    root.querySelectorAll('.fig,.im,.slides figure').forEach(f => plate(f, again));
    root.querySelectorAll('.fcard').forEach(c => { if (!c.querySelector('.fg')) c.classList.add('fg-no'); });
    const size = () => root.querySelectorAll('svg.fg-svg').forEach(fit);
    size();
    // where the pictures of a section go: on the right of the text when they stay readable there, else above it
    const place = () => root.querySelectorAll('.side').forEach(d => {
      const a = d.querySelector(':scope>.aside'), m = d.querySelector(':scope>.main'); if (!a || !m) return;
      if (a.nextElementSibling !== m) d.insertBefore(a, m);
      const v = [...a.querySelectorAll('svg.fg-svg')];
      const wide = !!a.querySelector('.fg-w,.fg-big') || v.some(x => !x.closest('.dps') && widthFor(x, SIDETXT) > SIDEW - 26);
      d.classList.add('fg-d'); d.classList.toggle('fg-f', !wide);
      // a table too wide for the space left would drop below the picture and leave a hole: then the picture goes above
      if (!wide && getComputedStyle(a).float === 'right') { const ab = a.getBoundingClientRect(); let y = d.getBoundingClientRect().top; for (const c of m.children) { const r = c.getBoundingClientRect(); if (r.height && r.top < ab.bottom + 40 && r.top - y > 55) { d.classList.remove('fg-f'); break; } if (r.height) y = r.bottom; } }
    });
    const lay = () => { root.querySelectorAll('.fg-g').forEach(rows); place(); root.querySelectorAll('.fg-row').forEach(photos); };
    lay(); ready = true;
    // the letters of the site come after the page on a slow line: measured again with them
    if (document.fonts && !FONT.every(f => document.fonts.check(f))) Promise.all(FONT.map(f => document.fonts.load(f))).then(() => { if (root.isConnected) { size(); lay(); } }).catch(() => { });
    root.addEventListener('click', e => {
      const p = e.target.closest('.fg-s,.fg-z'); if (!p || e.target.closest('a') || e.target.closest('.sec.hidden')) return;
      const f = p.closest('.fg'), pic = e.target.closest('svg.fg-svg,img') || (e.target.closest('.fg-i') || f).querySelector('svg.fg-svg,img');
      open(root, pic, f.querySelector('.fg-z'));
    });
  }

  /* ---------- full screen ---------- */
  let Z = null;
  const close = () => { if (!Z) return; const b = Z.back; Z.o.remove(); removeEventListener('keydown', Z.key, true); removeEventListener('hashchange', close); document.documentElement.classList.remove('fgz-on'); Z = null; if (b && b.isConnected) b.focus({ preventScroll: true }); };
  function list(root) {
    const seen = new Set();
    return [...root.querySelectorAll('.fg svg.fg-svg,.fg img')].map(p => {
      const f = p.closest('.fg'), i = p.closest('.fg-i'), q = i && i.querySelector('p'), t = f.querySelector('.fg-t'), n = f.querySelector('.fg-n');
      const by = f.querySelector('.fg-by');
      const cap = i ? (q ? q.innerHTML : '') : [...t.querySelectorAll('p:not(.fg-by)')].map(x => x.innerHTML).join('<br>');
      return { p, cap, ref: n ? n.textContent : '', by: by ? by.innerHTML : '' };
    }).filter(x => { const k = x.cap && x.p.closest('.dps') === null ? x.cap + x.ref : ''; if (k && seen.has(k)) return false; seen.add(k); return true; });
  }
  function open(root, pic, back) {
    close();
    const L = root.matches && root.matches('.sum') ? list(root) : [{ p: pic, cap: '', ref: '', by: '' }];
    let i = L.findIndex(x => x.p === pic);
    if (i < 0) { const f = pic.closest('.fg'), t = f.querySelector('.fg-t'); const h = [...t.querySelectorAll('p:not(.fg-by)')].map(x => x.innerHTML).join('<br>'); i = Math.max(0, L.findIndex(x => x.cap === h)); }   // the same drawing, shown higher in the chapter
    const o = el('div', 'fgz', `<div class="fgz-b"><span class="fgz-k"></span><button class="fgz-x" type="button" aria-label="Close">×</button></div><div class="fgz-m"><div class="fgz-p"></div></div><div class="fgz-c"></div>${L.length > 1 ? '<button class="fgz-a pv" type="button" aria-label="Previous picture">‹</button><button class="fgz-a nx" type="button" aria-label="Next picture">›</button>' : ''}`);
    o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Large picture');
    const m = o.querySelector('.fgz-m'), pl = o.querySelector('.fgz-p');
    const big = (on, e) => { const r = pl.getBoundingClientRect(), fx = e ? (e.clientX - r.left) / r.width : .5, fy = e ? (e.clientY - r.top) / r.height : .5; o.classList.toggle('big', on); if (on) { m.scrollLeft = fx * m.scrollWidth - m.clientWidth / 2; m.scrollTop = fy * m.scrollHeight - m.clientHeight / 2; } };
    const show = () => {
      const x = L[i], c = x.p.cloneNode(true); c.removeAttribute('style'); c.removeAttribute('loading');
      const r = x.p.tagName === 'IMG' ? (x.p.naturalWidth || 4) / (x.p.naturalHeight || 3) : vbox(x.p).width / vbox(x.p).height;
      o.classList.remove('big'); pl.style.setProperty('--r', r.toFixed(3)); pl.classList.toggle('ph', c.classList.contains('fg-ph')); pl.replaceChildren(c); pl.style.setProperty('--top', x.p.tagName === 'IMG' && !/\.svg$/.test(x.p.getAttribute('src')) ? Math.max(x.p.naturalWidth * 1.15, Math.min(560, x.p.naturalWidth * 2)) + 'px' : '1240px');   // never blown up until it blurs
     
      o.querySelector('.fgz-k').textContent = L.length > 1 ? `${i + 1} / ${L.length}` : '';
      o.querySelector('.fgz-c').innerHTML = `${x.cap ? `<p>${x.cap}</p>` : ''}${x.ref ? `<span>${x.ref}</span>` : ''}${x.by ? `<small>${x.by}</small>` : ''}`;
    };
    const go = d => { if (L.length > 1) { i = (i + d + L.length) % L.length; show(); } };
    const key = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.stopPropagation(); if (!o.classList.contains('big')) { e.preventDefault(); go(e.key === 'ArrowLeft' ? -1 : 1); } }
      else if (e.key === 'Tab') { const b = [...o.querySelectorAll('button,a')], k = b.indexOf(document.activeElement); e.preventDefault(); b[(k + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus(); }
    };
    o.onclick = e => {
      if (e.target.closest('.fgz-x')) return close();
      const a = e.target.closest('.fgz-a'); if (a) return go(a.classList.contains('pv') ? -1 : 1);
      if (e.target.closest('.fgz-p')) return big(!o.classList.contains('big'), e);
      if (!e.target.closest('.fgz-c,.fgz-b')) close();
    };
    let sx = null, sy = 0;
    m.addEventListener('touchstart', e => { sx = e.touches.length === 1 && !o.classList.contains('big') ? e.touches[0].clientX : null; sy = e.touches[0].clientY; }, { passive: true });
    m.addEventListener('touchend', e => { if (sx === null) return; const t = e.changedTouches[0], dx = t.clientX - sx; sx = null; if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(t.clientY - sy)) go(dx < 0 ? 1 : -1); }, { passive: true });
    Z = { o, key, back }; show(); document.body.append(o); document.documentElement.classList.add('fgz-on');
    addEventListener('keydown', key, true); addEventListener('hashchange', close); o.querySelector('.fgz-x').focus();
  }
  // the picture of a question opens the same way
  document.addEventListener('click', e => { const i = e.target.closest && e.target.closest('.fig:not(.fg)>img'); if (i) open(document.body, i, null); });
  return { dress, open, close };
})();
