/* EFM2 · the tools, where everybody sees them (SAM, 25 Dec 2026: "not everybody sees the tools, nobody goes and looks for them").
   dock() = the row of the home page, view() = the page #/tools: every tool with a small picture of what it does, one sentence,
   and what is new on the site. The names and the icons stay in PAGES (app.js); a tool without a picture here shows its icon.
   news() = "What's new", the short list of the home page (SAM, 28 Dec 2026: "people never know what is new").
   Something new on the site: one line on top of NEWS, with a short title if everybody should see it; a new tool: its `new` date in T too. */
window.EFM2TOOLS = (() => {
  let X = null;
  const KEY = 'efm2-tools', $ = s => document.querySelector(s), many = (n, w) => n.toLocaleString('en') + ' ' + w + (n > 1 ? 's' : '');

  /* ---------- the pictures: 120 × 84, colours in tools.css so that they follow the dark mode ---------- */
  const svg = t => `<svg viewBox="0 0 120 84" aria-hidden="true" focusable="false">${t}</svg>`;
  const img = (f, t) => `<img src="img/tl/${f}.webp?v=${encodeURIComponent(window.EFM2_V || '')}" alt="" width="360" height="252" decoding="async">${svg(t)}`;
  const r = (c, x, y, w, h, q) => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${q === undefined ? 3 : q}"/>`;
  const tick = (x, y) => `<path class="tw" d="M${x - 5} ${y}l3.6 3.8 6.8-7.6"/>`, cross = (x, y) => `<path class="tw" d="M${x - 4} ${y - 4}l8 8m0-8l-8 8"/>`;
  const PIC = {
    videos: () => img('videos', '<circle class="y" cx="60" cy="42" r="17"/><path class="onY" d="M55 33.5v17l14-8.5z"/>'),
    lab: () => img('lab', ''),
    photos: () => img('photos', '<ellipse class="ry" cx="33" cy="44" rx="23" ry="27"/>'),
    quick: () => svg(r('t', 12, 12, 96, 7, 3.5) + r('y', 12, 12, 62, 7, 3.5) + r('w', 12, 29, 45, 19, 6) + r('k', 63, 29, 45, 19, 6) + r('w', 12, 54, 45, 19, 6) + r('w', 63, 54, 45, 19, 6) + r('t', 20, 36.5, 26, 4, 2) + r('t', 20, 61.5, 21, 4, 2) + r('t', 71, 61.5, 28, 4, 2) + tick(85.5, 38.5)),
    final: () => svg(r('w', 14, 10, 50, 64, 6) + [21, 36, 51].map((y, i) => r(i ? 't' : 'p', 22, y, 9, 9, 2.5) + r('t', 36, y + 2.5, i === 1 ? 16 : 20, 4, 2)).join('') + '<circle class="wt" cx="85" cy="42" r="21"/><path class="pt" d="M85 21a21 21 0 1 1-20.3 26.4"/><text class="tx" x="85" y="47.5">60</text>'),
    mock: () => svg(r('w', 30, 8, 60, 68, 6) + [18, 33, 48].map(y => r('y', 38, y, 9, 9, 2.5) + r('t', 53, y + 2.5, 28, 4, 2)).join('') + '<circle class="k" cx="86" cy="62" r="13"/>' + tick(86, 62)),
    weak: () => svg('<path class="tt" d="M20 60C42 60 42 44 60 44S78 24 100 24"/><circle class="b" cx="20" cy="60" r="11"/><circle class="k" cx="60" cy="44" r="11"/><circle class="k" cx="100" cy="24" r="11"/>' + cross(20, 60) + tick(60, 44) + tick(100, 24)),
    patient: () => svg('<path class="p" d="M10 76c0-17 10-25 24-25s24 8 24 25z"/><circle class="s" cx="34" cy="35" r="14"/><path class="p" d="M19.5 33c0-11 6.5-16 14.5-16s14.5 5 14.5 16c-6-1-9-4-11-7-4 4-11 6.5-18 7z"/><path class="w" d="M62 12h42a7 7 0 0 1 7 7v22a7 7 0 0 1-7 7H70l-11 8 3-10a7 7 0 0 1-6-5V19a7 7 0 0 1 6-7z"/>' + r('t', 65, 21, 36, 4, 2) + r('t', 65, 29, 30, 4, 2) + r('t', 65, 37, 18, 4, 2)),
    mix: () => svg(r('w', 10, 11, 47, 62, 6) + r('w', 63, 11, 47, 62, 6) + '<path class="p" d="M16 11h35a6 6 0 0 1 6 6v8H10v-8a6 6 0 0 1 6-6z"/><path class="y" d="M69 11h35a6 6 0 0 1 6 6v8H63v-8a6 6 0 0 1 6-6z"/>' + [34, 47, 60].map((y, i) => r('t', 17, y, [26, 20, 28][i], 4, 2) + r('t', 77, y, [26, 22, 17][i], 4, 2)).join('') + '<circle class="i" cx="60" cy="49" r="12"/><path class="tc" d="M54.5 46.3h11m-11 5.4h11m-2.5-9.2l-6 13"/>'),
    duel: () => svg(r('p', 26, 40, 30, 34, 5) + r('y', 64, 50, 30, 24, 5) + '<circle class="p" cx="41" cy="22" r="11"/><circle class="y" cx="79" cy="32" r="11"/><text class="onP" x="41" y="62">17</text><text class="onY" x="79" y="67">14</text>'),
    guide: () => svg(r('w', 12, 11, 96, 62, 6) + r('p', 21, 21, 40, 11, 3) + r('y', 63, 21, 18, 11, 3) + r('k', 83, 21, 16, 11, 3) + [[41, 60], [51, 44], [61, 27]].map(([y, w]) => r('t', 21, y, 13, 5, 2.5) + r('p', 39, y, w, 5, 2.5)).join('')),
    signs: () => svg(r('w', 12, 11, 96, 62, 6) + r('y', 21, 22, 58, 11, 4) + r('t', 21, 41, 70, 4, 2) + r('t', 21, 50, 46, 4, 2) + r('t', 21, 59, 60, 4, 2)),
    traps: () => svg(r('w', 12, 11, 96, 62, 6) + r('t', 21, 21, 62, 5, 2.5) + r('y', 21, 32, 56, 19, 5) + '<text class="onY tr" x="49" y="45.5">EXCEPT</text>' + r('t', 82, 39, 17, 5, 2.5) + r('t', 21, 58, 48, 5, 2.5)),
    radar: () => svg([[88, 'y'], [66, 'p'], [47, 'p'], [30, 'p']].map(([w, c], i) => r(c, 16, 13 + i * 16, w, 10, 3)).join('')),
    eve: () => svg('<circle class="y" cx="60" cy="38" r="16"/><path class="yt" d="M60 9v6M36 38h-6m60 0h-6M41 19l4 4m34-4l-4 4"/>' + r('w', 24, 40, 72, 50, 6) + r('t', 34, 50, 40, 4, 2) + r('t', 34, 59, 52, 4, 2) + r('t', 34, 68, 32, 4, 2)),
    cards: () => svg(`<g transform="rotate(-9 60 42)">${r('p', 25, 20, 62, 44, 6)}</g><g transform="rotate(5 60 42)">${r('w', 30, 20, 62, 44, 6)}${r('t', 41, 34, 40, 4, 2)}${r('t', 46, 44, 30, 4, 2)}</g>`),
    need: () => svg('<path class="wt" d="M26 64a34 34 0 0 1 68 0"/><path class="pt" d="M26 64a34 34 0 0 1 48.5-30.8"/><text class="tx" x="60" y="64">22</text><text class="sm tx" x="60" y="77">out of 50</text>'),
    fav: () => svg('<path class="y" d="M60 10l9.7 19.7 21.7 3.2-15.7 15.3 3.7 21.6L60 59.6 40.6 69.8l3.7-21.6L28.6 32.9l21.7-3.2z"/>'),
    tour: () => svg('<path class="tt" d="M18 62C34 62 34 34 52 34s16 24 34 24"/><circle class="p" cx="18" cy="62" r="8"/><circle class="p" cx="52" cy="34" r="8"/><path class="y" d="M92 20a14 14 0 0 1 14 14c0 10-14 26-14 26S78 44 78 34a14 14 0 0 1 14-14z"/><circle class="w" cx="92" cy="34" r="5"/>'),
    dates: () => svg(r('w', 30, 12, 60, 62, 7) + '<path class="b" d="M37 12h46a7 7 0 0 1 7 7v9H30v-9a7 7 0 0 1 7-7z"/><text x="60" y="58">4</text><text class="sm" x="60" y="69">January</text>')
  };

  /* ---------- the tools: [group, one sentence, the day it came on the site, a count] ---------- */
  const names = f => { const l = X.MODS.filter(mm => X.DATA[mm.id] && f(mm.id)); return l.length === X.MODS.length ? 'All the modules' : l.map(mm => mm.title).join(', '); };
  const all = f => X.MODS.reduce((t, mm) => t + (X.DATA[mm.id] ? f(mm.id) : 0), 0);
  const T = {
    quick: ['do', 'One right answer out of four, a few seconds each.', '2026-12-24', () => many(all(X.quick), 'question')],
    final: ['do', '50 questions in 60 minutes, like the real exam.', '2026-12-21', () => ''],
    mock: ['do', 'The papers sent on Evalbox, with their correction.', '2026-12-28', () => many(all(X.mocks), 'paper') + ', ' + names(m => X.mocks(m))],
    weak: ['do', 'What you missed comes back until you know it.', '2026-12-24', () => { const n = X.weak().all; return n ? n + ' to correct' : ''; }],
    patient: ['do', 'Question, examine, find the diagnosis.', '2026-12-22', () => { const n = X.patients(), d = Object.keys(X.S().vp || {}).length; return (d ? `${d} of ${n} seen` : many(n, 'patient')) + ', ' + X.modMeta('sem1').title; }],
    duel: ['do', 'The same 20 questions for you and a friend.', '2026-12-22', () => ''],
    cards: ['do', 'The flashcards to see again today.', '', () => { const n = X.due(); return n ? many(n, 'card') : 'none today'; }],
    videos: ['see', 'One short lesson for each big chapter.', '2026-12-25', () => many(all(X.clips), 'video') + ', ' + names(m => X.clips(m))],
    lab: ['see', 'Put the names back on the figures.', '2026-12-21', () => { const s = X.lab('anat3'); return (s.done ? `${s.done} of ${s.n} done` : many(s.n, 'diagram')) + ', ' + X.modMeta('anat3').title; }],
    photos: ['see', 'Real photos, X-rays and ECGs to describe.', '2026-12-21', () => X.modMeta('sem1').title],
    mix: ['see', 'What looks alike, side by side in small tables.', '2026-12-22', () => many(all(X.mix), 'table')],
    guide: ['exam', 'What comes in each exam, on one sheet.', '2026-12-28', () => 'The six exams'],
    signs: ['exam', 'The signs that give each disease away.', '2026-12-25', () => many(all(X.signs), 'sign') + ', ' + names(m => X.signs(m))],
    traps: ['exam', 'How each professor writes the questions.', '2026-12-25', () => ''],
    radar: ['exam', 'The chapters that come back most often.', '', () => ''],
    eve: ['exam', 'What to read just before the exam.', '2026-12-21', () => ''],
    need: ['exam', 'The right answers you need, from your midterm mark.', '2027-01-02', () => 'The six exams'],
    fav: ['exam', 'The questions, chapters and cards you starred.', '', () => { const n = X.favs(); return n ? n + ' starred' : ''; }],
    dates: ['exam', 'The six exams and what each one covers.', '', () => ''],
    tour: ['see', 'Every page opened and explained.', '2026-12-29', () => 'About 5 minutes']
  };
  const GROUPS = [['do', 'Train'], ['see', 'Look and understand'], ['exam', 'Get ready for the exam']];
  // the row of the home page, in this order
  const SHORT = { final: 'Final exam', weak: 'Weak points', patient: 'Patient', lab: 'Diagrams', photos: 'Pictures', duel: 'Duel' };   // one line under each drawing
  const DOCK = ['videos', 'signs', 'quick', 'final', 'weak', 'patient', 'lab', 'photos', 'mix', 'duel'];

  /* ---------- what is new on the site, the latest first: [day, address, what, short title] ----------
     A line with a short title (55 characters at most) also shows on the home page: only for what changes the way people work, not for a correction. */
  const NEWS = [
    ['2027-01-02', '#/need', 'The mark I need: type your midterm marks and see, for each module, the mark to get at the final, the right answers it takes out of 50 and the questions you can miss. Pick the module mark you want, from 10 to 18. It follows the rules of the year: an average of 10 in the module, and never under 7 in a submodule, or it is the resit. On the page of a module, move the parts of the exam to see how a strong one makes up for a weak one. It replaces the predicted marks', 'The mark I need: how many right answers to pass'],
    ['2027-01-02', '#/s3', 'The same site, much better looking. Every button is where it was. Each title is now a photo from edge to edge, and every module, part, tool and chapter has its own picture: 185 for the chapters. Stronger contrast, real gradients, and still three colours', 'More beautiful: a picture on every chapter'],
    ['2027-01-02', '#/s3', 'A new look for the whole site. Each page opens on its title with a photo. Three colours only: night blue, blue, and gold for what matters. Buttons fit on one line, nothing slides sideways, and nothing moves by itself. With the Tab key, a gold ring shows where you are. When a box is filled in wrongly, the site says what is wrong and what to write', 'A new look: a photo on each page, three colours'],
    ['2027-01-02', '#/s3/anat3', 'Pictures of the questions: when the paper, the class quiz or the TD had a picture, it now shows with the question, before you answer. 24 questions get theirs back (larynx, pharynx, orbit, strabismus, neck, hands, graphs), and 2 questions on the graph of the action potential are new in Neurophysiology', 'Pictures are back in 24 questions'],
    ['2027-01-02', '#/mock/hist', 'Mock exam of History and Art of Medicine: the 25 questions sent on Evalbox, two with a photo, and a correction that gave 20 out of 20. They are the first real questions found on Medical Art. 42 new questions are written like them, 9 with a face to recognise, and the final exams, the Exam guide and the traps of the module now count this mock', 'Mock exams: History and Art, 25 questions, 20/20'],
    ['2027-01-02', '#/videos/sem1', 'New videos in Semiology 1 (27) and Clinical Biochemistry (10), one for each big chapter, 3 to 5 minutes each. Watch them here, in the chapter, or on our YouTube channel, which is now called Happy Organs', 'New videos: Semiology 1 and Clinical Biochemistry'],
    ['2027-01-01', '#/s3/bioc/bc/exam', 'The questions that come back stand out: ×3, ×4, ×8 on top of each question says in how many papers it was asked, with the same words or with others. From 6 papers the question is in gold. In Clinical Biochemistry, a yellow button starts the questions that come back the most', 'Biochemistry: ×8 on the questions that come back most'],
    ['2027-01-01', '#/s3/bioc/bc', 'Clinical Biochemistry: 256 real questions of the older finals and resits (2016 to 2022), put into English with 4 options and checked on the slides. Each correction says if the key is the official one. The 4 final exams are drawn again with them', 'Clinical Biochemistry: 256 questions of older finals'],
    ['2027-01-01', '#/mock/anat3', 'Mock exams, one part at a time: only neuroanatomy, only ENT, only maxillofacial and eye, and the same in every module, with a mark for each part'],
    ['2027-01-01', '#/s3/phy2/ren', 'Physiology 2, glucose in the kidney: the question asked three times by the professor now explains each option and opens the right slide (SGLT)'],
    ['2027-01-01', '#/mock/bioc', 'Mock exam of Clinical Biochemistry: the 25 questions sent on Evalbox, with a correction that gave 20 out of 20. These questions and 20 new ones written like them are in the final exams, and the Exam guide and the traps of Clinical Biochemistry now count this mock', 'Mock exams: Clinical Biochemistry, 25 questions, 20/20'],
    ['2026-12-31', '#/final/anat3', 'Anatomy 3: the external carotid artery is not on the final. It is out of the final exams, the morning sheet, the Exam guide and the calendar. The final exams still have 50 questions, 8 of them maxillofacial and 7 on the eye. The chapter and its questions stay on the site', 'Anatomy 3: the external carotid is not on the final'],
    ['2026-12-31', '#/mock/sem1', 'Mock exam of Semiology 1: the 28 questions sent on Evalbox, with a correction that gave 20 out of 20. These questions and 17 new ones written like them are in the final exams, and the Exam guide and the traps of Semiology 1 now count this mock', 'Mock exams: Semiology 1, 28 questions, 20/20'],
    ['2026-12-31', '#/videos', 'New, more detailed videos in Anatomy 3, Vital Functions, First Aid and Physiology 2. They come from our YouTube channel, Happy Organs: watch them here, in the chapter, or on YouTube. They replace the old ones. Physiology 2 is complete: Neurophysiology is there chapter by chapter, and one video covers the whole muscle course with the myotatic reflex', 'New videos, from our YouTube channel'],
    ['2026-12-30', '#/s3/phy2/mus/summary/M7', 'New chapter in Physiology 2, Muscle: the myotatic reflex and the muscle spindle, the lecture Pr Covasa had forgotten to send. Summary, the 57 slides, flashcards, key signs, tables not to mix up, Quick fire and 56 questions, among them questions 23 and 24 of the mock exam. The 4 final exams of Physiology 2 now include it', 'Physiology 2, new chapter: the myotatic reflex'],
    ['2026-12-30', '#/mock/phy2', 'Mock exam of Physiology 2: the 25 questions sent on Evalbox, with the official key. Careful with questions 9, 12 and 16: the correction explains the trap. New questions on the eye, the ear, balance, muscle and reflexes in the final exams. Lipids: glycerol alone is not counted as a lipid by the professor, corrected everywhere', 'Mock exams: Physiology 2, 25 questions, official key'],
    ['2026-12-30', '#/s3', 'The options of every question change places each time you see it: practice, exams, finals, mock exams, weak points and mini-quizzes. Never the same order twice in a row, so you learn the answer and not its letter. In a duel, both players get the same order', 'QCM: the options change places every time'],
    ['2026-12-29', '#/mock/vf', 'Mock exam of Vital Functions & First Aid: the correction now gives full marks on Evalbox. Two answers changed (13 and 22). In questions 1, 13 and 22 the mock does not say the same as the lecture: the correction gives both'],
    ['2026-12-29', '#/tour', 'Tour of the site: it opens each page and says what it is for, from the home page to the exam tools. It shows once for each person; start it again here at any time. The site also refreshes by itself when a new version is out', 'Tour of the site: everything there is, explained'],
    ['2026-12-29', '#/s3/phy2/bio', 'Mistakes you reported: checked again with the lectures. Coenzymes (NAD⁺ keeps one proton, FAD two) and eye muscles have a clearer explanation, and the eye question opens the slides with the drawing'],
    ['2026-12-29', '#/final/vf', 'Vital Functions & First Aid, 4 new final exams: the questions of the mock exam are in them, with more on endocrine, kidney, liver and immunity, a little less on the brain, the heart and the lungs, and more questions with two right options. 35 new questions copied from the real ones'],
    ['2026-12-29', '#/mock/vf', 'Mock exam of Vital Functions & First Aid: the 25 questions sent on Evalbox, with the correction and the slide of each answer. The correction gives full marks on Evalbox', 'Mock exams: the Vital Functions & First Aid paper'],
    ['2026-12-29', '#/s3/anat3/mx', 'Anatomy 3, the eye muscles: "elevation of the eye in adduction" now explains each option, and why the pair superior rectus + inferior oblique is not there. 8 other corrections of the maxillofacial questions are clearer'],
    ['2026-12-28', '#/final/bioc', 'Clinical Biochemistry, new final exams: like the two latest papers of Pr Kamal, about 3 questions out of 4 have two right options and none has three. The questions with three stay in the chapters. 24 new questions copied from real ones'],
    ['2026-12-28', '#/guide', 'Exam guide: one sheet for each exam. The number of questions in each part, how many right options each professor puts, what the questions are about (place, shape, function, patient case...), and the chapters and subjects asked the most. The mock exam of Anatomy 3 is counted', 'Exam guide: what comes in each exam, and how'],
    ['2026-12-28', '#/traps/anat3', 'The professor\'s traps, Anatomy 3: the 30 questions of the mock exam now count in the numbers and in the topics that come back'],
    ['2026-12-28', '#/s3/anat3/neuro/summary/N4', 'Sharper pictures: every course slide is twice as large, and 253 pictures of the summaries were made again from the lectures', 'Sharper course slides and pictures'],
    ['2026-12-28', '#/final', 'Exams like the real Evalbox: all the questions are now in one long list, with one clock. You can change any answer until you submit. Final exams, mock exams, timed exams and duels', 'Exams: all the questions in one list, like Evalbox'],
    ['2026-12-28', '#/traps/bioc', 'Insulin: "it is a hypoglycemic hormone" is false because it is THE ONLY one. The question of the Final 2025-26 now explains this trap'],
    ['2026-12-28', '#/final', 'Final exams checked again: only the chapters of the exam, in the 24 papers and in every new one. The questions of former professors no longer come in them'],
    ['2026-12-28', '#/final/bioc', 'Clinical Biochemistry: 64 questions come back from one paper to another in other words. The correction now shows the other versions, and the 4 final exams never ask the same one twice'],
    ['2026-12-28', '#/final/hist', 'History & Art of Medicine, new final exams: the real midterm questions of Pr Fourtassi and close copies of them. No real Art paper was found, so those questions copy the form of the History ones. 205 new questions'],
    ['2026-12-28', '#/final/bioc', 'Clinical Biochemistry, new final exams: only real questions of Pr Kamal and close copies of them. 88 new questions'],
    ['2026-12-28', '#/final/sem1', 'Semiology 1, new final exams: only real questions of the profs and close copies of them, with the same number of right answers. 210 new questions'],
    ['2026-12-28', '#/final/phy2', 'Physiology 2, new final exams: the real questions of Pr Dinh-Xuan and Pr Covasa, and close copies of them. 206 new questions'],
    ['2026-12-28', '#/final/vf', 'Vital Functions & First Aid, new final exams: the real questions of Pr Haoudar and close copies of them. 186 new questions'],
    ['2026-12-28', '#/final/anat3', 'Anatomy 3, new final exams: almost only real questions of the profs with a sure correction, the mock included, and close copies of them. 184 new questions'],
    ['2026-12-28', '#/traps/bioc', "Biochem MCQs set: confirmed as the prof's own questions. The three neuro tests, whose author nobody knows, are now marked 'author not confirmed'"],
    ['2026-12-28', '#/mock/anat3', 'Mock exams: a new section in every module for the papers sent on Evalbox, with the official correction. Anatomy 3 first, 30 questions', 'Mock exams: the Anatomy 3 paper, with its correction'],
    ['2026-12-28', '#/final', 'The final exams have the real number of questions per part, for example 25 on neuroanatomy, 10 on ENT, 8 on maxillofacial and 7 on the eye. New papers everywhere except in Biochemistry', 'Final exams: 1,000 new questions close to the real ones'],
    ['2026-12-27', '#/s3/sem1/car/summary/C1', 'The pictures of all the summaries redone: same frame, labels of the same size, neat rows, and a tap opens them full screen', 'Summaries: clearer pictures, full screen on a tap'],
    ['2026-12-27', '#/s3/bioc/bc/practice', 'Choose how many questions you do: 10, 20, 30, 50 or all, on the AI, prof, case and TD pages, with the answer after each question', 'Choose how many questions you do: 10, 20, 30, 50 or all'],
    ['2026-12-27', '#/s3/bioc/bc/summary', 'Lighter Clinical Biochemistry: what is greyed out on the slides (liver, calcium, water and salts) is out of the summaries, the values and the AI questions, except what already came in a paper or a tutorial'],
    ['2026-12-26', '#/pass/hist/his', '210 more questions for History and Art of Medicine, one right answer each, like Pr Fourtassi'],
    ['2026-12-26', '#/pass/bioc/bc', '223 more questions for Clinical Biochemistry, on the eleven chapters of the final, written like Pr Kamal'],
    ['2026-12-26', '#/pass/sem1/end', '333 more questions for Semiology 1: endocrine, written like Pr Hristov, and digestive, written like Pr Khannoussi, Pr Bahlaoui and Pr Taiymi'],
    ['2026-12-26', '#/pass/sem1/car', '194 more questions for Semiology 1: respiratory, written like Pr Zaghba, and cardiovascular, written like Pr Dinh-Xuan'],
    ['2026-12-26', '#/pass/phy2/neu', '309 more questions for Physiology 2: neurophysiology and muscle, one right answer each, like Pr Covasa'],
    ['2026-12-26', '#/pass/phy2/ren', '264 more questions for Physiology 2: renal physiology and bioenergetics, written like Pr Dinh-Xuan writes'],
    ['2026-12-26', '#/pass/vf/vf', '242 more questions for Vital Functions (digestive, endocrine, renal) and First Aid'],
    ['2026-12-26', '#/pass/anat3/neuro', 'New questions at every pass: never the same ones twice, the missed ones come back. Anatomy 3 first: 463 more questions, written like each professor writes', 'New questions at every pass, never the same ones twice'],
    ['2026-12-26', '#/videos', 'New long videos in every module: 121 videos, one per chapter of the final, about 4 to 5 minutes each, with true or false questions at the end', '121 long videos, one for each chapter of the final'],
    ['2026-12-25', '#/s3/sem1/end', 'Endocrine Semiology: thyroid, parathyroid, adrenal and diabetes are marked Priority (from the class delegate), with 31 new questions and new final exams'],
    ['2026-12-25', '#/s3/anat3', 'A new look for the whole site. At the top of each module, a trace that lights up as you advance'],
    ['2026-12-25', '#/s3', '28 more real questions in Digestive and Endocrine Semiology, 20 of them from the final 2025, and new final exams of Semiology'],
    ['2026-12-25', '#/signs', 'Key signs in every module: what makes you recognise each disease, structure or idea at once, to know by heart, with a quiz'],
    ['2026-12-25', '#/sheet/bioc', 'Values to remember: the few numbers that count, in Clinical Biochemistry and Physiology 2'],
    ['2026-12-25', '#/s3', 'A hint before the answer, and a "Why?" to say out loud after it, on the questions'],
    ['2026-12-25', '#/traps', "The professor's traps: how each professor asks, with real questions"],
    ['2026-12-25', '#/s3', 'Essentials: a button in each course summary that keeps only the lines that come up in the exam'],
    ['2026-12-25', '#/s3', '25 real questions of the midterm 2025-26: History of Medicine and Endocrine Semiology'],
    ['2026-12-25', '#/quick', 'Report a mistake: a button on every question, to say what is wrong in it'],
    ['2026-12-25', '#/final', 'Final exam training: the questions are balanced between all the chapters of the exam'],
    ['2026-12-25', '#/s3/bioc', 'Clinical Biochemistry: the four chapters that are not on the final are marked and left out of the training'],
    ['2026-12-24', '#/s3/vf/vf', 'Vital Functions: a new chapter, Immune system'],
    ['2026-12-24', '#/quick', 'Quick fire: fast questions on every chapter'],
    ['2026-12-24', '#/weak', 'My weak points: what you missed comes back'],
    ['2026-12-22', '#/patient', 'Virtual patient: 52 cases of Semiology 1'],
    ['2026-12-22', '#/duel', 'Duel with a friend'],
    ['2026-12-22', '#/mix', "Don't mix up: tables of look-alikes for each chapter"],
    ['2026-12-21', '#/lab', 'Label the diagrams of Anatomy 3'],
    ['2026-12-21', '#/photos', 'Describe the picture: real photos in Semiology 1'],
    ['2026-12-21', '#/final', 'Final exam training for every module'],
    ['2026-12-21', '#/eve', 'The morning sheet']
  ];

  /* ---------- "New": a tool of the last 3 days, until it is opened on this device ---------- */
  const seen = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const at = d => Date.parse(d + 'T00:00:00+01:00');
  const isNew = (id, s) => { const d = T[id] && T[id][2]; return !!d && !s[id] && Date.now() - at(d) < 3 * 864e5; };
  function opened(id) { const s = seen(); if (!T[id] || s[id]) return; s[id] = 1; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { } }

  const list = () => X.pages.map(([h, k, t]) => ({ id: h.slice(2), h, k, t }));
  const pic = p => `<span class="tl-m">${PIC[p.id] ? PIC[p.id]() : X.ic(p.k)}</span>`;
  const badge = (p, s) => isNew(p.id, s) ? '<em class="tl-n">New</em>' : '';
  function dock() {
    const l = list(), s = seen();
    return `<section class="tl-dock" aria-labelledby="tldh"><header><h2 id="tldh">Tools</h2><a href="#/tools">See all ${l.length}</a></header>
      <div class="tl-row">${DOCK.map(id => l.find(p => p.id === id)).filter(Boolean).map(p => `<a href="${p.h}"${T[p.id] ? ` title="${X.esc(T[p.id][1])}"` : ''}>${pic(p)}<b>${X.esc(SHORT[p.id] || p.t)}</b>${badge(p, s)}</a>`).join('')}</div></section>`;
  }
  // the last news with a short title, of the last 7 days: four on a computer, three on a phone (tools.css)
  const today = d => d === X.dayKey(Date.now()) ? 'Today' : d === X.dayKey(Date.now() - 864e5) ? 'Yesterday' : X.fmtDM(at(d) + 432e5);
  function news() {
    const l = NEWS.filter(n => n[3] && Date.now() - at(n[0]) < 8 * 864e5).slice(0, 4);
    return l.length ? `<section class="tl-dock tl-hn" aria-labelledby="tlnh"><header><h2 id="tlnh">What's new</h2><a href="#/tools/new">See everything new</a></header>
      <ul>${l.map(([d, h, , t]) => `<li><a href="${h}"><b>${X.esc(t)}</b><time datetime="${d}">${today(d)}</time></a></li>`).join('')}</ul></section>` : '';
  }
  function view(part) {
    X.setNav('tools'); X.crumbs([['Tools', '#/tools']]);
    const l = list(), s = seen(), old = l.filter(p => !T[p.id]);
    const tile = p => { const t = T[p.id], n = t ? t[3]() : ''; return `<a class="tl-t" href="${p.h}">${pic(p)}<span class="tl-w"><b>${X.esc(p.t)}</b>${badge(p, s)}${t ? `<span>${X.esc(t[1])}</span>` : ''}${n ? `<small>${X.esc(n)}</small>` : ''}</span></a>`; };
    const line = ([d, h, t]) => `<li><time datetime="${d}">${X.fmtDM(at(d) + 432e5)}</time><a href="${h}">${X.esc(t)}</a></li>`;
    $('#app').innerHTML = `<div class="tlp"><header class="phead"><h1>Tools</h1><p>Everything to train with, beside the chapters.</p></header>
      <div class="tl-g">${GROUPS.map(([g, t], i) => `<section aria-labelledby="tl-${g}"><h2 id="tl-${g}">${t}</h2><div class="tl-l">${l.filter(p => T[p.id] && T[p.id][0] === g).concat(i ? [] : old).map(tile).join('')}</div></section>`).join('')}</div>
      <section class="tl-new" aria-labelledby="tl-new"><h2 id="tl-new">New on the site</h2><ul>${NEWS.slice(0, 10).map(line).join('')}</ul>
        <details><summary>Before that</summary><ul>${NEWS.slice(10).map(line).join('')}</ul></details></section></div>`;
    // #/tools/new, from the home page: straight to the news
    if (part === 'new') requestAnimationFrame(() => { const h = $('#tl-new'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); h.scrollIntoView(); } });
  }
  return { init(x) { X = x; }, dock, news, view, opened, _t: { T, NEWS, DOCK, PIC } };
})();
