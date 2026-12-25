/* Essentials: a chapter summary with only the lines that come up in the exam (SAM, 25 Dec 2026).
   essential/<module>.js (written by build/essential/build.js) = EFM2_ESS_D['<module>-<part>-<chapter>'] = 'a:code code l:code':
   a = asked in a real paper of the prof, l = likely (the exam radar and what the prof stressed on the slides).
   A code is a hash of the words of the line: when a summary is rewritten, a line that changed leaves the essentials
   until build.js is run again (it says which ones), and it can never point to another line by mistake. */
window.EFM2ESS = (() => {
  const D = window.EFM2_ESS_D = window.EFM2_ESS_D || {};
  const NEST = 'ul,ol,table,.flow,.xb,.cards,.fig';
  // the words of a line, without the lists it contains
  function text(el) { let t = ''; const w = n => { for (const c of n.childNodes) { if (c.nodeType === 3) t += c.nodeValue; else if (c.nodeType === 1 && !(n === el && el.tagName === 'LI' && c.matches(NEST))) { t += /^(TD|DIV|P|BR|LI)$/.test(c.tagName) ? ' ' : ''; w(c); t += /^(TD|DIV|P|LI)$/.test(c.tagName) ? ' ' : ''; } } }; w(el); return t.replace(/\s+/g, ' ').trim(); }
  function code(t) { let h = 2166136261; t = t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''); for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  // the lines of a summary, in reading order: the key idea of a section, points of a list, rows of a table, boxes, chains
  function units(art) {
    const out = [], walk = (el, sec) => { for (const c of el.children) {
      if (c.matches('.fig,.aside')) continue;
      if (c.matches('li')) { out.push({ el: c, sec }); [...c.children].filter(x => x.matches(NEST)).forEach(x => walkOne(x, sec)); }
      else walkOne(c, sec);
    } }, walkOne = (c, sec) => {
      if (c.matches('.fig,.aside')) return;
      if (c.matches('tr')) { if (c.querySelector('td')) out.push({ el: c, sec }); }
      else if (c.matches('.xb')) { if (c.querySelector(NEST)) walk(c, sec); else out.push({ el: c, sec }); }
      else if (c.matches('p,.flow,.cards')) out.push({ el: c, sec });
      else if (c.matches('ul,ol,table,tbody,div,li')) walk(c, sec);
    };
    art.querySelectorAll('.secs .sec').forEach((s, i) => { const k = s.querySelector('.bd>.key'); if (k) out.push({ el: k, sec: i }); walk(s.querySelector('.body'), i); });
    ['memo', 'trap'].forEach(b => { const x = art.querySelector('.boxes>.' + b); if (x) x.querySelectorAll(':scope>p').forEach(p => out.push({ el: p, sec: b })); });
    return out;
  }
  // what is on the page only to hold a kept line: a heading or a label just before it
  const LEAD = 'h3,h4,h5,.lbl';
  // mark the lines once; the class .es of the article shows or hides, .es-mix draws the red bars (essential.css)
  function mark(art, set) {
    const all = units(art), kept = new Map(), n = { all: all.length, a: 0, l: 0 };
    all.forEach(u => { const k = set[code(text(u.el))]; if (k) { kept.set(u.el, k); n[k]++; u.el.classList.add(k === 'a' ? 'es-a' : 'es-l'); } });
    const holds = el => kept.has(el) || [...kept.keys()].some(x => el.contains(x));
    const hide = el => el.classList.add('es-x');
    const prune = el => {
      const kids = [...el.children];
      kids.forEach((c, i) => {
        if (/^(B|SPAN|I|EM|STRONG|A|SUP|SUB|R|G|Y|U|BR|SMALL|ABBR|BUTTON|COLGROUP|CAPTION)$/.test(c.tagName)) return;
        if (c.matches('.fig,.aside')) return hide(c);
        if (kept.has(c)) { if (c.tagName === 'LI') [...c.children].filter(x => x.matches(NEST)).forEach(x => holds(x) ? prune(x) : hide(x)); return; }
        if (c.matches('tr') && !c.querySelector('td')) return;                       // the head of a table
        if (c.matches('thead')) return;
        if (c.matches(LEAD) && kids[i + 1] && holds(kids[i + 1])) return;
        if (!holds(c)) return hide(c);
        if (c.tagName === 'LI') c.classList.add('es-c');                               // stays for the kept point under it
        prune(c);
      });
    };
    // a numbered step keeps its number when a step before it is hidden
    art.querySelectorAll('.secs ol').forEach(ol => { let v = ol.start; [...ol.children].forEach(li => { if (li.tagName === 'LI') li.value = v++; }); });
    art.querySelectorAll('.secs .sec').forEach(s => { if (holds(s)) { const k = s.querySelector('.bd>.key'); if (k && !kept.has(k)) hide(k); prune(s.querySelector('.body')); } else hide(s); });
    const boxes = art.querySelector('.boxes');
    if (boxes) { [...boxes.children].forEach(b => { if (!holds(b)) hide(b); else b.querySelectorAll(':scope>p').forEach(p => { if (!kept.has(p)) hide(p); }); }); if (!holds(boxes)) hide(boxes); }
    return n;
  }
  // the lines of a chapter: {code: 'a' or 'l'}, or null
  function setOf(key) {
    const x = D[key]; if (!x) return null;
    const o = {}, m = /^a:(.*) l:(.*)$/.exec(x);
    m[2].split(' ').forEach(c => { if (c) o[c] = 'l'; }); m[1].split(' ').forEach(c => { if (c) o[c] = 'a'; });
    return o;
  }
  // the choice stays on this device, for every chapter
  const KEY = 'efm2-ess';
  const isOn = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
  const keep = v => { try { if (v) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch (e) { } };
  // art = the summary on the page. No switch on a chapter without a choice of lines (the ones that are not on the final)
  function mount(art, key) {
    const set = setOf(key), head = art && art.querySelector('.shead'); if (!set || !head) return;
    let n = null;
    const bar = document.createElement('div'), note = document.createElement('p');
    bar.className = 'es-bar';
    bar.innerHTML = '<div class="seg" role="group" aria-label="How much of the chapter to show"><button type="button" data-es="0">Full chapter</button><button type="button" data-es="1">Essentials</button></div>';
    note.className = 'es-n'; note.setAttribute('role', 'status'); bar.appendChild(note); head.after(bar);
    // the red bars stand in one column at the left edge of the card, also for a point inside a list
    const align = () => art.querySelectorAll('li.es-a').forEach(li => {
      let top = li.parentElement; while (top.parentElement.closest('.body ul,.body ol')) top = top.parentElement.closest('.body ul,.body ol');
      const x = Math.round(li.getBoundingClientRect().left - top.getBoundingClientRect().left); if (x > 0) li.style.setProperty('--esx', -x + 'px');
      if ([...li.children].some(c => c.matches(NEST) && !c.classList.contains('es-x'))) li.classList.add('es-1');   // the bar of its first line only: the points under it have their own
    });
    const show = on => {
      const first = on && !n;
      if (on && !n) n = mark(art, set);
      if (on) { const r = art.querySelector('#recall'); if (r && r.checked) { r.checked = false; r.onchange(); } }
      art.classList.toggle('es', on);
      if (first && n.a && n.l) { art.classList.add('es-mix'); align(); }
      bar.querySelectorAll('button').forEach(b => { const x = (b.dataset.es === '1') === on; b.classList.toggle('on', x); b.setAttribute('aria-pressed', x); });
      note.innerHTML = !on ? 'Essentials keeps only the lines that come up in the exam.'
        : `<b>${n.a + n.l} lines out of ${n.all}.</b> ` + (!n.a ? 'No past paper on this chapter yet: these are the lines most likely to be asked.'
          : n.l ? '<span class="es-k">Red bar:</span> asked in a past paper. The others are likely.' : 'All of them were asked in past papers.');
    };
    bar.querySelectorAll('button').forEach(b => b.onclick = () => { const on = b.dataset.es === '1'; keep(on); show(on); });
    show(isOn());
  }
  return { units, text, code, D, mount };
})();
