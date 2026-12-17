# QCM Médecine — Midterm (S3 UM6SS)

Midterm MCQ trainer: NeuroAnat & ENT, Vital Functions, and Renal & Bioenergetics.

## EFM2 revision site (final exams, January 2027)

Open the site: https://coquerojo.github.io/qcm-medecine-midterm/efm2/ (the old pages of this repo redirect there).

`efm2/` is one static site (GitHub Pages, no server) for the six EFM2 modules of Semester 3:

- **Questions**: the professors' MCQs (past papers, class tests, the prof's bank, shared sets), each with exactly 4 options and 1 to 3 right ones; AI questions in the prof's style, clinical cases and the Biochemistry TD cases. Practice mode (correction after each question) and exam mode (timed; the button gives the real number of questions). Scoring in points: all the right options and no wrong one = 1, one right option missing and no wrong one = ½, otherwise 0. The number of right options is never shown.
- **Course summaries** chapter by chapter (Understand, Video, Slides, Exam radar, Summary with recall mode, Flashcards, Test), with the prof's PDF and slides; previous / next chapter links.
- **Revision tools**: Today's plan, daily goal and streak, flashcards with review dates (plus my own cards), My favourites (starred questions, chapters and cards), Most asked chapters, Progress (memory that fades, revision time, exam history), formulas and normal values for Biochemistry and Physiology 2 (printable), works offline once visited (service worker).
- **Account**: Google sign-in (Firebase Auth); progress saved in Firestore at `progress/<uid>` as one JSON text (field `J`, because Firestore refuses arrays inside arrays) and merged with the copy on each device.

Files: `efm2/index.html`, `efm2/app.js`, `efm2/style.css`; questions in `efm2/data/<module>.js` (prof questions, loaded with the page) and `efm2/data/ai-<module>.js`, `td-bioc.js` (loaded only when the module is opened); summaries in `efm2/sum/`; slides in `efm2/slides/`; videos in `efm2/videos.js`; formulas sheet in `efm2/sheets.js` (`python3 build/sheets/build.py` from `efm2/`, checked against the summaries). How each file is built: `efm2/build/README.md`.

Rules for every change: bump the single version `?v=` / `window.EFM2_V` everywhere in `efm2/index.html`; check a CSS class name is not already used in `efm2/sum/*.js`; keep questions at 4 options; interface in English.

Tests: start `python3 -m http.server 8765` at the repo root, then run each `node efm2/build/tests/<name>.js /tmp/shots` (Playwright, sign-in faked; phones, iPad and PC).

## NeuroAnat & ENT

134 real exam MCQs from Prof. Fliyou (Neuroanatomy) and Pr Hajjij (ENT), each answer checked against the course handbook, with the original question and the handbook page framed in green.

Open the site: https://coquerojo.github.io/neuroanat-ent-qcm-goat/

## Renal & Bioenergetics

37 real MCQs from Pr Dinh-Xuan on lectures 1–3 (plus the 2 lecture-4 questions from the 2025-26 midterm), shuffled, with corrections: `renal-bio/index.html`.
