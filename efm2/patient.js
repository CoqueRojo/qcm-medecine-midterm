/* EFM2 · "Virtual patient" (#/patient), asked by SAM on 22 Dec 2026.
   A patient comes in with one sentence. The student has 20 minutes: a question or a gesture costs 1, a test 2. Then the diagnosis,
   and the case read again: which clues were found, what each one means, on which slide.
   Every patient gets the SAME list of questions, gestures and tests, so the list never helps to guess.
   Data: patients/index.js (how many, loaded with the site) and patients/sem1.js (the bank and the cases, loaded with the first page
   that needs them), both written by build/patients/build.py.
   Progress: S.vp[case] = { t, p: best mark /10, l: last mark, c: times }. The visit in progress stays in sessionStorage (efm2-vp). */
window.EFM2VP = (() => {
  const IX = window.EFM2_VP || {}, MOD = 'sem1', MAX = 20, COST = { ask: 1, exam: 1, test: 2 };
  const KIND = { ask: 'Ask', exam: 'Examine', test: 'Tests' };
  let X = null, BANK = null, CASES = null, Q = null, R = null;   // Q: id → [text, default, kind, group] ; R: the visit in progress
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const V = () => encodeURIComponent(window.EFM2_V || '');
  const many = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
  const total = s => Object.entries(IX).reduce((t, [k, n]) => t + (!s || s === k ? n : 0), 0);
  const has = (mid, s) => mid === MOD && total(s) > 0;
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const st = id => (X.S().vp || {})[id] || null;
  const C = id => CASES.find(c => c.id === id);
  const said = (c, k) => c.f[k] || Q[k][1];                       // what the patient answers, or what is found
  const ask = (c, k) => { const m = /^F: (.*?) M: (.*)$/.exec(Q[k][0]); return m ? m[c.x === 'F' ? 1 : 2] : Q[k][0]; };   // the question, for a woman or a man
  const min = r => r.d.reduce((t, k) => t + COST[Q[k][2]], 0);    // minutes used
  const found = (c, r) => c.k.map(k => k[0].some(x => r.d.includes(x)));
  const mark = n => (Math.round(n * 2) / 2).toString();

  /* ---------- the data, loaded once ---------- */
  let _p = null;
  function data(d) {
    BANK = d.bank; CASES = d.cases; Q = {};
    BANK.forEach(([k, g, l]) => l.forEach(([id, t, a]) => { Q[id] = [t, a, k, g]; }));
  }
  const load = src => new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = `${src}?v=${V()}`;
    s.onload = ok; s.onerror = () => { s.remove(); no(new Error(src)); }; document.head.appendChild(s);
  });
  // the pictures of the patients are the ones of "Describe the picture" (pics/pics.js)
  const need = () => _p = _p || Promise.all([CASES || load(`patients/${MOD}.js`), window.EFM2_PICS || load('pics/pics.js')]).catch(e => { _p = null; throw e; });
  const keep = () => { try { sessionStorage.setItem('efm2-vp', JSON.stringify(R)); } catch (e) { } };
  function resume(id) {
    if (R && R.id === id) return R;
    try { const r = JSON.parse(sessionStorage.getItem('efm2-vp')); if (r && r.id === id && Array.isArray(r.d) && r.d.every(k => Q[k]) && Array.isArray(r.o)) return r; } catch (e) { }
    return null;
  }
  // d: what was done, in order ; o: the 5 diagnoses in the order shown (0 = the right one) ; w: wrong picks ; e: 0 in progress, 1 found, 2 not found, 3 seen another day (the case is read again, without a new mark)
  const fresh = id => ({ id, d: [], o: mix([0, 1, 2, 3, 4]), w: [], e: 0, k: 'ask', g: {} });

  /* ---------- links from the other pages ---------- */
  function link(mid, s) {
    if (!has(mid, s)) return '';
    return `<a class="shlk vp-lk" href="#/patient${s ? '/' + s : ''}"><b>Virtual patient</b><span>${total(s)} patients to question and examine. You choose, then you find the diagnosis</span></a>`;
  }

  /* ---------- the drawn patient ---------- */
  const SKIN = [['#e9bd98', '#cf9a72'], ['#d9a67c', '#b98256'], ['#c48d63', '#9f6b43']];
  const look = c => {
    const h = [...c.id].reduce((t, x) => t * 31 + x.charCodeAt(0) >>> 0, 7), b = +((c.f.bmi || '').match(/BMI (\d+)/) || [0, 24])[1];
    return { s: SKIN[h % 3], h: c.a >= 62 ? '#b4bac2' : ['#2b211d', '#3b2a22', '#1f1c20'][h % 3], w: Math.max(-7, Math.min(15, (b - 24) * 1.5)), old: c.a >= 58, f: c.x === 'F', v: h % 2 };
  };
  function head(L) {
    const [s, d] = L.s;
    return `${L.f ? `<path fill="${L.h}" d="M120 17c-30 0-43 21-42 48 1 24-6 40-9 52 14 8 28 9 34 5h34c6 4 20 3 34-5-3-12-10-28-9-52 1-27-12-48-42-48z"/>` : ''}
      <path fill="${d}" d="M106 88h28v32c0 8-28 8-28 0z"/>
      <ellipse cx="90.500" cy="65" rx="5" ry="8" fill="${d}"/><ellipse cx="149.500" cy="65" rx="5" ry="8" fill="${d}"/>
      <path fill="${s}" d="M91 56c0-22 12-33 29-33s29 11 29 33c0 25-12 43-29 43S91 81 91 56z"/>
      ${L.f ? `<path fill="${L.h}" d="M89 62c0-27 11-41 31-41s31 14 31 41c-5-6-8-13-9-20-8 5-26 6-38 1-3 8-8 14-15 19z"/>` : L.v
        ? `<path fill="${L.h}" d="M88 60c-3-28 10-43 33-43 22 0 34 15 31 43l-5-1c0-10-2-17-6-22-12 4-29 4-41 0-4 5-7 12-7 22z"/>`
        : `<path fill="${L.h}" d="M88 60c-4-26 8-42 30-43 24-1 37 14 34 43l-5-1c0-8-1-14-4-19-13-1-27-4-37-10-7 6-12 15-13 29z"/>`}
      <g fill="none" stroke="${L.h}" stroke-width="2.600" stroke-linecap="round"><path d="M101 55q6-4 12 0M127 55q6-4 12 0"/></g>
      <circle cx="107" cy="63" r="2.700" fill="#241c1a"/><circle cx="133" cy="63" r="2.700" fill="#241c1a"/>
      <g fill="none" stroke="${d}" stroke-width="2.200" stroke-linecap="round"><path d="M120 64l-3 11h5"/>${L.old ? '<path d="M99 70q4 3 9 2M141 70q-4 3-9 2M106 44q14-4 28 0" stroke-width="1.500"/>' : ''}</g>
      <path fill="none" stroke="#9c4a41" stroke-width="2.600" stroke-linecap="round" d="M112 85q8 3 16 0"/>`;
  }
  const face = c => `<svg class="vp-f" viewBox="66 8 108 108" aria-hidden="true">${head(look(c))}</svg>`;
  const ZONES = { 'Whole body': '', 'Head and neck': '<ellipse cx="120" cy="66" rx="45" ry="54"/>', 'Hands': '<ellipse cx="44" cy="290" rx="21" ry="26"/><ellipse cx="196" cy="290" rx="21" ry="26"/>',
    'Chest': '<rect x="79" y="124" width="82" height="70" rx="24"/>', 'Belly': '<rect x="76" y="198" width="88" height="80" rx="26"/>', 'Legs and nerves': '<rect x="70" y="300" width="100" height="164" rx="30"/>' };
  function body(c) {
    const L = look(c), [s, d] = L.s, w = L.w;
    return `<svg class="vp-body" viewBox="10 6 220 470" aria-hidden="true">
      <path fill="${s}" d="M94 300h24l-1 70c0 30-3 52-4 72H96c-2-24-6-46-6-74z"/><path fill="${s}" d="M146 300h-24l1 70c0 30 3 52 4 72h17c2-24 6-46 6-74z"/>
      <path fill="${s}" d="M96 440h18c2 9 1 17-1 22-8 4-25 4-31 1 0-8 9-13 14-23zM144 440h-18c-2 9-1 17 1 22 8 4 25 4 31 1 0-8-9-13-14-23z"/>
      <path fill="${s}" d="M${66 - w * .4} 176c-8 30-14 62-20 96l14 4c10-32 18-62 24-92zM${174 + w * .4} 176c8 30 14 62 20 96l-14 4c-10-32-18-62-24-92z"/>
      <path fill="${s}" d="M46 268c-7 7-12 16-12 26 0 3 4 3 5 0l3-7c-1 8-1 15 1 21 1 4 4 4 5 0 1 4 5 4 6 0 1 3 5 2 5-2l2-12c3 2 6 0 5-4-2-8-4-13-6-19zM194 268c7 7 12 16 12 26 0 3-4 3-5 0l-3-7c1 8 1 15-1 21-1 4-4 4-5 0-1 4-5 4-6 0-1 3-5 2-5-2l-2-12c-3 2-6 0-5-4 2-8 4-13 6-19z"/>
      <path class="g1" d="M101 112c-20 4-33 9-38 21-6 14-9 32-11 52l28 7 3-14c0 14-1 24-3 36C${77 - w} 236 ${76 - w} 262 79 324c26 8 56 8 82 0C${164 + w} 262 ${163 + w} 236 160 214c-2-12-3-22-3-36l3 14 28-7c-2-20-5-38-11-52-5-12-18-17-38-21-6 12-32 12-38 0z"/>
      <path class="g2" d="M101 112c6 12 32 12 38 0l5 2c-7 17-41 17-48 0z"/><path class="g3" d="M83 178l-1 14M157 178l1 14M120 128v190"/>
      ${head(L)}
      <g class="vp-z">${Object.entries(ZONES).map(([g, z]) => z ? `<g data-z="${g}"><title>${g}</title>${z}</g>` : '').join('')}</g></svg>`;
  }

  /* ---------- pictures and slides ---------- */
  const pic = id => (window.EFM2_PICS || []).find(p => p.id === id);
  // the name of the sign is never written: it is for the student to read the picture
  const shot = id => { const p = pic(id); return p ? `<figure class="vp-pic${p.w > p.h * 1.7 ? ' wide' : ''}"><img src="${p.i}" width="${p.w}" height="${p.h}" loading="lazy" alt="${X.esc(p.k)}. Describe what you see."><figcaption>${p.s ? `Real picture of the same sign, in another person: <a href="${X.esc(p.s.u)}" target="_blank" rel="noopener">${X.esc(p.s.by)}</a>, ${X.esc(p.s.lic)}${p.s.c ? ', cropped' : ''}` : 'Real picture of the same sign, from the course'}</figcaption></figure>` : ''; };
  const shots = l => !l ? '' : l.length > 1 ? `<div class="vp-ps">${l.map(shot).join('')}</div>` : shot(l[0]);
  const deckOf = (s, ch) => Object.values(window.EFM2_DECKS || {}).find(d => d.c.includes(`${MOD}-${s}-${ch}`));
  const PART = { C: 'car', R: 'res', G: 'dig', E: 'end' };
  function slides(ref) {
    const m = /^(\w+)(?: (\d+)(?:-(\d+))?)?$/.exec(ref), s = PART[m[1][0]], d = deckOf(s, m[1]); if (!d) return;
    let i = +m[2] || 1;
    const w = document.createElement('dialog'); w.className = 'vp-dl'; w.setAttribute('aria-label', 'Slides of the course');
    w.innerHTML = `<div class="vp-dh"><b>${X.esc(m[1])} ${X.esc(X.sumTitle(MOD, s, m[1]))}</b><button class="btn" type="button" data-x>Close</button></div><img alt=""><div class="vp-df"><button class="btn" type="button" data-p>Previous</button><span role="status"></span><button class="btn" type="button" data-n>Next</button></div>`;
    const go = n => { i = Math.max(1, Math.min(d.n, n)); const g = $('img', w); g.src = `slides/${d.d}/${i}.webp`; g.alt = `Slide ${i}`; $('span', w).textContent = `Slide ${i} / ${d.n}`; $('[data-p]', w).disabled = i === 1; $('[data-n]', w).disabled = i === d.n; };
    $('[data-p]', w).onclick = () => go(i - 1); $('[data-n]', w).onclick = () => go(i + 1); $('[data-x]', w).onclick = () => w.close();
    w.onclick = e => { if (e.target === w) w.close(); };
    w.onkeydown = e => { if (e.key === 'ArrowLeft') go(i - 1); if (e.key === 'ArrowRight') go(i + 1); };
    w.onclose = () => w.remove(); addEventListener('hashchange', () => w.remove(), { once: true });
    document.body.appendChild(w); go(i); w.showModal();
  }
  const refBtn = r => r ? `<button class="vp-ref" type="button" data-ref="${r}">${r.replace(/^(\w+) (\d+(?:-\d+)?)$/, (_, c, n) => `${c}, slide${n.includes('-') ? 's' : ''} ${n.replace('-', '–')}`)}</button>` : '<span class="vp-bs">Beyond the slides</span>';

  /* ---------- the waiting room ---------- */
  const subs = () => X.DATA[MOD].subs.filter(s => IX[s.id]);
  function next(s, not) {
    const l = CASES.filter(c => (!s || c.s === s) && c.id !== not), n = l.filter(c => !st(c.id));
    return mix(n.length ? n : l.filter(c => st(c.id).p < 8).length ? l.filter(c => st(c.id).p < 8) : l)[0];
  }
  function room(s) {
    const esc = X.esc, mm = X.modMeta(MOD), sb = subs().find(x => x.id === s);
    X.setNav('home'); X.crumbs([X.C_S3, [mm.title, '#/s3/' + MOD], ['Virtual patient', '#/patient']]);
    const L = CASES.filter(c => !s || c.s === s), n = L.filter(c => st(c.id)).length, run = CASES.find(c => { const r = resume(c.id); return r && r.d.length && !r.e; });
    $('#app').innerHTML = `<div class="vp" style="--mc:${X.tc(mm.color)}"><header class="phead"><p class="when">${esc(mm.title)}</p><h1>Virtual patient</h1>
        <p>A patient comes in with one sentence. You have ${MAX} minutes: choose your questions, what you examine and which tests you order. Then give the diagnosis.</p></header>
      <div class="vp-bar">${run ? `<a class="btn go" href="#/patient/${run.id}">Go back to ${esc(run.n)}</a>` : ''}<button class="btn${run ? '' : ' go'}" type="button" data-next>Send me a patient${sb ? ' in ' + esc(sb.title) : ''}</button><span class="vp-s">${n} of ${L.length} seen</span></div>
      <nav class="vp-subs" aria-label="Parts">${[['', 'All']].concat(subs().map(x => [x.id, x.title, x.color])).map(([k, t, c]) => `<a href="#/patient${k ? '/' + k : ''}"${k === (s || '') ? ' class="on" aria-current="true"' : ''} style="--cc:${X.tc(c || mm.color)}">${esc(t)}</a>`).join('')}</nav>
      ${subs().filter(x => !s || x.id === s).map(x => `<section style="--cc:${X.tc(x.color || mm.color)}">${s ? '' : `<h2 class="sec">${esc(x.title)}</h2>`}<ul class="vp-l">${CASES.filter(c => c.s === x.id).map(c => { const r = st(c.id);
        return `<li><a href="#/patient/${c.id}">${face(c)}<span class="t"><b>${esc(c.n)}, ${c.a}</b><span>“${esc(c.open.replace(/^\(.*?\) /, ''))}”</span>${r ? `<em>${esc(c.d)}</em>` : ''}</span>${r ? `<span class="n ${r.p >= 8 ? 'ok' : ''}">${mark(r.p)}<small>/10</small></span>` : ''}</a></li>`; }).join('')}</ul></section>`).join('')}
      <p class="vp-foot">These patients are invented, written by AI from the slides of the course. In the report, a clue with a slide number is on the slides. The answers of the patients and the reasons against the other diagnoses can go beyond the slides.</p></div>`;
    $('[data-next]').onclick = () => { R = fresh(next(s).id); keep(); location.hash = '#/patient/' + R.id; };
  }

  /* ---------- the visit ---------- */
  function visit(c, o) {
    const esc = X.esc, mm = X.modMeta(MOD);
    if (o) { R = o; } else { R = resume(c.id) || (st(c.id) ? { ...fresh(c.id), e: 3, p: st(c.id).l } : fresh(c.id)); keep(); }
    X.setNav('home'); X.crumbs([X.C_S3, [mm.title, '#/s3/' + MOD], ['Virtual patient', '#/patient'], [c.n, '#/patient/' + c.id]]);
    if (R.e) return report(c);
    const groups = k => BANK.filter(b => b[0] === k), he = c.x === 'F' ? 'She' : 'He';
    $('#app').innerHTML = `<div class="vp vp-v" style="--mc:${X.tc(mm.color)}">
      <aside class="vp-side"><div class="vp-card">${body(c)}<div class="vp-id">${face(c)}<div><h1>${esc(c.n)}, ${c.a}</h1><p>${esc(c.j[0].toUpperCase() + c.j.slice(1))}</p></div></div>
        <div class="vp-t"><p><b data-left></b> <span data-lt></span></p><div class="vp-tk" aria-hidden="true">${'<i></i>'.repeat(MAX)}</div></div>
        <button class="btn go" type="button" data-dx>Give the diagnosis</button></div></aside>
      <div class="vp-main"><blockquote class="vp-open"><p>${esc(c.open.replace(/^\(.*?\) /, ''))}</p>${/^\(His daughter/.test(c.open) ? '<footer>His daughter speaks for him.</footer>' : ''}</blockquote><p class="vp-job">${esc(c.n)}, ${c.a}, ${esc(c.j)}</p>
        <div class="vp-tabs" role="tablist" aria-label="What do you do?">${['ask', 'exam', 'test', 'note'].map(k => `<button type="button" role="tab" id="vpt-${k}" aria-controls="vpp" data-k="${k}">${KIND[k] || 'My notes'}${k === 'note' ? ' <span data-nn></span>' : `<small>${COST[k]} min each</small>`}</button>`).join('')}</div>
        <div id="vpp" role="tabpanel" tabindex="-1"></div></div>
      <p class="vh" role="status" data-say></p></div>`;
    const root = $('.vp-v'), P = $('#vpp'), say = t => { $('[data-say]', root).textContent = t; };
    const left = () => MAX - min(R);
    const row = (id, isNew) => R.d.includes(id)
      ? `<li class="done${isNew ? ' new' : ''}" data-r="${id}"><p class="q">${esc(ask(c, id))}</p><div class="a"><p>${esc(said(c, id)) || '…'}</p>${shots(c.p[id])}</div></li>`
      : `<li data-r="${id}"><button type="button" data-do="${id}"${COST[Q[id][2]] > left() ? ' disabled' : ''}><span>${esc(ask(c, id))}</span></button></li>`;
    function clock() {
      const l = left(), u = min(R);
      $('[data-left]', root).textContent = l ? `${l} min` : 'Time is up.'; $('[data-lt]', root).textContent = l ? 'left' : `What does ${he.toLowerCase()} have?`;
      $$('.vp-tk i', root).forEach((x, i) => x.className = i < u ? 'u' : ''); $('.vp-t', root).classList.toggle('low', l <= 4);
      $('[data-nn]', root).textContent = R.d.length ? `(${R.d.length})` : '';
      $$('.vp-z [data-z]', root).forEach(z => { z.classList.toggle('on', R.k === 'exam' && R.g.exam === z.dataset.z); z.classList.toggle('did', R.d.some(k => Q[k][2] === 'exam' && Q[k][3] === z.dataset.z)); });
    }
    function draw() {
      $$('[role=tab]', root).forEach(b => { const on = b.dataset.k === R.k; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
      P.setAttribute('aria-labelledby', 'vpt-' + R.k);
      if (R.k === 'dx') return dx();
      if (R.k === 'note') {
        P.innerHTML = R.d.length ? ['ask', 'exam', 'test'].map(k => { const l = R.d.filter(x => Q[x][2] === k); return l.length ? `<h2 class="vp-h">${{ ask: 'What you asked', exam: 'What you examined', test: 'What you ordered' }[k]}</h2><ul class="vp-q">${l.map(x => row(x)).join('')}</ul>` : ''; }).join('')
          : `<p class="vp-none">Nothing yet. What you ask, examine and order is written here.</p>`;
        return clock();
      }
      const G = groups(R.k); if (!G.some(g => g[1] === R.g[R.k])) R.g[R.k] = G[0][1];
      const g = G.find(x => x[1] === R.g[R.k]);
      P.innerHTML = `<div class="vp-g" role="group" aria-label="${KIND[R.k]}">${G.map(x => { const n = x[2].filter(q => R.d.includes(q[0])).length; return `<button type="button" data-g="${esc(x[1])}" aria-pressed="${x === g}">${esc(x[1])}${n ? `<i>${n}</i>` : ''}</button>`; }).join('')}</div>
        <ul class="vp-q">${g[2].map(q => row(q[0])).join('')}</ul>`;
      clock();
    }
    function act(id) {
      if (R.d.includes(id) || COST[Q[id][2]] > left() || R.e) return;
      R.d.push(id); keep();
      const li = $(`[data-r="${id}"]`, P), a = document.createElement('ul'); a.innerHTML = row(id, true); const n = a.firstElementChild; li.replaceWith(n);
      n.tabIndex = -1; n.focus({ preventScroll: true });
      say(`${said(c, id)} ${left() ? left() + ' minutes left.' : 'Time is up. Give the diagnosis.'}`);
      const b = $(`[data-g][aria-pressed=true]`, P); if (b) { let i = $('i', b); if (!i) { i = document.createElement('i'); b.append(i); } i.textContent = (+i.textContent || 0) + 1; }
      $$('[data-do]', P).forEach(x => { x.disabled = COST[Q[x.dataset.do][2]] > left(); });
      clock();
      const over = n.getBoundingClientRect().bottom - innerHeight + 90; if (over > 0) scrollBy({ top: over, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    /* the diagnosis: two tries. The first wrong pick says why not, and the visit can go on */
    function dx() {
      const name = i => i ? c.w[i - 1][0] : c.d, l = left();
      P.innerHTML = `<div class="vp-dx"><h2>What does ${esc(c.n)} have?</h2><p>${R.w.length ? 'One more try, for 2 points instead of 5.' : 'Two tries: 5 points for the first one, 2 for the second.'}</p>
        <ul>${R.o.map(i => R.w.includes(i) ? `<li class="ko"><b>${esc(name(i))}</b><span>No. ${esc(c.w[i - 1][1])}</span></li>` : `<li><button type="button" data-p="${i}">${esc(name(i))}</button></li>`).join('')}</ul>
        ${l ? `<button class="btn" type="button" data-back>Back to ${esc(c.n)}, ${l} min left</button>` : ''}</div>`;
      clock();
    }
    function pick(i) {
      if (i) { R.w.push(i); if (R.w.length < 2) { keep(); dx(); say(`No. ${c.w[i - 1][1]}`); const k = $('.vp-dx .ko', P); k.tabIndex = -1; k.focus({ preventScroll: true }); return; } }
      R.e = i ? 2 : 1;
      const f = found(c, R), p = (R.e === 1 ? (R.w.length ? 2 : 5) : 0) + Math.round(10 * f.filter(Boolean).length / f.length) / 2;
      R.p = p; keep();
      const S = X.S(), o = st(c.id) || {}; (S.vp = S.vp || {})[c.id] = { t: Date.now(), p: Math.max(p, o.p || 0), l: p, c: (o.c || 0) + 1 }; X.save();
      report(c); scrollTo(0, 0); $('.vp-r h1').focus({ preventScroll: true });
    }
    const tab = k => { if (KIND[k] || k === 'note') R.b = k; R.k = k; keep(); draw(); };
    root.onclick = e => {
      const t = e.target.closest('[data-k],[data-g],[data-do],[data-z],[data-dx],[data-back],[data-p]'); if (!t || !root.contains(t)) return;
      const d = t.dataset;
      if (d.do) act(d.do);
      else if (d.k) tab(d.k);
      else if (d.g) { R.g[R.k] = d.g; keep(); draw(); const b = $(`[data-g="${d.g}"]`, P); b.focus({ preventScroll: true }); }
      else if (d.z) { R.g.exam = d.z; tab('exam'); }
      else if ('dx' in d) { tab('dx'); const y = P.getBoundingClientRect().top; if (y < 60 || y > innerHeight * .6) scrollBy({ top: y - 150 }); P.focus({ preventScroll: true }); }
      else if ('back' in d) { tab(R.b || 'ask'); P.focus({ preventScroll: true }); }
      else if (d.p) pick(+d.p);
    };
    $('.vp-tabs', root).onkeydown = e => {
      const i = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!i) return; e.preventDefault();
      const T = $$('[role=tab]', root), n = T[(T.indexOf(document.activeElement) + i + T.length) % T.length]; tab(n.dataset.k); n.focus();
    };
    draw();
  }

  /* ---------- the case read again ---------- */
  function report(c) {
    const esc = X.esc, mm = X.modMeta(MOD), old = R.e === 3, f = found(c, R), ok = f.filter(Boolean).length, dp = R.e === 1 ? (R.w.length ? 2 : 5) : 0, sm = `${X.subLink(MOD, c.s)}/summary/${encodeURIComponent(c.c)}`;
    const n = next(null, c.id), best = st(c.id);
    $('#app').innerHTML = `<div class="vp vp-r" style="--mc:${X.tc(mm.color)}">
      <header class="vp-top">${face(c)}<div><p class="when">${esc(c.n)}, ${c.a}. ${old ? 'You have seen this patient' : R.e === 1 ? (R.w.length ? 'You found it on the second try' : 'You found it') : 'You did not find it. It was'}</p><h1 tabindex="-1">${esc(c.d)}</h1></div>
        <p class="vp-m ${R.p >= 8 ? 'ok' : R.p < 5 ? 'ko' : ''}"><b>${mark(R.p)}</b><small> / 10</small><span>${old ? 'your last mark' : `Diagnosis ${dp}/5<br>Key clues ${mark(R.p - dp)}/5`}</span></p></header>
      <div class="vp-bar"><button class="btn go" type="button" data-next>Next patient</button><button class="btn" type="button" data-again>See ${esc(c.n)} again</button><a class="btn" href="${sm}">Summary of ${esc(c.c)}</a><a class="btn" href="#/patient">Waiting room</a>${best && best.c > 1 ? `<span class="vp-s">Best mark ${mark(best.p)}/10</span>` : ''}</div>
      <section class="vp-b"><h2>Say the case</h2><p class="vp-say">${esc(c.say)}</p><p class="vp-trap"><b>Trap.</b> ${esc(c.trap)}</p></section>
      <section class="vp-b"><h2>The key clues${old ? '' : `: you found ${ok} of ${c.k.length}`}</h2><ul class="vp-c">${c.k.map((k, i) => { const y = k[0].find(x => R.d.includes(x)) || k[0][0];
        return `<li class="${old ? 'old' : f[i] ? 'ok' : 'ko'}"><i aria-hidden="true"></i><div><p class="c"><b>${esc(k[1])}</b>${old ? '' : `<span class="vh">${f[i] ? 'Found' : 'Missed'}</span>`}</p><p>${esc(k[2])}</p>${f[i] ? '' : `<p class="how">You find it with: ${KIND[Q[y][2]].replace('Tests', 'Test').toLowerCase()}, “${esc(ask(c, y))}”</p>`}</div>${refBtn(k[3])}</li>`; }).join('')}</ul></section>
      <section class="vp-b"><h2>Why not something else?</h2><dl class="vp-w">${c.w.map((w, i) => `<div${R.w.includes(i + 1) ? ' class="ko"' : ''}><dt>${esc(w[0])}${R.w.includes(i + 1) ? ' <em>your answer</em>' : ''}</dt><dd>${esc(w[1])}</dd></div>`).join('')}</dl></section>
      <details class="vp-all"><summary>Everything ${esc(c.n)} had to say and to show</summary>${['ask', 'exam', 'test'].map(k => `<h3>${{ ask: 'Questions', exam: 'Examination', test: 'Tests' }[k]}</h3><ul class="vp-q">${BANK.filter(b => b[0] === k).flatMap(b => b[2]).filter(q => c.f[q[0]] && c.f[q[0]] !== q[2]).map(q => `<li class="done"><p class="q">${esc(ask(c, q[0]))}</p><div class="a"><p>${esc(c.f[q[0]])}</p>${shots(c.p[q[0]])}</div></li>`).join('')}</ul>`).join('')}<p class="small">Everything else is normal.</p></details></div>`;
    const root = $('.vp-r');
    root.onclick = e => { const b = e.target.closest('[data-ref]'); if (b) slides(b.dataset.ref); };
    $('[data-next]', root).onclick = () => { R = fresh(n.id); keep(); location.hash = '#/patient/' + n.id; };
    $('[data-again]', root).onclick = () => { R = fresh(c.id); keep(); visit(c, R); scrollTo(0, 0); };
  }

  /* ---------- the page ---------- */
  function view(id) {
    const tok = location.hash;
    if (!X.DATA[MOD]) return X.home();
    if (CASES && window.EFM2_PICS) {
      const c = C(id); if (c) return visit(c);
      if (id && !IX[id]) { location.replace('#/patient'); return; }
      return room(id);
    }
    $('#app').innerHTML = '<div class="splash"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M2 18h7l2-3 3 9 3-17 3 11h10"/></svg></div>';
    need().then(() => { if (location.hash === tok) view(id); }, () => {
      if (location.hash !== tok) return;
      $('#app').innerHTML = '<div class="soonbox"><div><b>The patients did not load.</b><p>Check your connection.</p><p><button class="btn go" type="button">Try again</button></p></div></div>';
      $('#app .btn').onclick = () => view(id);
    });
  }
  return { init(x) { X = x; }, data, view, link, has, count: total, _t: { cases: () => CASES, run: () => R, q: () => Q } };
})();
