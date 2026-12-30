/* EFM2 · the mock exams the faculty sends on Evalbox before the finals (SAM, 28 Dec 2026): #/mock and #/mock/<module>, one section in every module.
   A new paper: its questions in build/mock26.py, then one line in PAPERS below. A module without a paper says so.
     id    never changes: the marks are kept under it (S.ex[].mk)
     q     the questions, in the order of the paper
     key   the letters as they stand on the paper (the site shuffles the options)
     got   what this correction scored on Evalbox: [points, questions]; null = not tried there yet, the page says so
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
      id: 'phy2-1', day: '2026-12-30', got: null, doubt: [], no: [1, 2, 3, 4, 5, 7, 8, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 23, 25],
      part: 'This mock exam is not complete: 20 questions out of 25. Questions 6, 9, 16, 22 and 24 are left out, because we are not sure of their correction yet. The 20 answers here were checked on the slides of the professors.',
      q: [1, 2, 3, 4, 5, 7, 8, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 23, 25].map(n => ({ 3: 'pr02', 4: 'pr01', 10: 'pb13', 12: 'pb14' })[n] || 'mp' + two(n)),
      key: 'BCD BCD AB AD CD ABD AC ACD AB BCD A D C D B D B D C D'.split(' '),
      note: 'Questions 1 to 5 are on the kidney, 7 to 12 on bioenergetics, 13 to 18 on neurophysiology, 19 to 25 on muscle. The numbers are the ones of the paper.'
    }]
  };
  const of = mid => PAPERS[mid] || [], paperOf = {}, open = q => !!(paperOf[q] && paperOf[q].doubt.includes(q));
  for (const l of Object.values(PAPERS)) for (const p of l) for (const q of p.q) paperOf[q] = p;
  const name = (mid, p) => 'Mock exam ' + (of(mid).indexOf(p) + 1), full = p => !!p.got && p.got[0] === p.got[1] && !p.doubt.length;
  const official = p => !!p.got && !p.say, label = p => official(p) ? 'Official correction' : p.got ? 'Correction tested on Evalbox' : 'Correction checked on the slides';
  const mins = p => Math.round(p.q.length * 1.2);   // the pace of the final: 50 questions in 60 minutes
  const took = p => X.S().ex.filter(e => e.mk === p.id);
  const count = mid => of(mid).length, sure = mid => of(mid).every(official);
  // the line at the top of a question: null when it is not from a mock exam
  const who = q => q.src && q.src.every(s => /^Evalbox/.test(s)) && paperOf[q.id] ? ['prof', 'Mock exam', open(q.id) ? 'answer to confirm' : label(paperOf[q.id]).toLowerCase()] : null;

  function start(mid, p, exam) {
    const t = name(mid, p) + ' · ' + X.modMeta(mid).short;
    X.startSession(mid, p.q, exam ? 'exam' : 'practice', (exam ? 'Exam · ' : '') + t, exam ? mins(p) : 0, '#/mock/' + mid, exam, null, exam ? { mk: p.id } : null);
  }
  function card(mid, p) {
    const l = took(p), best = l.length ? l.reduce((a, e) => e.p / e.n > a.p / a.n ? e : a) : null, k = p.doubt.length;
    return `<section class="mo-p" data-p="${p.id}"><header><h2>${name(mid, p)}</h2><p>Sent on Evalbox, ${p.q.length} questions${p.part ? ' of the paper' : ''}, added on ${X.fmtDate(p.day)}</p></header>
      <p class="mo-ok${full(p) ? '' : ' part'}"><b>${label(p)}</b><span>${p.part ? p.part : p.got ? `Tested on Evalbox: ${p.got[0]} right out of ${p.got[1]}.` : 'Not tested on Evalbox yet.'}${p.say ? ' ' + p.say : ''}${k ? ` ${k} answer${k > 1 ? 's are' : ' is'} still to confirm: question${k > 1 ? 's' : ''} ${p.doubt.map(q => p.q.indexOf(q) + 1).join(', ')}.` : ''}${p.odd ? ` In questions ${p.odd.map(q => p.q.indexOf(q) + 1).join(', ')}, the key of the mock does not say the same as the lecture: read their correction.` : ''}</span></p>
      <div class="mo-go"><button type="button" class="btn go" data-exam>Take it like on Evalbox, ${mins(p)} min</button><button type="button" class="btn" data-prac>One by one, with the answer</button></div>
      ${best ? `<p class="mo-b">Your best mark: <b>${X.fp(best.p)} / ${best.n}</b>${l.length > 1 ? `, taken ${l.length} times` : ''}</p>` : ''}
      <details><summary>Read the whole correction</summary><p class="small">${p.note} The letters are the ones of the Evalbox paper.</p>
        <ol class="mo-l">${p.q.map((id, i) => { const q = X.q(id); if (!q) return ''; return `<li${open(id) ? ' class="open"' : ''}${p.no ? ` style="counter-increment:n ${p.no[i] - (p.no[i - 1] || 0)}"` : ''}><span class="mo-k">${p.key[i].split('').join(' ')}</span><div><p>${X.esc(q.q)}</p><p class="mo-a">${q.a.map(a => X.esc(q.o[a])).join('<br>')}</p>${open(id) ? '<em>To confirm</em>' : (p.odd || []).includes(id) ? '<em>Not what the lecture says</em>' : ''}</div></li>`; }).join('')}</ol></details></section>`;
  }
  function view(mid) {
    const m = mid && X.DATA[mid]; if (!m) return index();
    const mm = X.modMeta(mid), l = of(mid);
    X.setNav('home'); X.crumbs([X.C_S3, [mm.title, '#/s3/' + mid], ['Mock exams', '#/mock/' + mid]]);
    $('#app').innerHTML = `<div class="mo" style="--mc:${X.tc(mm.color)}"><header class="phead"><p class="when">${X.esc(mm.title)} · exam ${X.fmtDate(mm.date)}</p><h1>Mock exams</h1><p>The papers the faculty sends on Evalbox before the finals, with their correction.${X.MODS.some(o => o.id !== mid && count(o.id)) ? ' <a href="#/mock">See the other modules</a>' : ''}</p></header>
      ${l.length ? l.map(p => card(mid, p)).join('') : `<div class="soonbox"><div><b>No mock exam of ${X.esc(mm.title)} yet.</b><p>It comes here as soon as the faculty sends it.</p><p><a class="btn go" href="#/final/${mid}">Final exam training</a></p></div></div>`}</div>`;
    document.querySelectorAll('.mo-p').forEach(s => { const p = l.find(p => p.id === s.dataset.p); s.querySelector('[data-exam]').onclick = () => start(mid, p, true); s.querySelector('[data-prac]').onclick = () => start(mid, p, false); });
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
  return { init(x) { X = x; }, view, count, sure, who, homeCard, _t: { PAPERS, full } };
})();
