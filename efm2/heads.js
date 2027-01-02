/* EFM2 · the title of each page with its photo (SAM, 2 Jan 2027: "give each page a title with a preview photo").
   The pages keep drawing their own header; dress() puts the photo in it and names the browser tab. Photos: img/heads/, made by
   build/heads/make.py, all printed in the same blue. A new page needs nothing: without a line in TOOL it takes the photo of its module.
   paint() (SAM, 2 Jan 2027: "keep the interface, add pictures, contrast, gradients") puts a picture behind the cards, from the address each one
   opens: modules, parts, tools, chapters (img/ch/, made by build/heads/chapters.py). It only gives the card the class "pho" and the variable
   --pic; the look is in v8.css. A card without a picture keeps its plain look. A new chapter: a line in chapters.py, and its key in CH. */
window.EFM2HEADS = (() => {
  let X = null;
  const HAVE = 'anat3 neuro ent mx vf fa phy2 mus ren bio neu sem1 res car end dig bioc hist his art signs mock weak photos mix duel guide radar eve fav cards cal tools traps videos'.split(' ');
  // the photo of a tool that is not about one module
  const TOOL = { s3: 'guide', final: 'guide', mt: 'guide', dates: 'cal', quick: 'phy2', pass: 'mus', lab: 'hist', patient: 'sem1', sheet: 'bioc', need: 'car', stats: 'mus', online: 'his', people: 'his', reports: 'his' };
  const HEADS = '.phead, .plate, .shead, .rad-h';
  // the chapters that have their own picture
  const CH = new Set(Object.entries({
    'anat3-ent': 'E1 E2 E3 E4 E5 E6 E7 E8',
    'anat3-mx': 'F1 F2a F2b F3a F3b F4 F5a F5b O1 O2 O3 O4 O5 O6',
    'anat3-neuro': 'N1 N10a N10b N11 N12 N2a N2b N2c N3 N4 N5 N6 N7 N9',
    'bioc-bc': 'C1 C10 C11 C12 C13 C14 C2 C3 C4 C5a C5b C6 C7 C8 C9',
    'hist-art': 'A0 A1 A2 A3 A4',
    'hist-his': 'H0 H1 H2 H3 H4 H5 H6 H7',
    'phy2-bio': 'B1 B2a B2b B3 B4 B5a B5b',
    'phy2-mus': 'M1 M2 M3 M4 M5 M6 M7',
    'phy2-neu': 'N1a N1b N2a N2b N3a N3b N4 N5 N6 N7 N8 N9',
    'phy2-ren': 'R1 R2 R3 R4a R4b R5a R5b R6 RX',
    'sem1-car': 'C1 C2 C3 C4 C5 C6',
    'sem1-dig': 'G1 G10 G11 G2 G3 G4 G5 G6a G6b G7 G8 G9',
    'sem1-end': 'E1a E1b E2 E3 E4a E4b E5 E6a E6b E7',
    'sem1-res': 'R1a R1b R2a R2b R3a R3b R3c',
    'vf-fa': 'FA1 FA2 FA3 FA4 FA5 FA6 FA7 FA8',
    'vf-vf': 'A1 A2 A3 A4 A5 A6 B1 B2 B3 B4 B5 B6 B7 B8 C1 C2 C3 C4 C5 C6 C7 C8 C9 E1 E2 E3 E4 F1 F2 F3 F4 F5 F6 G1 G2 G3 G4 G5 H1 H2 H3 H4 H5'
  }).flatMap(([p, l]) => l.split(' ').map(c => p + '-' + c)));
  // the address of a picture: the chapter, else its part, else its module
  const part = k => HAVE.includes(k) ? `img/heads/${k}.webp` : '';
  const chap = (mid, sid, c, big) => { const k = `${mid}-${sid}-${c}`, f = CH.has(k) ? k : CH.has(k + '1') ? k + '1' : CH.has(k + 'a') ? k + 'a' : ''; return f ? `img/ch/${f}${big ? '' : '.s'}.webp` : part(sid) || part(mid); };
  const path = a => (a && a.getAttribute('href') || '').replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  const tool = p => part(p[0]) || part(TOOL[p[0]]);
  // [what, its picture]
  const RULES = [
    ['.hm-path button', e => part(e.dataset.hm)],
    ['.hm-stage .st-l', e => part(path(e.querySelector('h2 a'))[1])],
    ['.mo-hc', () => part('mock')], ['.hm-next.cal-l', () => part('cal')], ['.wk-hm', () => part('weak')],
    ['.tl-row a, .tl-t', e => tool(path(e)), '.tl-m'],
    ['.pt-a', e => part(path(e)[2])],
    ['.mod, .mo-i a', e => part(path(e)[1]) || part(path(e.querySelector('a'))[1])],
    ['.chg [data-cho]', e => chap(...here(), e.dataset.cho)],
    ['.gd-m', e => part(path(e)[1]), '.gd-h'],
    ['.nd-t[role=table] tbody th', e => part(path(e.querySelector('a'))[1])],
    ['.fxset.next', () => part(path({ getAttribute: () => location.hash })[1])],
    ['.evx:not(.ev,.prep,.res) .evh', () => { const q = X.now && X.now(); return q ? chap(q.mod, q.sub, q.ch) : ''; }],
    ['.qf-i a, .cf-i a', e => { const [, m, x = ''] = path(e), i = x.indexOf('-'); return i > 0 ? chap(m, x.slice(0, i), x.slice(i + 1)) : ''; }, '.code'],
    ['.chbox .chs li', e => { const c = e.querySelector('.code'); return here()[1] ? chap(...here(), c ? c.textContent.trim() : '') : ''; }, '.code'],
    ['.sumlist a, .wk-l li, .wk-c li', e => { const p = path(e.matches('a') ? e : e.querySelector('a')); return p[3] === 'summary' && p[4] ? chap(p[1], p[2], p[4]) : ''; }, '.code']
  ];
  const here = () => { const p = path({ getAttribute: () => location.hash }); return [p[1], p[2]]; };
  function paint(app) {
    for (const [s, f, into] of RULES) for (const e of app.querySelectorAll(s)) {
      const t = into ? e.querySelector(into) : e; if (!t || t.classList.contains('pho')) continue;
      const u = f(e); if (!u) continue;
      t.classList.add('pho'); t.style.setProperty('--pic', `url("${u}")`);
    }
  }
  function photo() {
    const [a, b, c] = location.hash.replace(/^#\/?/, '').split('/'), ok = k => HAVE.includes(k) && k;
    if (!a || !HAVE.includes(a) && !TOOL[a] && a !== 'm') return ok(X.next()) || 'guide';
    if (a === 's3' || a === 'm') return ok(c) || ok(b) || TOOL.s3;
    if (a === 'final' || a === 'need') return ok(b) || TOOL[a];
    return ok(a) || TOOL[a];
  }
  // how far the title is from the edges of the screen: its photo runs to them, without a pixel too much
  function edges() {
    const h = document.querySelector('.bn'); if (!h) return;
    const b = h.getBoundingClientRect(), w = document.documentElement.clientWidth, l = Math.max(0, Math.round(b.left)) + 'px', r = Math.max(0, Math.floor(w - b.right)) + 'px';
    if (h.style.getPropertyValue('--el') !== l) h.style.setProperty('--el', l);
    if (h.style.getPropertyValue('--er') !== r) h.style.setProperty('--er', r);
  }
  function dress() {
    const app = document.getElementById('app'), h = app && app.querySelector(HEADS);
    if (h && !h.querySelector(':scope>.bn-i')) {
      h.classList.add('bn');
      const i = document.createElement('span'); i.className = 'bn-i'; i.setAttribute('aria-hidden', 'true');
      const p = path({ getAttribute: () => location.hash }), own = p[0] === 's3' && p[3] === 'summary' && p[4] && CH.has(`${p[1]}-${p[2]}-${p[4]}`);
      i.style.backgroundImage = `url("${own ? chap(p[1], p[2], p[4], true) : `img/heads/${photo()}.webp`}")`; h.prepend(i);
    }
    if (app) { paint(app); edges(); }
    const t = [...document.querySelectorAll('#crumbs>*:not(i)')].map(x => x.textContent.trim()).filter(x => x && x !== 'Semester 3' || x);
    document.title = (t.length ? t.slice(-2).reverse().join(', ') + ' | ' : '') + 'EFM2';
  }
  return {
    init(x) { X = x; new MutationObserver(dress).observe(document.getElementById('app'), { childList: true, subtree: true }); addEventListener('resize', edges); if (window.ResizeObserver) new ResizeObserver(edges).observe(document.getElementById('app')); },
    dress, photo
  };
})();
