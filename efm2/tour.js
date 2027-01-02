/* EFM2 · the tour of the site (SAM, 29 Dec 2026: "a sort of tutorial that explains everything there is on the site").
   It walks through the real pages, one stop for each thing: the page behind, what is explained in the light, one card with the words.
   It opens by itself for each person the next time they open the site, once a day at most and three days at most, until it is finished;
   #/tour (Tools) starts it again at any time. S.tour = { v: version, s: stop, d: 1 finished, day, n: times it opened by itself, t }.
   To show a changed tour to everybody again: V + 1. Something new on the site: add its stop in STOPS.
   A stop: { p: part, h: address, on: what is in the light (the first list that is on the page), t: title, x: text, q: demo question }.
   The two question stops use a session that is never saved (demo() in app.js), so a QCM in progress is not touched. */
window.EFM2TOUR = (() => {
  const V = 1, DAYS = 3;
  let X = null, el = null, I = -1, L = [], from = '', mine = null, raf = 0, st = {}, off = false;
  const $ = s => document.querySelector(s);
  const phone = () => matchMedia('(max-width:760px)').matches;
  const PARTS = ['Home', 'A chapter', 'The questions', 'Train', 'Look and understand', 'Get ready for the exam', 'Your work'];

  function stops() {
    const [m, s, c] = X.where(), mod = '#/s3/' + m, part = mod + '/' + s, title = X.modMeta(m).title, cal = X.S().cal && Array.isArray(X.S().cal.it);
    const l = [];
    const add = (p, h, on, t, x, more) => l.push(Object.assign({ p, h, on: [].concat(on), t, x }, more));
    add(0, '#/', '.hm-h', 'Home', 'At the top: the next exam, and how much of it you have done. Type a word in the search to go straight to a chapter or a tool.');
    add(0, '#/', '.hm-now', 'What to do now', 'The QCM you did not finish, the next task of your calendar and the newest mock exam wait for you here.');
    add(0, '#/', '.tl-dock:not(.tl-hn)', 'The tools', 'Other ways to train, beside the chapters. “See all” opens the whole list. You will see them one by one in this tour.');
    if (X.news()) add(0, '#/', '.tl-hn', "What's new", 'Each time something is added to the site, it is written here.');
    add(0, '#/', '.hm-path, .hm-stage', 'The six modules', 'They are in the order of the exams. Tap a module, then a part, then a chapter: its video, its course and its questions open from here. The icon fills up as you work.');
    add(0, '#/', phone() ? '#tabbar' : ['#side .rail', '#sidebtn'], 'The menu', phone() ? 'The main pages are always under your thumb. The button at the top left opens the full menu, with each module and the settings.' : 'Every page is one click away. Tap a module to see its parts and its tools. The settings are at the bottom.', { fix: 1 });
    add(0, '#/', '.top .tools', 'Stopwatch and account', 'The stopwatch measures your work and also has a Pomodoro timer. Your answers are saved in your Google account, so you find them again on your phone and on your computer.', { fix: 1 });

    add(1, mod, '.pts', title, 'The page of a module shows its parts. Each part has its course, its questions and its quick fire. Lower down, everything that trains the whole module.');
    add(1, part, '.drs', 'Four ways to work', 'The course is the summary of the lectures. Prof exam questions come from past papers. AI questions are written in the style of the professor. Clinical cases start from a patient.');
    if (c) {
      add(1, part + '/summary/' + c, ['.shead, .es-bar', '.shead'], 'The course of a chapter', 'The lecture explained in simple words, with its source. Press “Essentials” to keep only the lines that come up in the exam.');
      add(1, part + '/summary/' + c, '.snav', 'Inside a chapter', 'The same steps in each chapter: video, key signs, slides of the lecture, summary, flashcards, test. In the summary, “Recall mode” hides the answers so that you say them before you look.');
      add(1, part + '/summary/' + c, ['#s .sec', '#u'], 'A word you do not know?', 'Point at a medical word, or tap it on a phone: its meaning shows in simple English and in French.');
    }

    add(2, part + '/exam', '.launch', 'Choose your questions', 'Do 10, 20, 30, 50 or all of them, with the correction after each one. The exam mode gives them with a clock, like Evalbox. Under this, you can pick the chapters.');
    add(2, X.passLink(m, s), '.ps-go', 'New questions', 'The questions change each time, so you cover the whole chapter. The ones you missed come back.');
    add(2, '#/q', '.opts', 'Answer', 'One, two or three options can be right, as in the exam. Tick them, then press Check.', { q: 1 });
    add(2, '#/q', ['.wy-h', '.opts'], 'The hint', 'You are stuck? The hint tells you how to think. It never gives the answer.', { q: 1 });
    add(2, '#/q', '.verdict', 'The points', 'Everything right: 1 point. One right option missing and nothing wrong: half a point. A wrong option ticked: 0.', { q: 2 });
    add(2, '#/q', '.wy, .expl', 'The correction', '“Why?” asks you to explain out loud, then you compare. After it, each option is explained, with the trap of the professor when there is one.', { q: 2 });
    add(2, '#/q', '.slbtn', 'The slide', 'One tap opens the slide of the lecture that gives the answer, next to the question.', { q: 2 });
    add(2, '#/q', ['.evc .flag', '.flag'], 'Something is wrong?', 'If an answer or a text looks wrong, report it here. The owner of the site receives your message.', { q: 2 });

    add(3, '#/quick', '.qf-go', 'Quick fire', 'Short questions with one right answer and a few seconds for each. Good when you only have 5 minutes.');
    add(3, '#/weak', '.wk-go', 'My weak points', 'All that you missed comes here and comes back on other days, until you know it.');
    add(3, '#/final/' + m, ['.fxsets', '.fxparts'], 'Final exam training', '50 questions in 60 minutes, with the real number of questions for each part of the exam. Real questions of the professors and others very close to them.');
    add(3, '#/mock', '.mo-i', 'Mock exams', 'The papers that the faculty sends on Evalbox before the finals, with their correction.');
    add(3, '#/patient', '.vp-bar, .vp section', 'Virtual patient', 'A patient of Semiology comes in with one sentence. You ask questions, examine, order tests and find the diagnosis.');
    add(3, '#/duel', '.du-new', 'Duel with a friend', 'Make a duel and send the link. You both get the same 20 questions, then you compare your scores.');
    add(3, '#/cards', '.phead', 'Cards due today', 'The flashcards you opened in the summaries come back here on the right day. You can also write your own cards.');

    add(4, '#/videos', '.vds .mp-s', 'Videos', 'One video for each big chapter, 3 to 8 minutes, with drawings and a voice. You can also open it next to a question. Many come from our YouTube channel: watch them here, or on YouTube.');
    add(4, '#/lab', '.lbx-go, .lbx-subs', 'Label the diagrams', 'The figures of the Anatomy lectures with their labels hidden. Name each one, then look.');
    add(4, '#/photos', '.dpc', 'Describe the picture', 'Real photos, X-rays and ECGs of Semiology. Describe what you see, then open the answer.');
    add(4, '#/mix', ['.cf-i', '#cfbox'], "Don't mix up", 'What looks alike, side by side in small tables. Hide the answers, or take the mini-quiz.');

    add(5, '#/guide', '.gd-i', 'Exam guide', 'Each exam on one sheet: how many questions in each part, how many right options each professor puts, and what comes the most.');
    add(5, '#/signs', '.ks-all', 'Key signs', 'The sign that gives the answer away at once, for each disease or structure. In yellow, the words to learn by heart.');
    add(5, '#/traps', '.tp-i', "The professor's traps", 'How each professor writes the questions, and the wrong options they like to use, with real examples.');
    add(5, '#/radar', '.radm', 'Most asked in exams', 'The chapters in order, from the most asked to the least asked in the past papers. If you have little time, start at the top.');
    add(5, '#/eve', '.evv', 'Morning sheet', 'What you must know in each chapter, and the traps to avoid. Read it the day before or the morning of the exam. You can print it.');
    add(5, '#/sheet/bioc', '.kvs', 'Values to remember', 'The few numbers worth learning in Biochemistry and in Physiology.');
    add(5, '#/need', '.nd-t', 'The mark I need', 'Type your midterm marks: you see how many right answers you need at each final. Open a module to see how its parts make up for each other.');
    add(5, '#/dates', '.dates', 'Exam dates', 'The six exams, with what each one covers and the days left.');

    // visiting the calendar makes one: without a calendar the tour shows its card on the home page
    cal ? add(6, '#/cal', '.cal-top', 'Revision calendar', 'Each chapter has its day before the exam. A task ticks itself when you read the summary or answer the questions, and you can move it.')
      : add(6, '#/', ['.hm-now a[href="#/cal"]', '.hm-now'], 'Revision calendar', 'Press “Make it” to give each chapter its day before the exam. A task then ticks itself when you read the summary or answer the questions, and you can move it.');
    add(6, '#/stats', '.station', 'My progress', 'What you have done, your points, your time and the chapters to do again. The daily goal and the dark mode are lower on this page.');
    add(6, '#/fav', '.phead', 'My favourites', 'Tap the star on a question, a chapter or a card to keep it here.');
    return l;
  }

  /* ---------- the card ---------- */
  function frame() {
    el = document.createElement('div'); el.className = 'tu'; el.id = 'tour';
    el.innerHTML = '<div class="tu-veil"></div><div class="tu-spot" hidden></div><section class="tu-card" role="dialog" aria-modal="true" aria-labelledby="tu-t" aria-describedby="tu-x"></section>';
    document.body.appendChild(el); document.body.classList.add('tu-on');
    // the page behind is only looked at: no tap, no Tab key
    st.inert = [...document.body.children].filter(c => c !== el && !/^(SCRIPT|LINK|STYLE)$/.test(c.tagName) && !c.inert && c.id !== 'toast'); st.inert.forEach(c => { c.inert = true; });
    addEventListener('keydown', keys, true);
    ['wheel', 'touchmove'].forEach(e => addEventListener(e, free, { passive: true }));
    loop();
  }
  const free = () => { st.auto = false; };   // the person scrolls: the tour stops placing the page
  function keys(e) {
    if (!el || e.altKey || e.ctrlKey || e.metaKey) return;
    const go = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (go && I >= 0) { e.preventDefault(); if (I + go >= 0) show(I + go); }
    else if (e.key === 'Tab') {   // the keyboard stays in the card
      const b = [...el.querySelectorAll('button')], a = document.activeElement, i = b.indexOf(a);
      if (e.shiftKey ? i <= 0 : i === b.length - 1) { e.preventDefault(); b[e.shiftKey ? b.length - 1 : 0].focus(); }
    }
    e.stopPropagation();   // the pages have their own keys (A to D, arrows)
  }
  function card(h, mid) {
    const c = el.querySelector('.tu-card'); el.classList.toggle('mid', !!mid); c.innerHTML = h;
    c.querySelectorAll('[data-tu]').forEach(b => b.onclick = () => { const a = b.dataset.tu; a === 'x' ? close() : a === 'end' ? finish() : show(+a); });
    const f = c.querySelector('.tu-go'); if (f) f.focus({ preventScroll: true });
  }
  function hello(at) {
    I = -1; st = { inert: st.inert }; el.querySelector('.tu-spot').hidden = true;
    card(`<h2 id="tu-t">${at ? 'Go on with the tour?' : 'See everything on the site'}</h2>
      <p id="tu-x">${at ? `You stopped at “${X.esc(L[at].t)}”, ${at + 1} of ${L.length}.` : `This tour opens each page and says what it is for: ${L.length} short stops, about 5 minutes.`}</p>
      <ul class="tu-l">${PARTS.map((p, i) => `<li>${X.esc(p)}<span>${L.filter(s => s.p === i).length}</span></li>`).join('')}</ul>
      <div class="tu-b"><button type="button" class="btn go tu-go" data-tu="${at}">${at ? 'Go on' : 'Start the tour'}</button>${at ? '<button type="button" class="btn" data-tu="0">Start again</button>' : ''}<button type="button" class="btn" data-tu="x">Later</button></div>`, true);
  }
  function show(i) {
    if (i >= L.length) return bye();
    const s = L[i], inPart = L.filter(x => x.p === s.p), k = inPart.indexOf(s);
    I = i; keep({ s: i });
    st = { inert: st.inert, auto: true, at: 0, y: -1 };
    card(`<header><p class="tu-k"><b>${PARTS[s.p]}</b><span>${i + 1} of ${L.length}</span></p><button type="button" class="tu-x" data-tu="x">Stop</button></header>
      <h2 id="tu-t">${X.esc(s.t)}</h2><p id="tu-x" aria-live="polite">${X.esc(s.x)}</p>
      <nav class="tu-s" aria-label="Parts of the tour">${PARTS.map((p, j) => { const f = L.findIndex(x => x.p === j), w = j < s.p ? 100 : j > s.p ? 0 : Math.round(100 * (k + 1) / inPart.length); return `<button type="button" data-tu="${f}" title="${X.esc(p)}" aria-label="Go to: ${X.esc(p)}"${j === s.p ? ' aria-current="step"' : ''}><i style="width:${w}%"></i></button>`; }).join('')}</nav>
      <div class="tu-b">${i ? `<button type="button" class="btn" data-tu="${i - 1}">Back</button>` : ''}<button type="button" class="btn go tu-go" data-tu="${i + 1}">${i + 1 < L.length ? 'Next' : 'Finish'}</button></div>`);
    el.classList.toggle('up', s.on[0] === '#tabbar');
    X.demo(s.q || 0);
    if (location.hash !== s.h) { mine = s.h; location.replace(s.h); } else if (s.q) X.route();
  }
  function bye() {
    I = L.length; st = { inert: st.inert }; el.querySelector('.tu-spot').hidden = true; el.classList.remove('up');
    keep({ d: 1, s: 0 }); X.save(); X.demo(0); leave('#/');
    card(`<h2 id="tu-t">You have seen everything</h2><p id="tu-x">To see the tour again, open Tools, then “Tour of the site”. Good luck with your exams!</p>
      <div class="tu-b"><button type="button" class="btn go tu-go" data-tu="end">Start working</button><button type="button" class="btn" data-tu="${L.length - 1}">Back</button></div>`, true);
  }
  // some pages go on by themselves to the next exam: #/quick opens #/quick/anat3
  const there = h => location.hash === h || h !== '#/' && location.hash.startsWith(h + '/');
  const leave = h => { if (location.hash !== h) { mine = h; location.replace(h); } };

  /* ---------- the light: follows what is explained, also when the page is still loading or is scrolled ---------- */
  const seen = q => [...document.querySelectorAll(q)].filter(x => x.offsetWidth && x.offsetHeight && getComputedStyle(x).visibility !== 'hidden');
  function box(s) {
    for (const q of s.on) {
      const l = seen(q); if (!l.length) continue;
      // a list of things of the same kind: the first ones are enough
      const r = l.slice(0, q.includes(',') ? 2 : 1).map(x => x.getBoundingClientRect());
      return { l: Math.min(...r.map(x => x.left)), t: Math.min(...r.map(x => x.top)), r: Math.max(...r.map(x => x.right)), b: Math.max(...r.map(x => x.bottom)) };
    }
    return null;
  }
  function loop() {
    raf = requestAnimationFrame(loop);
    const s = L[I], sp = el.querySelector('.tu-spot'); if (!s) return;
    const b = there(s.h) && !$('#app .splash') ? box(s) : null; if (sp.hidden !== !b) sp.hidden = !b; if (!b) { st.at = 0; return; }
    const top = s.fix ? 0 : ($('#top') || {}).offsetHeight || 0, cr = el.querySelector('.tu-card').getBoundingClientRect(), end = cr.top;
    st.at = st.at || performance.now();
    if (st.auto && !s.fix && performance.now() - st.at < 1800) {   // the pictures above may still come: placed again for a moment
      const room = end - top, h = b.b - b.t, y = Math.max(0, Math.round(scrollY + b.t - top - Math.max(21, (room - h) / 2)));
      if (Math.abs(y - scrollY) > 2 && y !== st.y) { st.y = y; scrollTo({ top: y, behavior: 'instant' }); return; }
    }
    const G = 8, x0 = Math.max(3, b.l - G), x1 = Math.min(innerWidth - 3, b.r + G), y0 = Math.max(top + 3, b.t - G), y1 = Math.min(b.t > end || x1 < cr.left || x0 > cr.right ? innerHeight - 3 : end - 8, b.b + G);
    const css = `left:${x0}px;top:${y0}px;width:${Math.max(0, x1 - x0)}px;height:${Math.max(0, y1 - y0)}px`;
    if (st.css !== css) { st.css = css; sp.style.cssText = css; }
  }

  /* ---------- open, close, once for each person ---------- */
  const rec = () => { const r = X.S().tour; return r && r.v === V ? r : { v: V, s: 0, n: 0, day: '' }; };
  function keep(o) { X.S().tour = Object.assign({}, rec(), o, { t: Date.now() }); X.keep(); }
  function open() {
    if (el) return;
    L = stops(); from = /^#\/(tour|q)\b/.test(location.hash) || !location.hash ? '#/' : location.hash;
    st = {}; frame();
    const r = rec(); hello(!r.d && r.s > 0 && r.s < L.length ? r.s : 0);
  }
  function shut() {
    cancelAnimationFrame(raf); removeEventListener('keydown', keys, true); ['wheel', 'touchmove'].forEach(e => removeEventListener(e, free));
    (st.inert || []).forEach(c => { c.inert = false; });
    el.remove(); el = null; I = -1; off = true; document.body.classList.remove('tu-on'); X.demo(0); X.save();
  }
  function close(stay) {
    const h = I >= L.length ? '#/' : from, was = I; shut();
    if (!stay) { if (location.hash !== h) location.replace(h); else if (was >= 0) X.route(); }
    X.toast('The tour stays in Tools.');
  }
  function finish() { shut(); X.route(); }
  addEventListener('hashchange', () => { if (!el) return; if (location.hash === mine) { mine = null; return; } if (I >= 0 && there(I < L.length ? L[I].h : '#/')) return; if (I < 0) { from = location.hash; return; } close(true); });
  // called after each page is drawn (app.js): opens the tour once for each person, never on a question, a duel or a page of the owner.
  // The tests drive the site with a robot browser: the tour stays closed there, except in tests/tour.js.
  function maybe(a) {
    if (off || el || !X || /^(q|duel|tour|desk|online|people|reports)$/.test(a || '') || !X.ready() || navigator.webdriver && !window.EFM2_TOUR_ON) return;
    const r = rec(), day = X.dayKey(Date.now()); if (r.d || r.day === day || (r.n || 0) >= DAYS) return;
    keep({ day, n: (r.n || 0) + 1 }); X.save(); open();
  }
  // two devices: finished on one is finished on both; otherwise the one used last
  const merge = (a, b) => { if (!b || typeof b !== 'object') return a; if (!a) return b; if (a.v !== b.v) return a.v > b.v ? a : b; if (!a.d !== !b.d) return a.d ? a : b; return (b.t || 0) > (a.t || 0) ? b : a; };
  return { init(x) { X = x; }, open, maybe, merge, on: () => !!el, _t: { stops: () => stops(), show, at: () => I } };
})();
