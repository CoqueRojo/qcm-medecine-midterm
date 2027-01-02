/* EFM2 · "Exam guide" (#/guide, #/guide/<module>[/<part>]), asked by SAM on 28 Dec 2026: one sheet per exam for every student.
   The paper (questions, minutes, parts), how many right options each professor puts, what the questions are about (place, shape,
   function ...) and the chapters and subjects asked the most, with the mock exams of the faculty counted apart.
   Everything counted comes from guide/data.js, written by build/guide/build.js from the real questions only; the number of
   questions of each part comes from finals.js. After a new paper or mock: build/README.md, « Exam guide ».
     part: { k, who, note, n, r: [1, 2, 3, 4 right], long: [the right option is the longest, questions with one right], not, rep, words,
             pp: [[paper, questions, r]], ty: [[type, questions]], mk: the mock { n, r, ty }, top: subjects,
             ch: [[chapter, questions, times asked, papers, in the mock, ty]] }  or { k, none: why nothing is counted } */
window.EFM2GUIDE = (() => {
  let X = null, _p = null;
  const FEW = 15, MOCK = 'Evalbox Dec 2026', $ = (s, r) => (r || document).querySelector(s);
  const many = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`, pc = (a, b) => Math.round(100 * a / b), F = () => window.EFM2_FINALS;
  const D = () => window.EFM2_GUIDE_D, CFG = mid => F().CFG[mid];
  const need = () => D() ? Promise.resolve() : _p = _p || window.EFM2LOAD.script(`guide/data.js?v=${encodeURIComponent(window.EFM2_V || '')}`).catch(e => { _p = null; throw e; });
  // the papers as the students call them
  const pname = p => p === MOCK ? 'Mock exam, December 2026' : p === 'Zaghba final' ? 'Old final of Pr Zaghba' : p === 'CC 2025-26' ? 'CC 2025-26' : p.replace(' (Covasa)', '').replace(' cardio-respi', '');
  const TY = {
    loc: ['Place and relations', 'where it is, what touches it, what limits it'], shape: ['Shape and structure', 'parts, layers, number, what belongs to what'], fn: ['Function', 'what it does'],
    nv: ['Nerves and vessels', 'which nerve or artery, where it comes out'], way: ['Pathways', 'where a tract or the CSF goes, where it crosses'], clin: ['Lesion or patient', 'a sign or a case, find what is damaged'], emb: ['Development', 'what it comes from in the embryo'],
    move: ['Action of a muscle', 'which muscle moves the eye, and how'], reflex: ['Reflexes', 'light, near vision, cornea'],
    mech: ['Mechanism', 'how it works, step by step'], cause: ['Causes', 'what gives it, who is at risk'], sign: ['Signs', 'what you see, what the patient feels, the complications'], care: ['Tests and treatment', 'what to measure, what to give'], val: ['Numbers', 'normal values, limits, doses, rates'],
    act: ['What to do', 'the right action, and in which order'], acr: ['Acronyms', 'ABC, 3C, COW, AVPU, RICE'], def: ['Definitions and basics', 'what it is, its kinds, its properties'],
    role: ['Role and actions', 'what it does in the body'], horm: ['Hormones', 'ADH, renin, aldosterone, cortisol: their effect'], norm: ['Normal or not', 'what may be found in the urine'], str: ['Structure and names', 'the parts and their right name'], exp: ['Experiment', 'a small situation to work out'],
    exam: ['Examination', 'how to do it, what is normal'], test: ['Tests and work-up', 'which test, when, what confirms'], dx: ['Patient case', 'a story, find the diagnosis'],
    syn: ['Synthesis and metabolism', 'where it is made, from what, what it becomes'], reg: ['Regulation', 'what starts it, what stops it, feedback'], mark: ['Choice of a marker', 'which test for which disease, what it tells'], pre: ['Sampling and transport', 'tubes, tourniquet, light, haemolysis'], dis: ['Diseases', 'cause and features'], case: ['Case with results', 'read the results, then answer'],
    who: ['Who did what', 'the name and the discovery'], idea: ['Ideas and theories', 'what they believed, what they proved'], why: ['Causes and turning points', 'what made the change possible'], how: ['Methods and facts of the time', 'how they worked, what happened'],
    story: ['A person described', 'a small story, find the style or the profile'], model: ['Models of the course', 'social styles, empathy, inner speech, roles in a conflict'], face: ['A face to recognise', 'a photo, find the emotion'], say: ['The right thing to say or do', 'with a colleague or a patient'],
    'sem1:def': ['Definitions', 'what the word means, how it happens'], 'bioc:def': ['Basics and properties', 'families, composition, water and ions'], 'bioc:var': ['What changes a value', 'up, down, or wrong because of the sample'], var: ['What changes a value', ''], 'fa:def': ['Definitions, causes and risks', 'aims, kinds of obstruction, risks'], 'fa:sign': ['What to recognise', 'signs of choking, dangers, rhythms'], 'hist:def': ['Words', 'what the word means'], 'phy2:clin': ['Diseases', 'stones, blood in the urine, incontinence'], 'fa:val': ['Numbers', 'compressions, breaths, phone numbers']
  };
  const type = (mid, k, t) => TY[k + ':' + t] || TY[mid + ':' + t] || TY[t];
  const col = (mid, p) => { const s = X.DATA[mid].subs.find(x => x.id === p.subs[0]); return X.tc((s || X.modMeta(mid)).color || X.modMeta(mid).color); };
  const chap = (mid, c) => X.DATA[mid].chapters.find(x => x.id === c) || { id: c, t: c };
  const W = ['one right option', 'two right options', 'three right options', 'four right options'];
  // "Mostly two right options": said only when the count is clear
  function habit(r) {
    const n = r.reduce((a, b) => a + b, 0), i = r.indexOf(Math.max(...r)), s = pc(r[i], n);
    if (s === 100) return `Always ${W[i]}`;
    if (s >= 60) return `Mostly ${W[i]}`;
    if (r.slice(0, 3).every(x => x / n >= .195)) return 'One, two or three right options';
    const j = r.map((x, k) => [x, k]).sort((a, b) => b[0] - a[0]).slice(0, 2).map(x => x[1]).sort();
    return `${W[j[0]].split(' ')[0]} or ${W[j[1]]}`.replace(/^./, c => c.toUpperCase());
  }
  // the newest exam, midterm or mock with 5 questions or more, when it does not say the same as all the papers together
  const last = p => p.pp.find(([n, k]) => k >= 5 && !/class|quiz|bank|set/i.test(n));
  const late = p => { const l = last(p); return l && habit(l[2]) !== habit(p.r) ? `${l[0] === MOCK ? 'in the last mock' : 'in the latest paper'}: ${habit(l[2]).toLowerCase().replace(/ right options?$/, '')}` : ''; };
  const mixBar = r => `<div class="gd-mix" aria-hidden="true">${r.map((n, i) => n ? `<i class="r${i + 1}" style="flex:${n}"></i>` : '').join('')}</div>`;
  const mixKey = r => `<p class="gd-key">${r.map((n, i) => n ? `<span><i class="r${i + 1}"></i>${i === 3 ? 'all 4' : i + 1} right: <b>${n}</b></span>` : '').join('')}</p>`;
  // the parts of the paper, as long as their number of questions
  const split = (mid, on) => CFG(mid).length < 2 ? '' : `<ul class="gd-split">${CFG(mid).map(p => `<li style="--cc:${col(mid, p)};flex:${p.n} 1 0"${p.id === on ? ' class="on"' : ''}><i aria-hidden="true"></i><b>${p.n}</b></li>`).join('')}</ul>`;

  /* ---------- pages ---------- */
  function view(mid, k) {
    const mods = X.MODS.filter(m => X.DATA[m.id] && CFG(m.id)).map(m => m.id);
    if (mid && !mods.includes(mid)) { location.replace('#/guide'); return; }
    const draw = () => mid ? page(mid, k) : index(mods), tok = location.hash;
    if (D()) return draw();
    $('#app').innerHTML = window.EFM2LOAD.html('Opening the exam guide');
    window.EFM2LOAD.wait(need()).then(() => { if (location.hash === tok) draw(); }, () => {
      if (location.hash !== tok) return;
      $('#app').innerHTML = '<div class="soonbox"><div><b>The page did not load.</b><p>Check your connection.</p><p><button class="btn go" type="button">Try again</button></p></div></div>';
      $('#app .btn').onclick = () => view(mid, k);
    });
  }
  const left = d => { const n = X.daysLeft(d); return n > 1 ? `in ${n} days` : n === 1 ? 'tomorrow' : n === 0 ? 'today' : 'done'; };

  function index(mods) {
    X.setNav('home'); X.crumbs([X.C_S3, ['Exam guide', '#/guide']]);
    const tot = Object.values(D()).flat().reduce((t, p) => t + (p.n || 0), 0);
    $('#app').innerHTML = `<header class="phead"><h1>Exam guide</h1><p>What each exam looks like: its questions, its parts, and how each professor asks. Counted on ${tot} real questions.</p></header>
      <ul class="gd-facts"><li><b>${F().N}</b><span>questions in each exam</span></li><li><b>${F().MIN} min</b><span>11:00 to 12:00, on Evalbox</span></li><li><b>1 · ½ · 0</b><span>1 point if all is right, ½ if one right option is missing, 0 if you tick a wrong one</span></li></ul>
      <div class="gd-i">${mods.map(m => { const mm = X.modMeta(m); return `<a class="gd-m" href="#/guide/${m}" style="--mc:${X.tc(mm.color)}"><span class="gd-h"><b>${X.esc(mm.title)}</b><small>${X.fmtDate(mm.date)}, ${left(mm.date)}</small></span>${split(m)}
        <span class="gd-w">${D()[m].map(p => { const c = CFG(m).find(x => x.id === p.k); return `<span style="--cc:${col(m, c)}"><b>${X.esc(c.t)}, ${c.n} questions</b>${p.none ? 'No real paper found' : habit(p.r) + (late(p) ? `; ${late(p)}` : '') + (p.n < FEW ? ` (only ${p.n} questions known)` : '')}</span>`; }).join('')}</span><em>Open the sheet</em></a>`; }).join('')}</div>`;
  }

  function rows(mid, p) {
    const mk = p.mk ? Object.fromEntries(p.mk.ty) : {}, top = p.ty[0][1];
    return `<ul class="gd-t">${p.ty.map(([t, n]) => { const [name, say] = type(mid, p.k, t); return `<li><span class="l"><b>${name}</b><small>${say}</small></span><span class="b" aria-hidden="true"><i style="width:${Math.max(3, 100 * n / top)}%"></i></span><span class="n"><b>${p.n < FEW ? n : pc(n, p.n) + ' %'}</b><small>${p.n < FEW ? (n > 1 ? 'questions' : 'question') : many(n, 'question')}</small>${mk[t] ? `<small>${mk[t]} in the mock</small>` : ''}</span></li>`; }).join('')}</ul>`;
  }
  function chapters(mid, p) {
    const seen = p.ch.filter(c => c[2]), not = p.ch.filter(c => !c[2]), max = seen[0][2], cfg = CFG(mid).find(x => x.id === p.k);
    const link = c => `${X.subLink(mid, cfg.subs[0])}/exam/${encodeURIComponent(c)}`;
    return `<ol class="gd-c">${seen.map(([c, n, k, pp, m, ty]) => `<li><span class="code">${X.esc(c)}</span><span class="t"><a href="${link(c)}">${X.esc(chap(mid, c).t)}</a><small>${ty.slice(0, 3).map(([t, x]) => `${type(mid, p.k, t)[0]} ${x}`).join(' · ')}</small></span><span class="b" aria-hidden="true"><i style="width:${Math.max(3, 100 * k / max)}%"></i></span><span class="n"><b>${k}×</b><small>${many(pp, 'paper')}</small>${m ? `<small>${m} in the mock</small>` : ''}</span></li>`).join('')}</ol>
      ${not.length ? `<p class="gd-no"><b>Never seen in the papers we have:</b> ${not.map(([c]) => `<a href="${X.subLink(mid, cfg.subs[0])}/summary/${encodeURIComponent(c)}">${X.esc(c + ' ' + chap(mid, c).t)}</a>`).join(', ')}. They are on the exam, so they can still come.</p>` : ''}`;
  }
  // what is worth knowing about the way this professor writes: only what was counted
  function facts(p) {
    const L = [], [lg, one] = p.long, l = last(p);
    if (l) L.push([`Latest paper: ${habit(l[2]).toLowerCase()}`, `${pname(l[0])}, ${l[1]} questions: ${l[2].map((n, i) => n ? `${n} with ${W[i].split(' ')[0]}` : '').filter(Boolean).join(', ')}.`]);
    if (one >= FEW && lg / one >= .4) L.push(['The right option is often the longest', `${lg} times out of ${one}. By chance it would be 1 out of 4. A help when you hesitate, not a rule.`]);
    L.push(p.not ? [`${p.not} of ${p.n} ask for the false one`, 'Look for NOT, WRONG, EXCEPT or FALSE before you tick.'] : ['Never "find the false one"', 'In the papers we have, you always tick what is true.']);
    if (p.pp.length > 1) L.push(p.rep ? [`${p.rep} of ${p.n} came back`, p.words ? 'The same question in two papers or more, often in other words.' : 'The same question, almost word for word, in two papers or more.'] : ['No question came back word for word', 'The subjects come back, the sentences change.']);
    return L;
  }
  function part(mid, p, cfg) {
    if (p.none) return `<p class="gd-note">${X.esc(p.none)}</p>`;
    const seen = p.ch.filter(c => c[2]).slice(0, 3), exp = cfg.r.map(x => Math.round(x * cfg.n / 100)), T = p.ty.slice(0, 2).map(([t]) => type(mid, p.k, t)[0].toLowerCase());
    return `<p class="gd-sum"><b>In short:</b> ${habit(p.r).toLowerCase()}${late(p) ? ` (${late(p)})` : ''}. Mostly about: ${T.join(', ')}. ${seen.length > 1 ? `Asked the most: ${seen.map(c => X.esc(chap(mid, c[0]).t)).join(', ')}.` : ''}</p>
      ${p.n < FEW ? `<p class="gd-note">Only ${p.n} real questions are known for this part: take these numbers as a hint, no more.</p>` : ''}
      <h2 class="sec">How many right options</h2>
      <div class="gd-r"><section><b class="gd-big">${habit(p.r)}</b>${mixBar(p.r)}${mixKey(p.r)}<p>${many(p.n, 'real question')} from ${many(p.pp.length, 'paper')}.${exp.some((x, i) => x && i < 3) ? ` For the final, our practice papers count about ${exp.map((x, i) => x ? `${x} with ${W[i].split(' ')[0]}` : '').filter(Boolean).join(', ')}.` : ''}</p>
        <details><summary>Paper by paper</summary><div class="gd-pp">${p.pp.map(([n, k, r]) => `<p><b>${X.esc(pname(n))}</b><small>${many(k, 'question')}</small></p>${mixBar(r)}${mixKey(r)}`).join('')}</div></details></section>
        <ul>${facts(p).map(([a, b]) => `<li><b>${X.esc(a)}</b><span>${X.esc(b)}</span></li>`).join('')}</ul></div>
      <h2 class="sec">What the questions are about</h2><p class="gd-p">Each real question was read and sorted. One question can be of two kinds, so the total is over 100 %.</p>${rows(mid, p)}
      <h2 class="sec">The chapters asked the most</h2><p class="gd-p">Under each chapter, the kind of questions it gives.</p>${chapters(mid, p)}
      ${p.top.length ? `<h2 class="sec">The subjects asked the most</h2><ul class="gd-c gd-s">${p.top.slice(0, 8).map(([t, c, s, k, pp, w]) => `<li><span class="code">${X.esc(c)}</span><span class="t"><a href="${X.subLink(mid, s)}/summary/${encodeURIComponent(c)}">${X.esc(t)}</a><small>${X.esc(w)}</small></span><span class="n"><b>${k}×</b><small>${many(pp, 'paper')}</small></span></li>`).join('')}</ul>` : ''}
      <p class="gd-note"><b>Where it comes from.</b> ${X.esc(p.note)}</p>
      <p class="gd-go"><a class="btn go" href="#/final/${mid}">Train on a final exam</a><a class="btn" href="#/traps/${mid}/${p.tl}">The traps of ${X.esc(p.who)}</a>${p.mk ? `<a class="btn" href="#/mock/${mid}">The mock exam</a>` : ''}</p>`;
  }
  function page(mid, k) {
    const mm = X.modMeta(mid), P = D()[mid], C = CFG(mid), cfg = C.find(x => x.id === k || x.id !== k && k && !C.some(y => y.id === k) && x.subs.includes(k)) || C[0], p = P.find(x => x.k === cfg.id), off = F().OFF[mid] || [], foc = F().FOCUS[mid];
    X.setNav('home'); X.crumbs([X.C_S3, [mm.title, '#/s3/' + mid], ['Exam guide', '#/guide']]);
    $('#app').innerHTML = `<header class="phead" style="--mc:${X.tc(mm.color)}"><p class="when">${X.fmtDate(mm.date)}, 11:00 to 12:00, ${left(mm.date)}</p><h1>${X.esc(mm.title)}, the exam</h1><p>${F().N} questions in ${F().MIN} minutes${C.length > 1 ? `, in ${C.length} parts` : ''}. <a href="#/guide">All the exams</a></p></header>
      <div class="gd">${C.length > 1 ? split(mid, cfg.id) : ''}
      ${off.length ? `<p class="gd-no"><b>Not on the final:</b> ${off.map(c => X.esc(c + ' ' + chap(mid, c).t)).join(', ')}.</p>` : ''}
      ${foc ? `<p class="gd-no"><b>To work on first in ${X.esc(C.find(x => x.id === foc.sub).t)}:</b> ${X.esc(foc.what)}, says ${X.esc(foc.by)}. Not confirmed by the professor.</p>` : ''}
      ${C.length > 1 ? `<nav class="cf-subs" aria-label="Parts of the exam">${C.map(x => `<a href="#/guide/${mid}/${x.id}"${x === cfg ? ' class="on" aria-current="true"' : ''} style="--cc:${col(mid, x)}">${X.esc(x.t)}, ${x.n}</a>`).join('')}</nav>` : ''}
      <article style="--cc:${col(mid, cfg)}"><h2 class="gd-who">${X.esc(cfg.t)}<small>${X.esc(cfg.by)}, ${cfg.n} questions out of ${F().N}</small></h2>${part(mid, p, cfg)}</article></div>`;
  }
  return { init(x) { X = x; }, view, need, has: (mid, sid) => !!CFG(mid) && (!sid || CFG(mid).some(p => p.subs.includes(sid))), partOf: (mid, sid) => (CFG(mid).find(p => p.subs.includes(sid)) || {}).id, _t: { D, TY, type, habit } };
})();
