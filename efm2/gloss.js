/* EFM2 word definitions (SAM, 21 Dec 2026): "when I pass my mouse over a medical word, a small menu shows its
   definition in simple English and in French".
   Mouse: rest on a word. Phone / tablet: tap a word in a text; in an answer option or a flashcard, where a tap
   already does something, touch and hold it. Never during an exam (a question card with data-ex).
   Nothing is added to the page text (no tag around the words): the word under the pointer is found with the
   caret position, so pages stay as fast as before and every page works, drawings included.
   Words: build/gloss/*.txt -> node build/gloss/build.js -> gloss-data.js, loaded once when the browser is idle.
   Switch: "Word definitions" in the menu, kept on this device (localStorage efm2-gl, '0' = off). */
(function () {
  /* ---------- words: the same form for a word, its plural and its US / UK spelling ---------- */
  const TOK = /[\p{L}\p{N}₀-₉]+(?:['’]\p{L}+)*/gu;
  const abbr = w => /\p{Lu}.*\p{Lu}/u.test(w) || /^\p{Lu}\p{N}*$/u.test(w);     // ACTH, PaCO2, T
  const digits = w => w.replace(/[₀-₉]/g, c => String(c.charCodeAt(0) - 0x2080));
  const bare = w => digits(w).replace(/['’]s?$/, '').replace(/(\p{Lu}{2})s$/u, '$1');   // PaCO₂ -> PaCO2, Crohn's -> Crohn, EPSPs -> EPSP
  function base(w) {
    let s = bare(w).toLowerCase();
    if (s.length > 4) s = s.replace(/ae$/, 'a');
    s = s.replace(/ae|oe|æ|œ/g, 'e').replace(/our(?=$|s$|ed$|ing$)/, 'or').replace(/ys(e|ed|es|ing)$/, 'yz$1').replace(/is(e|ed|es|ing|ation|ations)$/, 'iz$1');
    if (s.length > 4) {
      if (/ies$/.test(s)) s = s.slice(0, -3) + 'y';
      else if (/(x|ch|sh|ss)es$/.test(s)) s = s.slice(0, -2);
      else if (/[^sui]s$/.test(s)) s = s.slice(0, -1);
      else if (/is$/.test(s)) s = s.slice(0, -2) + 'e';                          // metastasis, metastases
      if (/us$/.test(s)) s = s.slice(0, -1); else if (/i$/.test(s)) s = s.slice(0, -1) + 'u';   // bronchus, bronchi
      else if (/um$/.test(s)) s = s.slice(0, -2) + 'a';                          // atrium, atria
    }
    return s;
  }
  const words = t => { const o = []; let m; TOK.lastIndex = 0; while ((m = TOK.exec(t))) o.push({ w: m[0], a: m.index, b: m.index + m[0].length }); return o; };
  // a key: its words, and how each must be written (abbreviations and names keep their capitals)
  const keyOf = k => words(k).map(x => { const w = bare(x.w); return { n: base(w), x: abbr(w) ? w : '', up: /^\p{Lu}/u.test(w) }; });
  function same(k, w) {
    const t = bare(w);
    if (k.x) return t === k.x;
    if (k.up && !/^\p{Lu}/u.test(t)) return false;
    return base(t) === k.n;
  }
  /* data = [[keys joined with |, simple English, French], ...] */
  function index(data) {
    const ix = new Map();
    data.forEach((d, i) => d[0].split('|').forEach(k => {
      const ks = keyOf(k); if (!ks.length) return;
      const h = ks[0].x ? '=' + ks[0].x : ks[0].n;
      if (!ix.has(h)) ix.set(h, []);
      ix.get(h).push({ k, ks, i });
    }));
    for (const l of ix.values()) l.sort((a, b) => b.ks.length - a.ks.length);
    return ix;
  }
  // the terms of a text, longest first, left to right: "acute kidney injury" wins over "acute" and "kidney"
  function find(ix, text) {
    const ws = words(text), out = [];
    for (let p = 0; p < ws.length; p++) {
      const t = bare(ws[p].w), c = [].concat(ix.get('=' + t) || [], ix.get(base(t)) || []);
      let hit = null;
      for (const e of c) {
        if (hit && e.ks.length <= hit.ks.length) continue;
        if (p + e.ks.length > ws.length) continue;
        let ok = true;
        for (let j = 0; ok && j < e.ks.length; j++) ok = same(e.ks[j], ws[p + j].w) && (!j || /^[\s\u00a0\-‑–]+$/.test(text.slice(ws[p + j - 1].b, ws[p + j].a)));
        if (ok) hit = e;
      }
      if (hit) { out.push({ a: ws[p].a, b: ws[p + hit.ks.length - 1].b, k: hit.k, i: hit.i }); p += hit.ks.length - 1; }
    }
    return out;
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports = { base, words, keyOf, index, find }; return; }

  /* ---------- the page ---------- */
  const K = 'efm2-gl';
  let on = true; try { on = localStorage.getItem(K) !== '0'; } catch (e) { }
  let ix = null, data = null, asked = false, box = null, cur = null, showT = 0, hideT = 0;
  function load() {
    if (asked || !on) return; asked = true;
    const s = document.createElement('script');
    s.src = 'gloss-data.js?v=' + (window.EFM2_V || '');
    s.onload = () => { data = window.EFM2_GLOSS || []; ix = index(data); };
    s.onerror = () => { asked = false; s.remove(); };
    document.head.appendChild(s);
  }
  const INLINE = /^(A|B|I|U|EM|STRONG|SPAN|SUB|SUP|SMALL|G|R|MARK|CODE|S|Q|FONT|LABEL)$/i;
  // the text around a node: its block (paragraph, cell, option...) with the place of each text node in it
  function blockText(node) {
    let el = node.parentElement;
    while (el && INLINE.test(el.tagName) && el.parentElement && getComputedStyle(el).display.startsWith('inline')) el = el.parentElement;
    const parts = []; let t = '';
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n; while ((n = w.nextNode())) {
      if (n.nodeType === 3) { parts.push({ n, a: t.length }); t += n.data; }
      else if (!INLINE.test(n.tagName) || !getComputedStyle(n).display.startsWith('inline')) t += '\n.\n';   // a cut: no term across two blocks
    }
    return { t, parts };
  }
  function caret(x, y) {
    if (document.caretPositionFromPoint) { const c = document.caretPositionFromPoint(x, y); return c && { n: c.offsetNode, o: c.offset }; }
    if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); return r && { n: r.startContainer, o: r.startOffset }; }
    return null;
  }
  const inside = (r, x, y, p) => x >= r.left - p && x <= r.right + p && y >= r.top - p && y <= r.bottom + p;
  // where words answer: the page and the course panel; not the menus, not an exam, not an answer still hidden
  const AREA = '#app, #course';
  const NO = 'input, textarea, select, nav, .lbx-b, .lbx-ws, .evnav, [data-ex], .sec.hidden .bd, .fcardx:not(.flip) .fb, .vp-dx, .vp-side';
  function wordAt(x, y, target) {
    if (!ix || !target || !target.closest || !target.closest(AREA) || target.closest(NO)) return null;
    const svg = target.closest('svg');
    if (svg) {
      const tx = target.closest('text'); if (!tx || !tx.getCharNumAtPosition || !tx.getScreenCTM()) return null;
      const p = svg.createSVGPoint(); p.x = x; p.y = y;
      const c = tx.getCharNumAtPosition(p.matrixTransform(tx.getScreenCTM().inverse())); if (c < 0) return null;
      const h = find(ix, tx.textContent).find(m => c >= m.a && c < m.b);
      return h && { k: h.k, i: h.i, r: tx.getBoundingClientRect(), id: tx, a: h.a };
    }
    const c = caret(x, y); if (!c || !c.n || c.n.nodeType !== 3) return null;
    const bt = blockText(c.n), me = bt.parts.find(q => q.n === c.n); if (!me) return null;
    const at = me.a + c.o, h = find(ix, bt.t).find(m => at >= m.a && at <= m.b);
    if (!h) return null;
    const range = document.createRange();
    const pos = i => { let q = bt.parts[0]; for (const z of bt.parts) if (z.a <= i) q = z; return [q.n, Math.min(q.n.length, i - q.a)]; };
    range.setStart(...pos(h.a)); const e = pos(h.b - 1); range.setEnd(e[0], Math.min(e[0].length, e[1] + 1));
    const r = [...range.getClientRects()].find(q => inside(q, x, y, 3));         // the caret snaps to the nearest letter: is the pointer really on the word?
    return r ? { k: h.k, i: h.i, r, range, id: c.n, a: h.a } : null;
  }

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function show(h, touch) {
    clearTimeout(hideT);
    if (cur && cur.id === h.id && cur.a === h.a) return;
    cur = h;
    if (!box) { box = document.createElement('div'); box.id = 'gloss'; box.className = 'gloss'; box.setAttribute('role', 'tooltip'); document.body.appendChild(box); box.addEventListener('click', hide); }
    const d = data[h.i], m = /^([^:]{2,90}?) : ([\s\S]+)$/.exec(d[2]);
    const fr = m ? `<b>${esc(m[1])}</b> : ${esc(m[2])}` : esc(d[2]);
    box.innerHTML = `<p class="gl-t">${esc(h.k[0].toUpperCase() + h.k.slice(1))}</p><p class="gl-l"><i>EN</i><span lang="en">${esc(d[1])}</span></p><p class="gl-l"><i>FR</i><span lang="fr">${fr}</span></p>`;
    box.classList.toggle('touch', !!touch); box.hidden = false;
    // under the word, or above it when there is no room; always inside the window
    const vw = document.documentElement.clientWidth, vh = innerHeight, w = box.offsetWidth, hh = box.offsetHeight, bar = touch ? 76 : 8;
    const below = h.r.bottom + 8 + hh <= vh - bar, y = below ? h.r.bottom + 8 : Math.max(8, h.r.top - hh - 8);
    box.style.left = Math.min(Math.max(8, h.r.left + h.r.width / 2 - w / 2), Math.max(8, vw - w - 8)) + 'px';
    box.style.top = y + 'px';
    if (window.Highlight && CSS.highlights) { if (h.range) CSS.highlights.set('gloss', new Highlight(h.range)); else CSS.highlights.delete('gloss'); }
  }
  function hide() {
    clearTimeout(showT); clearTimeout(hideT); cur = null;
    if (box) box.hidden = true;
    if (window.CSS && CSS.highlights) CSS.highlights.delete('gloss');
  }
  const later = () => { clearTimeout(hideT); hideT = setTimeout(hide, 120); };

  /* ---------- mouse ---------- */
  let raf = 0, mx = 0, my = 0, mt = null;
  document.addEventListener('pointermove', e => {
    if (!on || e.pointerType !== 'mouse') return;
    mx = e.clientX; my = e.clientY; mt = e.target;
    if (e.buttons) { hide(); return; }                                           // selecting text or dragging
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0; clearTimeout(showT);
      if (cur) { if (inside(cur.r, mx, my, 2)) { clearTimeout(hideT); return; } later(); }
      showT = setTimeout(() => { const h = on && wordAt(mx, my, mt); if (h) show(h); }, cur ? 90 : 220);
    });
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', hide);

  /* ---------- finger: tap in a text, hold in an option or a flashcard ---------- */
  const HOLD = '.opt, .fcardx', ACT = 'a, button, summary, label, [role=button], [role=checkbox], [onclick]';
  let tp = null, eat = 0, tapped = 0;
  document.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') { hide(); return; }
    if (box && box.contains(e.target)) return;
    const open = !!cur; hide(); if (!on) return; load();
    tp = { x: e.clientX, y: e.clientY, t: e.target, at: Date.now(), open };
    if (e.target.closest && e.target.closest(HOLD)) tp.h = setTimeout(() => {
      const h = tp && wordAt(tp.x, tp.y, tp.t); if (h) { show(h, true); eat = 1; }   // the tap that ends the hold must not tick the option
    }, 420);
  }, { passive: true });
  const drop = () => { if (tp) clearTimeout(tp.h); tp = null; };
  document.addEventListener('pointermove', e => { if (tp && Math.hypot(e.clientX - tp.x, e.clientY - tp.y) > 10) drop(); }, { passive: true });
  document.addEventListener('pointercancel', drop);
  document.addEventListener('pointerup', e => {
    if (!tp) return; const p = tp; drop();
    if (eat) { tapped = Date.now(); setTimeout(() => { eat = 0; }, 400); return; }
    if (p.t.closest && (p.t.closest(ACT) || p.t.closest(HOLD)) || Date.now() - p.at > 350) return;
    const h = wordAt(e.clientX, e.clientY, p.t); if (h) { show(h, true); tapped = Date.now(); }
  });
  document.addEventListener('click', e => { if (eat) { eat = 0; e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest(HOLD) && (eat || cur && Date.now() - tapped < 1500)) e.preventDefault(); });

  addEventListener('scroll', () => { if (cur) hide(); }, { passive: true, capture: true });
  addEventListener('hashchange', hide); addEventListener('resize', hide);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });

  function set(v) { on = !!v; try { localStorage.setItem(K, on ? '1' : '0'); } catch (e) { } if (on) load(); else hide(); sync(); }
  function sync() { const b = document.getElementById('sidegl'); if (b) b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  const idle = window.requestIdleCallback || (f => setTimeout(f, 1200));
  if (document.readyState === 'complete') idle(load); else addEventListener('load', () => idle(load));
  window.EFM2GL = { on: () => on, toggle: () => set(!on), set, sync, ready: () => !!ix, _find: t => ix ? find(ix, t) : [] };
})();
