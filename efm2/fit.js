/* EFM2 · the site takes the whole screen, whatever the screen or the zoom (SAM, 24 Dec 2026).
   Every size of the site is in px, drawn for a window of up to 1440 px. Three cases need a scale (html{zoom}):
   1. a big window (large monitor, TV, browser zoomed out): everything grows together instead of leaving empty bands;
   2. a phone whose browser asks for the "desktop site": it pretends to be 980 px wide, so the page came tiny.
      The page gets its phone layout back: the widths written in the styles are compared with the real screen.
   3. text enlarged by the browser of a phone (Safari's AA button, 150 % and more): under 320 px wide nothing fits,
      so the page is drawn 320 px wide and scaled to the screen; the text stays bigger than usual.
   Between them (phones, tablets, laptops) the scale is 1 and nothing changes. The two-finger zoom is never touched.
   In the styles: never write 100vh or 50vw, write calc(100*var(--vh)), calc(50*var(--vw)) (fit.css), they follow the scale.
   In the scripts: EFM2FIT.w() and h() = the window in the px of the styles, rect(el), x(clientX), mq(query). */
window.EFM2FIT = (() => {
  const R = document.documentElement, BASE = 1440, TALL = 700, MAX = 2.6, SMALL = 320;
  let z = 1, desk = false;
  const upright = () => { const o = screen.orientation && screen.orientation.type; return o ? /^portrait/.test(o) : innerHeight >= innerWidth; };
  function want() {
    const W = innerWidth, H = innerHeight, a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height), real = upright() ? a : b;
    if (matchMedia('(pointer:coarse)').matches && a > 0 && a < 600 && W >= 800 && W > real * 1.35) return [W / real, true];
    if (W < SMALL) return [Math.max(.5, W / SMALL), false];
    return [Math.min(MAX, Math.max(1, Math.min(W / BASE, H / TALL))), false];
  }
  // "(max-width:760px)" becomes "(max-width:1890px)" on a phone that says it is 980 px wide instead of 393
  const scaled = q => desk ? q.replace(/((?:min|max)-(?:width|height):\s*)([\d.]+)px/g, (m, k, n) => k + (n * z).toFixed(1) + 'px') : q;
  const orig = new Map();
  function rules() {
    if (!desk && !orig.size) return;
    const walk = list => { for (const r of list) if (r.media && r.cssRules) { if (!orig.has(r)) orig.set(r, r.media.mediaText); const t = scaled(orig.get(r)); if (r.media.mediaText !== t) r.media.mediaText = t; walk(r.cssRules); } };
    for (const s of document.styleSheets) { try { walk(s.cssRules); } catch (e) { } }      // the fonts' file is on another site: not readable, nothing to change in it
  }
  function apply() {
    const [n, d] = want(), v = Math.round(n * 1000) / 1000;
    if (v === z && d === desk) return;
    z = v; desk = d;
    R.style.zoom = z === 1 ? '' : z; R.style.setProperty('--z', z); R.classList.toggle('deskphone', desk);
    rules();
  }
  apply(); addEventListener('resize', apply);
  document.addEventListener('DOMContentLoaded', rules);
  // Chrome and Firefox give the place of an element in px of the window, older Safari in px of the styles: measured, not guessed
  const k = () => { if (z === 1) return 1; const t = document.getElementById('app'), w = t && t.offsetWidth; return w && Math.abs(t.getBoundingClientRect().width / w - 1) > Math.abs(z - 1) / 2 ? z : 1; };
  const box = r => { const f = k(); return f === 1 ? r : { left: r.left / f, right: r.right / f, top: r.top / f, bottom: r.bottom / f, width: r.width / f, height: r.height / f }; };
  return {
    z: () => z, w: () => innerWidth / z, h: () => innerHeight / z, x: v => v / z, box, rect: e => box(e.getBoundingClientRect()),
    // like matchMedia, but still right when the phone is turned
    mq(q) {
      const now = () => matchMedia(scaled(q)).matches;
      return { get matches() { return now(); }, addEventListener(t, f) { let was = now(); addEventListener('resize', () => { const m = now(); if (m !== was) { was = m; f({ matches: m }); } }); } };
    }
  };
})();
