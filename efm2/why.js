/* EFM2 · the hint and the "Why?" of a question, asked by SAM on 25 Dec 2026.
   Hint: a button under the options, before the answer; it shows how to think, never the answer. Not in the exams (Evalbox style or free
   order, duels), which are like the real one.
   Why?: after the answer, a question SAM answers out loud (nothing to type). The model answer and the explanation stay hidden until
   "Show the answer" is pressed, then SAM compares. Only on the questions where there is a reason to give: the others keep their correction open.
   Data: data/why-<module>.js calls EFM2WHY.add({ question id: [hint, why question, why answer] }), the last two may be missing.
   It loads with the AI questions of the module (EXTRA in app.js). Written by build/why_build.py from build/why/<module>-<part>.txt.
   Used by app.js (qView) and weak.js. Keys: H the hint, W the answer of the why. */
window.EFM2WHY = (() => {
  const D = {}, KEY = 'efm2-why';
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const BULB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17.5h6M10 20.5h4M8.6 14.6A6 6 0 1 1 15.4 14.6c-.6.5-.9 1.1-.9 1.9h-5c0-.8-.3-1.4-.9-1.9z"/></svg>';
  const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.6"/></svg>';
  const add = o => Object.assign(D, o);
  const of = id => D[id] || [];
  // "say it out loud first": on for everyone, switched off in the Options of the questions, kept on this device
  const first = () => { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } };
  const setFirst = v => { try { v ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, '0'); } catch (e) { } };
  // the why of this question is asked and its answer is still hidden: the correction under it is hidden too
  const shut = (id, seen) => !!of(id)[1] && first() && !seen;
  const hint = (id, seen) => of(id)[0] ? `<div class="wy-h"><button class="wy-b" type="button" data-wyh aria-expanded="${!!seen}" aria-controls="wyh">${BULB}<span>Hint</span></button><p id="wyh" role="status"${seen ? '' : ' hidden'}>${esc(of(id)[0])}</p></div>` : '';
  const box = (id, seen) => { const w = of(id); if (!w[1]) return ''; const s = shut(id, seen);
    return `<section class="wy" aria-label="Why?"><p class="wy-q">${esc(w[1])}</p><div class="wy-s"${s ? '' : ' hidden'}><p>Say it out loud, then compare.</p><button class="wy-b" type="button" data-wyw>${EYE}<span>Show the answer</span></button></div><p class="wy-a" tabindex="-1"${s ? ' hidden' : ''}>${esc(w[2])}</p></section>`; };
  // on(kind): 'h' the hint was opened or closed (second argument), 'w' the answer was shown
  function bind(root, on) {
    const h = root.querySelector('[data-wyh]'), w = root.querySelector('[data-wyw]');
    if (h) h.onclick = () => { const p = root.querySelector('#wyh'), o = p.hidden; p.hidden = !o; h.setAttribute('aria-expanded', String(o)); on('h', o); if (o) { const nv = document.querySelector('.evnav'), d = p.getBoundingClientRect().bottom + 21 - (nv ? nv.getBoundingClientRect().top : innerHeight); if (d > 0) scrollBy({ top: d, behavior: 'smooth' }); } };
    if (w) w.onclick = () => { const b = w.closest('.wy'), a = b.querySelector('.wy-a'); b.querySelector('.wy-s').hidden = true; a.hidden = false; root.querySelectorAll('[data-wyc]').forEach(x => x.hidden = false); on('w', true); a.focus({ preventScroll: true }); };
  }
  function key(root, k) { const b = root && root.querySelector(k === 'h' ? '[data-wyh]' : k === 'w' ? '[data-wyw]' : '#none'); if (!b || !b.offsetParent) return false; b.click(); return true; }
  return { add, of, first, setFirst, shut, hint, box, bind, key };
})();
