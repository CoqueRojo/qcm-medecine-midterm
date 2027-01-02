/* EFM2 · the mock exams the faculty sends on Evalbox before the finals (SAM, 28 Dec 2026): #/mock and #/mock/<module>, one section in every module.
   A new paper: its questions in build/mock26.py, then one line in PAPERS below. A module without a paper says so.
     id    never changes: the marks are kept under it (S.ex[].mk)
     q     the questions, in the order of the paper
     key   the letters as they stand on the paper (the site shuffles the options)
     got   what this correction scored on Evalbox: [points, questions]; null = not tried there yet, the page says so
     off   the official key was given (PDF) but not tried on Evalbox: the sentence that says it. The correction is then called official
     say   when the mark leaves something open: one sentence for the students. The correction is then not called official
     odd   the questions whose key on Evalbox does not say what the lecture says: the page warns, and they stay out of the final papers (DOUBT in finals.js)
     no    the numbers on the paper, when some questions are left out; part = the sentence that says it (SAM, 30 Dec 2026: only the sure ones go on the site)
     doubt the questions whose answer is not confirmed; empty it once the paper is at full marks, or when SAM says so (28 Dec 2026, Anatomy 3) */
window.EFM2MOCK = (() => {
  let X = null;
  const $ = s => document.querySelector(s), two = n => String(n).padStart(2, '0');
  const PAPERS = {
    anat3: [{
      id: 'anat3-1', day: '2026-12-28', got: [29, 30], doubt: [],
      q: Array.from({ length: 30 }, (_, i) => i === 16 ? 'a3220' : 'mk' + two(i + 1)),
      key: 'B B A B B B D B C D C B A B B D AC AC BC AC AC BD CD AB BD BC C BC BD CD'.split(' '),
      note: 'Questions 1 to 15 are on the face and the eye, 16 to 20 on ENT, 21 to 30 on neuroanatomy. The picture of question 13 is missing.'
    }],
    vf: [{
      id: 'vf-1', day: '2026-12-29', got: [25, 25], doubt: [], odd: ['mv01', 'mv13', 'mv22'],
      q: Array.from({ length: 25 }, (_, i) => ({ 22: 'fa20', 23: 'fa30' })[i] || 'mv' + two(i + 1)),
      key: 'AD AB AD AC AC BD A CD CD CD BC AC BC AB BC BD AB BC CD AD A B C BD AB'.split(' '),
      note: 'Questions 1 to 19 are on Vital Functions (kidney, liver and pancreas, endocrine, immune system), 20 to 25 on First Aid.'
    }],
    phy2: [{
      id: 'phy2-1', day: '2026-12-30', got: null, off: 'The answers are the ones of the official key of the paper.', doubt: [], odd: ['mp09'],
      q: Array.from({ length: 25 }, (_, i) => ({ 3: 'pr02', 4: 'pr01', 6: 'pr04', 10: 'pb13', 12: 'pb14' })[i + 1] || 'mp' + two(i + 1)),
      key: 'BCD BCD AB AD CD BD ABD AC AC ACD AB BCD A D C D D B D B D C C C D'.split(' '),
      note: 'Questions 1 to 6 are on the kidney, 7 to 12 on bioenergetics, 13 to 18 on neurophysiology, 19 to 25 on muscle and its reflexes. Question 16 is not in the lecture: read its correction.'
    }],
    sem1: [{
      id: 'sem1-1', day: '2026-12-31', got: [28, 28], doubt: [],
      q: Array.from({ length: 28 }, (_, i) => ({ 3: 'sc08', 6: 'sc12', 14: 'sz04', 27: 'sk26', 28: 'sf23' })[i + 1] || 'ms' + two(i + 1)),
      key: 'ABD CD A ACD BC D AB AB AC CD BD CD AC A BD AC AD BD B D AB AB AD BC AB ABC D BCD'.split(' '),
      note: 'Questions 1 to 6 are on the heart, 7 to 16 on the chest, 17 to 22 on the digestive system, 23 to 28 on the endocrine glands. The list of question 4 is not in the lectures: read its correction.'
    }],
    bioc: [{
      id: 'bioc-1', day: '2027-01-01', got: [25, 25], doubt: [],
      q: Array.from({ length: 25 }, (_, i) => ({ 4: 'bk08', 20: 'bk47' })[i + 1] || 'mb' + two(i + 1)),
      key: 'B BC AC CD BD CD A BD AD AD BC A A CD AC C AD CD CD AB B AB BC AC BD'.split(' '),
      note: 'The questions follow the order of the lectures: before the analysis, hormones, liver, kidney, heart, calcium, water. In question 5, two answers are right: read its correction.'
    }],
    hist: [{
      id: 'hist-1', day: '2027-01-02', got: [25, 25], doubt: [],
      q: Array.from({ length: 25 }, (_, i) => 'mh' + two(i + 1)),
      key: 'D B A A D D D A B C BD A A B D D D C A C A B D B B'.split(' '),
      note: 'Questions 1 to 15 are on the History of Medicine, 16 to 25 on Medical Art. Questions 24 and 25 show a photo. Questions 19, 20 and 23 are not in the booklet: read their correction.'
    }]
  };
  const of = mid => PAPERS[mid] || [], paperOf = {}, open = q => !!(paperOf[q] && paperOf[q].doubt.includes(q));
  for (const l of Object.values(PAPERS)) for (const p of l) for (const q of p.q) paperOf[q] = p;
  const name = (mid, p) => 'Mock exam ' + (of(mid).indexOf(p) + 1), full = p => (!!p.off || (!!p.got && p.got[0] === p.got[1])) && !p.doubt.length;
  const official = p => !!(p.off || p.got) && !p.say, label = p => official(p) ? 'Official correction' : p.got ? 'Correction tested on Evalbox' : 'Correction checked on the slides';
  const mins = p => Math.round(p.q.length * 1.2);   // the pace of the final: 50 questions in 60 minutes
  const took = (p, c) => X.S().ex.filter(e => e.mk === p.id + (c ? '/' + c.id : ''));
  const count = mid => of(mid).length, sure = mid => of(mid).every(official);
  // the line at the top of a question: null when it is not from a mock exam
  const who = q => q.src && q.src.every(s => /^Evalbox/.test(s)) && paperOf[q.id] ? ['prof', 'Mock exam', open(q.id) ? 'answer to confirm' : label(paperOf[q.id]).toLowerCase()] : null;

  /* only one part of a paper (SAM, 1 Jan 2027: "only the neuroanatomy questions of the mock, only the ENT ones"). The parts are the ones of the
     module; SPLIT names smaller ones, by chapter, where a part holds too much: [id, name, chapters]. A part without a question is not shown.
     Its mark is kept apart, under <paper>/<part>: it never counts as the mark of the whole paper */
  const SPLIT = {
    vf: [['renal', 'Renal', ['G']], ['digestive', 'Digestive', ['E']], ['endocrine', 'Endocrine', ['F']], ['immune', 'Immune system', ['H']], ['neural', 'Neural', ['A']], ['cardio', 'Cardiovascular', ['B']], ['resp', 'Respiratory', ['C']]],
    bioc: [['pre', 'Pre-analytical', ['C1']], ['hormones', 'Hormones', ['C2', 'C3', 'C4', 'C5a', 'C5b']], ['liver', 'Liver', ['C7']], ['kidney', 'Kidney', ['C8']], ['heart', 'Cardiac markers', ['C10']], ['calcium', 'Calcium–phosphate', ['C11']], ['water', 'Water and electrolytes', ['C13']]]
  }, NAME = { mx: 'Maxillofacial and eye' };
  function parts(mid, p) {
    const l = X.DATA[mid].subs.map(s => [s.id, NAME[s.id] || s.title, q => q.sub === s.id]).concat((SPLIT[mid] || []).map(([id, t, ch]) => [id, t, q => ch.includes(q.ch)]))
      .map(([id, t, has]) => ({ id, t, q: p.q.filter(x => { const q = X.q(x); return q && has(q); }) })).filter(c => c.q.length);
    // the whole paper is not one of its parts
    return l.filter(c => c.q.length < p.q.length);
  }
  const U = {};   // the part picked on each paper, kept while the site is open
  const cutOf = (mid, p) => parts(mid, p).find(c => c.id === U[p.id]) || null;
  // the mock questions of a part of the module, all papers together
  const inPart = (mid, sid) => of(mid).reduce((t, p) => t + p.q.filter(id => (X.q(id) || {}).sub === sid).length, 0);

  function start(mid, p, exam) {
    const c = cutOf(mid, p), t = name(mid, p) + (c ? ', ' + c.t : '') + ' · ' + X.modMeta(mid).short;
    X.startSession(mid, c ? c.q : p.q, exam ? 'exam' : 'practice', (exam ? 'Exam · ' : '') + t, exam ? mins(c || p) : 0, '#/mock/' + mid + (c ? '/' + c.id : ''), exam, null, exam ? { mk: p.id + (c ? '/' + c.id : '') } : null);
  }
  function card(mid, p) {
    const P = parts(mid, p), c = cutOf(mid, p), l = took(p, c), best = l.length ? l.reduce((a, e) => e.p / e.n > a.p / a.n ? e : a) : null, mine = q => !c || c.q.includes(q), doubt = p.doubt.filter(mine), odd = (p.odd || []).filter(mine), k = doubt.length;
    const pick = (id, t, n) => `<button type="button" data-cut="${id}" aria-pressed="${(c ? c.id : '') === id}"><b>${X.esc(t)}</b><small>${n} question${n > 1 ? 's' : ''}</small></button>`, no = i => p.no ? p.no[i] : i + 1; let last = 0;
    return `<section class="mo-p" data-p="${p.id}"><header><h2>${name(mid, p)}</h2><p>Sent on Evalbox, ${p.q.length} questions${p.part ? ' of the paper' : ''}, added on ${X.fmtDate(p.day)}</p></header>
      <p class="mo-ok${full(p) ? '' : ' part'}"><b>${label(p)}</b><span>${p.part ? p.part : p.off ? p.off : p.got ? `Tested on Evalbox: ${p.got[0]} right out of ${p.got[1]}.` : 'Not tested on Evalbox yet.'}${p.say ? ' ' + p.say : ''}${k ? ` ${k} answer${k > 1 ? 's are' : ' is'} still to confirm: question${k > 1 ? 's' : ''} ${doubt.map(q => p.q.indexOf(q) + 1).join(', ')}.` : ''}${odd.length ? ` In question${odd.length > 1 ? 's' : ''} ${odd.map(q => p.q.indexOf(q) + 1).join(', ')}, the key of the mock does not say the same as the lecture: read their correction.` : ''}</span></p>
      ${P.length > 1 ? `<div class="mo-c" role="group" aria-label="The whole paper, or only one part">${pick('', 'Whole mock', p.q.length)}${P.map(x => pick(x.id, x.t, x.q.length)).join('')}</div>` : ''}
      <div class="mo-go"><button type="button" class="btn go" data-exam>Take it like on Evalbox, ${mins(c || p)} min</button><button type="button" class="btn" data-prac>One by one, with the answer</button></div>
      ${best ? `<p class="mo-b">Your best mark${c ? ' on ' + X.esc(c.t) : ''}: <b>${X.fp(best.p)} / ${best.n}</b>${l.length > 1 ? `, taken ${l.length} times` : ''}</p>` : ''}
      <details><summary>Read the ${c ? 'correction of ' + X.esc(c.t) : 'whole correction'}</summary><p class="small">${c ? '' : p.note + ' '}The letters are the ones of the Evalbox paper.</p>
        <ol class="mo-l">${p.q.map((id, i) => { const q = X.q(id); if (!q || !mine(id)) return ''; const up = no(i) - last; last = no(i); return `<li${open(id) ? ' class="open"' : ''}${up > 1 ? ` style="counter-increment:n ${up}"` : ''}><span class="mo-k">${p.key[i].split('').join(' ')}</span><div><p>${X.esc(q.q)}</p>${q.fig ? `<div class="fig"><img src="${X.esc(q.fig)}" alt="Picture of the question" loading="lazy"></div>` : ''}<p class="mo-a">${q.a.map(a => X.esc(q.o[a])).join('<br>')}</p>${open(id) ? '<em>To confirm</em>' : (p.odd || []).includes(id) ? '<em>Not what the lecture says</em>' : ''}</div></li>`; }).join('')}</ol></details></section>`;
  }
  function view(mid, cut) {
    const m = mid && X.DATA[mid]; if (!m) return index();
    const mm = X.modMeta(mid), l = of(mid);
    if (cut) for (const p of l) U[p.id] = cut;   // #/mock/<module>/<part>
    X.setNav('home'); X.crumbs([X.C_S3, [mm.title, '#/s3/' + mid], ['Mock exams', '#/mock/' + mid]]);
    $('#app').innerHTML = `<div class="mo" style="--mc:${X.tc(mm.color)}"><header class="phead"><p class="when">${X.esc(mm.title)} · exam ${X.fmtDate(mm.date)}</p><h1>Mock exams</h1><p>The papers the faculty sends on Evalbox before the finals, with their correction.${X.MODS.some(o => o.id !== mid && count(o.id)) ? ' <a href="#/mock">See the other modules</a>' : ''}</p></header>
      ${l.length ? l.map(p => card(mid, p)).join('') : `<div class="soonbox"><div><b>No mock exam of ${X.esc(mm.title)} yet.</b><p>It comes here as soon as the faculty sends it.</p><p><a class="btn go" href="#/final/${mid}">Final exam training</a></p></div></div>`}</div>`;
    document.querySelectorAll('.mo-p').forEach(s => bind(mid, l.find(p => p.id === s.dataset.p), s));
  }
  function bind(mid, p, s) {
    s.querySelector('[data-exam]').onclick = () => start(mid, p, true); s.querySelector('[data-prac]').onclick = () => start(mid, p, false);
    s.querySelectorAll('[data-cut]').forEach(b => b.onclick = () => {
      const on = s.querySelector('details').open; U[p.id] = b.dataset.cut;
      s.insertAdjacentHTML('afterend', card(mid, p)); const n = s.nextElementSibling; s.remove(); n.querySelector('details').open = on; bind(mid, p, n);
      n.querySelector(`[data-cut="${b.dataset.cut}"]`).focus({ preventScroll: true });
    });
  }
  function index() {
    X.setNav('tools'); X.crumbs([['Mock exams', '#/mock']]);
    $('#app').innerHTML = `<div class="mo"><header class="phead"><h1>Mock exams</h1><p>The papers the faculty sends on Evalbox before the finals, with their correction. They are added as they come.</p></header>
      <ul class="mo-i">${X.MODS.filter(mm => X.DATA[mm.id]).map(mm => `<li style="--mc:${X.tc(mm.color)}"><a href="#/mock/${mm.id}"><b>${X.esc(mm.title)}</b><span>${count(mm.id) ? `${count(mm.id)} paper${count(mm.id) > 1 ? 's' : ''}, ${of(mm.id).reduce((t, p) => t + p.q.length, 0)} questions` : 'Not sent yet'}</span></a></li>`).join('')}</ul></div>`;
  }
  // the card at the top of the home page (SAM, 28 Dec 2026): the last paper sent, until its exam is over. Of two sent the same day, the exam that comes first
  function homeCard() {
    const l = X.MODS.filter(mm => X.DATA[mm.id] && X.daysLeft(mm.date) >= 0).flatMap(mm => of(mm.id).map(p => ({ mm, p }))); if (!l.length) return '';
    const { mm, p } = l.reduce((a, x) => x.p.day > a.p.day || (x.p.day === a.p.day && x.mm === a.mm) ? x : a), t = took(p), best = t.length ? t.reduce((a, e) => e.p / e.n > a.p / a.n ? e : a) : null;
    return `<div class="mo-h"><a class="mo-hc" href="#/mock/${mm.id}">${X.ic('mock')}<span><b>${name(mm.id, p)}, ${X.esc(mm.title)}</b><small>${best ? `Your best mark: ${X.fp(best.p)} / ${best.n}` : `${p.q.length} questions<i> sent on Evalbox</i>, ${p.part ? 'the ones we are sure of' : official(p) ? 'official correction' : 'with the correction'}`}</small></span><span class="btn go">${best ? 'Open' : 'Take it'}</span></a>${l.length > 1 ? `<a class="mo-ha" href="#/mock">See the ${l.length} mock exams</a>` : ''}</div>`;
  }
  return { init(x) { X = x; }, view, count, inPart, sure, who, homeCard, _t: { PAPERS, full, parts } };
})();
