/* EFM2 · the title of each page with its photo (SAM, 2 Jan 2027: "give each page a title with a preview photo").
   The pages keep drawing their own header; dress() puts the photo in it and names the browser tab. Photos: img/heads/, made by
   build/heads/make.py, all printed in the same blue. A new page needs nothing: without a line in TOOL it takes the photo of its module. */
window.EFM2HEADS = (() => {
  let X = null;
  const HAVE = 'anat3 neuro ent mx vf fa phy2 mus ren bio neu sem1 res car end dig bioc hist his art signs mock weak photos mix duel guide radar eve fav cards cal tools traps videos'.split(' ');
  // the photo of a tool that is not about one module
  const TOOL = { s3: 'guide', final: 'guide', mt: 'guide', dates: 'cal', quick: 'phy2', pass: 'mus', lab: 'hist', patient: 'sem1', sheet: 'bioc', mark: 'car', stats: 'mus', online: 'his', people: 'his', reports: 'his' };
  const HEADS = '.phead, .plate, .shead, .rad-h';
  function photo() {
    const [a, b, c] = location.hash.replace(/^#\/?/, '').split('/'), ok = k => HAVE.includes(k) && k;
    if (!a || !HAVE.includes(a) && !TOOL[a] && a !== 'm') return ok(X.next()) || 'guide';
    if (a === 's3' || a === 'm') return ok(c) || ok(b) || TOOL.s3;
    if (a === 'final') return ok(b) || TOOL.final;
    return ok(a) || TOOL[a];
  }
  function dress() {
    const app = document.getElementById('app'), h = app && app.querySelector(HEADS);
    if (h && !h.querySelector(':scope>.bn-i')) {
      h.classList.add('bn');
      const i = document.createElement('span'); i.className = 'bn-i'; i.setAttribute('aria-hidden', 'true');
      i.style.backgroundImage = `url("img/heads/${photo()}.webp")`; h.prepend(i);
    }
    const t = [...document.querySelectorAll('#crumbs>*:not(i)')].map(x => x.textContent.trim()).filter(x => x && x !== 'Semester 3' || x);
    document.title = (t.length ? t.slice(-2).reverse().join(', ') + ' | ' : '') + 'EFM2';
  }
  return {
    init(x) { X = x; new MutationObserver(dress).observe(document.getElementById('app'), { childList: true }); },
    dress, photo
  };
})();
