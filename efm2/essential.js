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
  return { units, text, code, D };
})();
