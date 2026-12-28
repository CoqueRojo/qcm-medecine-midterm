# How the EFM2 question files are built

1. `extract.py BUILD_DIR raw.json` — loads a workbook's build folder (from the `*_sources.zip` of each guide in the EFM2 project files) and captures every QCM card with its key line.
2. `norm.py raw.json norm.json` — drops practice questions, dedupes, parses the key letters and the reason.
3. Anatomy 3: `anat3_match.py` (links workbook questions to the old midterm site, to reuse its wording and images), `anat3_final.py` (4-option rewrite: `DROP` lists the options left out, key status, source labels), `emit_anat3.py` (writes `../data/anat3.js`).

Run from a folder that has `src/<book>/...`, `src/site_ent.json`, `raw/`, `norm/`.
Key status: `off` = official key, `sl` = no official key (answer from the slides), `warn` = disputed.

# Site shell (December 2026: revision site)

- `index.html` + `app.js`: sign-in page, home (exam calendar drawn as a heart trace), Semester 3 → module → sub-module → Course summary / Questions (prof exam questions or practice questions).
- Routes: `#/s3`, `#/s3/<module>`, `#/s3/<module>/<sub>`, `#/s3/<module>/<sub>/exam[/<chapter>]`, `.../summary`, `.../practice`; the old `#/m/<module>` links still work.
- Google sign-in: Firebase Auth + Firestore lite, bundled in `vendor/account.js` from `build/account-src.js`
  (`npm i firebase esbuild && npx esbuild account-src.js --bundle --minify --format=iife --outfile=../vendor/account.js`).
  Paste the web app config in `firebase-config.js`. While it is `null`, the site runs in preview mode (no real sign-in).
  Progress is saved in Firestore at `progress/<uid>` (rules: a user reads and writes only their own document), merged question by question with the progress already on the device.
  Sign-in uses the Google pop-up only (a redirect comes back signed out on Safari: GitHub Pages cannot host Firebase's `/__/auth/` helper).
  Apps' own browsers (Instagram, Snapchat, Facebook, TikTok, Android `wv`) get a box asking to open Safari / Chrome, because Google refuses sign-in there.
  If the saved progress takes more than 6 s to load, the site opens anyway and merges it when it arrives.
- Menu (22 Dec 2026): a rail of icons (`railHtml`, app.js), docked from 761 px, a drawer on phones. A module, Tools or Settings opens a panel beside it (`flyHtml`; `fly(id)`); only the open panel is worked out. `PAGES` = the pages listed in Tools and in the search of the home page; `modTools(mid)` = what trains one module. Icons: `icons.js`, Phosphor duotone (MIT), written by `build/icons/build.js`. Styles: `v5.css`. Test: `tests/sidebar.js`.
- Page of a module and of a part (24 Dec 2026): `modHub` and `subView` in app.js, styles at the end of `v5.css`. Buttons, no list: the block of colour with the icon that fills up, the parts (or the kinds of work), the chapters as tiles that open in place (`HOME.doorsOf`), then the tools (`modTools(mid, sid)`: a new tool goes there once and shows on the home page, in the menu and here). Test: `tests/module.js`.
- The tools (25 Dec 2026, SAM: "not everybody sees the tools"): `tools.js` + `tools.css` (classes `tl-`). The row of ten on the home page (`DOCK`) and the page `#/tools`: every tool of `PAGES` with a small picture (`PIC`, drawn in SVG; three crops of the site's own pictures in `img/tl/`), one sentence and a count (`T`). On phones the bar below has a Tools button; the menu opens from the button of the top bar, as on a computer. "New" shows on a tool for 3 days after its date in `T`, until it is opened on the device (`efm2-tools`). **Something new on the site: add one line on top of `NEWS`; a new tool: a line in `PAGES`, `T` and `PIC`.** Never list the owner's pages there. Test: `tests/tools.js`.
- Home page (22 Dec 2026): `home.js`. What to do now (QCM in progress, next calendar task `calNext`), the six exams, the module picked opened in place (parts, chapters, their doors), my progress, the search. Progress of a chapter = half its course (summary read, or 1st pass ticked in the calendar), half its prof questions (`advance`). The plan of the day, the daily goal, the predicted marks and the board of every chapter are on the Progress page. Test: `tests/home.js`.
- The owner's pages `#/online` and `#/people` open on a device once its private link `#/desk/<key>` was opened there, signed in, or once the code was typed under the quiet "Online" at the bottom of Tools (24 Dec 2026); otherwise they show the home page. `DESK_CODES` holds the SHA-256 of `efm2-online:` + the code. `DESK` in app.js is the SHA-256 of the key (never put the key or the code itself here: the repo is public). To change the key: put the SHA-256 of a new one. The real protection is the Firestore rules: only the owner's uid can read the lists.
- Who is online (`#/online`, site owner only): each signed-in person writes `presence/<uid>` (`n` name, `e` email, `ph` photo, `t` time, `s` visit start, `w` page in words, `dv` phone/tablet/computer, `off` true when the tab goes to the background or the person signs out) about once a minute while the site is in front, and 1.5 to 30 s after a page change. Online = not off and `t` under 2.5 min old. The page reads the last 24 h once, then the last 3 min every 20 s (fewer reads on the free plan). Rules: anyone writes only their own note; only the owner's uid reads them. Without those rules the notes are refused quietly (retry after 10 min) and the page shows the rules to paste, made for the account that opens it. Test: `tests/online.js`.
- Final exam training (`#/final`, `#/final/<module>`): 50 questions in 60 min, in the parts of the module. `finals.js` holds the rules (parts, questions per chapter, chapters that never come, how likely a question is) and draws a paper; `final-sets.js` holds the 4 fixed papers of each module, written by `node build/finals_build.js` (existing papers are kept, so marks stay comparable; `--new <module>` draws them again; `--out <module>` after a chapter left the exam: only its questions are replaced). Since 25 Dec 2026 (SAM) every paper is balanced: every chapter of the exam comes in each one, about the same number per lecture (`ch`), and since 28 Dec 2026 (SAM) each part has its real number of questions (`n`; maxillofacial and eye are two parts of the same `sub`, Physiology 2 has four; `OLD`, `partOf` and `today` read the papers taken before), with the prof's own mix of 1, 2 and 3 right options (`r`) and few patient cases (`cas`); `check()` and the test refuse a paper that is not. A paper drawn again carries its date (`at`, with a letter if it was already drawn that day): it counts as a new paper, and the mark of the old one is only shown under it. After any news on what is examined: change `finals.js`, write the questions that are missing in the prof's style, then `--new <module>`. A chapter that is not on the final goes in `OFF` of `finals.js` and out of its `ch`: `notFin` (app.js) then gives it the grey label "Not on the final" and takes it out of the plan, the progress, the calendar (once, `S.cal.nf`), the cards due, the weak points, the morning sheet, the formulas and the mixed rounds; its own pages stay. Test: `tests/notfinal.js`. The questions written for it are in `build/ai/final/<module>-<part>.txt` (ids `fin...`), read by `ai_build.py` with the other AI questions. Test: `tests/finals.js`.
- Papers of former profs (`OTHER` in `finals.js`) never come in a final or a duel, even in a chapter of the exam (SAM, 28 Dec 2026). They stay in the practice of their chapter.
- The external carotid (Anatomy 3, F3a) is on the final since 28 Dec 2026: question 1 of the mock, and SAM thinks so. Probable, not confirmed. To take it out again: `finals.js` (`OFF`, out of `ch`, the 8 questions shared by F4, F5a, F5b), `MIDTERMS` in `app.js` (`chs`, `def`, `what`), its blocks in `build/essential`, `build/eve`, `build/confuse` (and `SKIP` in its `build.py`), the lists of `build/tests/final.js` and `essential.js`, then `node build/finals_build.js --out anat3`. Its questions and its key signs can stay. In the calendar, F3 is only F3a (`offPart`).
- Chapters to work on first (`FOCUS` in `finals.js`; SAM, 25 Dec 2026, from the class delegate, not confirmed by the professor): Endocrine E2, E3, E4a, E4b, E6a, E6b. Label "Priority" (`isFoc`, `FOCB` in app.js), box "Work on these first" on the part page (`#/s3/sem1/end/exam/priority` ticks these chapters), more weight in the plan of the day and in the final papers (`ch`). Nothing is left out. `one: [[a, b]]` in a part = the two halves of a lecture share one question of a full paper. Test: `tests/focus.js`.
- Variants of the real questions (SAM, 28 Dec 2026: the final exams take as many real questions with a sure correction as possible, and AI questions "like two drops of water", to train on the prof's writing): `build/ai/var/<module>-<part>.txt`, ids `var...`, same format as the passes (`H:` mandatory) plus `V: <id of the real question copied>`, kept in `q.v`. Same type, length, number of right options and turn of phrase as the model, on another point of the chapter; add at the end of a chapter only. `python3 build/pass_check.py var/<module>-<part>`, then `ai_build.py`, `why_build.py`, `finals_build.js --new <module>`. `finals.js` draws the sure prof questions (`sure()`; `DOUBT` = the key is discussed, `OTHER` = former profs), then the variants, then the rest (`rank()`); a question and its variant never come in the same paper.
- Passes (`#/pass/<module>/<part>[/<chapter>+<chapter>]`; SAM, 26 Dec 2026: "the questions must change at every pass, so that I cover the whole chapter"): `pass.js` + `pass.css` (classes `ps-`). A pass of 10 to 40 questions = the missed ones first (30 % at most while new ones remain, not within 3 h), then questions never seen, spread along the slides of the chapter with the prof's own mix of right options (`r` of finals.js), then the ones that fade, the oldest first. A question too close to one of the pass waits for the next one. A pass counts when 80 % is answered: `S.ps['<module>-<chapter>'] = {n, t}` (merged and reset with the rest); the calendar ticks a pass of the chapter by itself. The questions written for it: `build/ai/pass/<module>-<part>.txt` (ids `pas...`, `STYLE` line, `H:` hint mandatory, `S:` slides), target 40 questions per chapter of the exam. `python3 build/pass_check.py <module>-<part> ...` lists every problem at once with the mix of right options, then `ai_build.py`, `why_build.py`, `finals_build.js --new <module>`. Count the right options of the prof's REAL papers before writing. Test: `tests/pass.js`.
- Predicted marks (`#/mark`): the likely mark of each final if it was today, out of 20, with an 80 % range. `predict.js` does the sum (final exam trainings first, then the first answers chapter by chapter with the weights of `finals.js`; `REP` = share of each prof's papers already asked before, to update when a new paper is added). `app.js`: `markOf`, `markView`, `markCard` (home, last marks kept in `efm2-mark`), `finParts` (each training is saved part by part in `S.ex[].pt`). `S.cc` = the CC marks typed by the person, never in the repo. Test: `tests/predict.js` (simulated students + the site).
- Describe the picture (`#/photos`, `#/photos/<part>`, and the part "Describe" of a Semiology summary): real photos, X-rays and ECGs to describe, then check. `pics/data.py` holds the pictures (chapters, question, model answer, findings with their circle in % of the picture, meaning, trap), `pics/credits.json` the article, licence and DOI; `python3 build/pics/build.py <folder with the article images>` writes `pics/`. `build/pics/figs.py` writes the photo tiles and redrawn figures of the summaries into `summaries/rewrite/newfigs/`; run `rwbuild.py` after it. Only Creative Commons articles from PubMed Central. Marks: `S.pic[id] = {r, t}`. Test: `tests/photos.js`.
- Spaces (SAM, 24 Dec 2026): every margin, padding and gap is a Fibonacci number: 1, 2, 3, 5, 8, 13, 21, 34, 55, 89 px, nothing in between. Use: 5 and 8 inside a small thing (chip, icon and its word), 13 between cards and inside a card on a phone, 21 inside a card on a computer, 34 before a new section, 55 and 89 for the big empty parts. `python3 build/spacing.py` lists what is outside, `--fix` moves it to the nearest one: run it before publishing. Test: `tests/spacing.js`.
- Loading bar: `load.js` (and the small style in `index.html`). A new page that waits for a file: `#app` = `EFM2LOAD.html('Opening …')`, load with `EFM2LOAD.script(src)`, draw after `EFM2LOAD.wait(promise)`. If `index.html` gets many new files, update `BOOT_BYTES` (`tests/loading.js` says so).
- Cache: `index.html` sets `window.EFM2_V` and adds `?v=` to every file. Change that date when you publish a change, so phones fetch the new files.
- Phone zoom: no field under 16 px on touch screens (iPhone zooms in), `touch-action: manipulation` (no zoom on a double tap), `overflow-x: clip` on the page.
- `people.js` = the owner's page "Everyone's progress" (`#/people`): each signed-in person sends a small summary `board/<uid>` (Firestore rules in `onlRules`, app.js); test `people.js`.
- Duel with a friend (`#/duel`, `#/duel/<id>`): `duel.js`, `duel.css`. The same 20 questions (24 min, Evalbox style), one attempt, options in the same order for everyone. The link `efm2/?duel=<code>` holds everything: module, part, a 6-letter hash of each question id, and for each person who has played a first name, the options ticked and the time; a person who opens a link takes in its results, and their own link then holds both. When the Firestore rules allow it (`duels/<id>/p/<uid>` in `onlRules`, app.js), results also arrive by themselves; refused quietly otherwise. My duels: `S.du`, merged by `EFM2DUEL.merge`. Never change `h6`: old links would stop working. Test: `tests/duel.js`.
- Tests (`build/tests/`, Playwright, sign-in faked by replacing `vendor/account.js` and `firebase-config.js`; old tests block the service worker): `accounts.js` and `two-devices.js` (two accounts, two devices), `friend.js` (a new person on a phone: app browsers, blocked pop-up, slow network, chapters without questions, old saved data, 360 px screens), `resume.js`, `reset.js`, `points.js`, `result.js` (exam button, blank answers), `plan.js`, `cards.js`, `history.js`, `offline.js`, `favs.js` (home, daily goal, favourites, my cards), `lazy.js` (loading by module, formulas sheet), `a11y.js` (axe-core WCAG A/AA and 44 px tap targets; `npm i axe-core` or `AXE=/path/axe.min.js`), `sidebar.js`, `slides.js`, `videos.js`, `sumsrc.js`, `td.js`, `ai.js`, `final.js`, `midterm.js`, `hist.js` (History & Art: booklet pages, AI questions), `calendar.js` (revision calendar #/cal: placing before each exam, ticks, moves, rest days, own tasks, catch-up, sync).

**No question about a date** (SAM, 26 Dec 2026), in every subject except History and Art of Medicine: no year of a discovery or a publication, no "who found it".
Medical times stay (weeks of the embryo, durations, ages). A question taken off the site keeps its place in its file with a line `DROP`: the ids of the next ones do not move.

# Loading by module (lot 3, December 2026)

`index.html` loads only the prof questions (`data/<module>.js`). The AI questions, clinical cases and TD (`data/ai-<module>.js`, `data/td-bioc.js`, about 1 MB) are added by `app.js` (`EXTRA`, `needMod`) when a page of that module opens, when its QCM is resumed, when the module is opened in the menu, or on My favourites if an AI question is starred. A new extra file must be listed in `EXTRA`, not in `index.html`.

# Formulas and normal values (lot 3)

`build/sheets/sheets.txt` (written by hand from the summaries) → `python3 build/sheets/build.py` → `sheets.js`. The script stops if a number of the sheet is not in the summary of its chapter (`sum/<module>-<sub>-<chapter>.js`). Page: `#/sheet/bioc`, `#/sheet/phy2`.

# History and Art of Medicine (lot 4, December 2026)

Pr M. Fourtassi gives two booklets, not slides, so most of the module is summaries and AI questions. The only real paper found is the midterm 2025-26, written down by students: 15 questions on the History part (`mid25.py`, below), none on Art and Medicine.
- `hist_build.py` (run from `efm2/`): writes `data/hist.js` (subs `his` and `art`, chapters with their booklet pages) and adds `hist-his` / `hist-art` to `sum/ready.js`. With the two PDFs as arguments it also renders the pages to `slides/hist-book/` and `slides/hist-art/` (WebP) and adds the two decks to `slides/decks.js` with `nd:1` (no Drive link) and `u:'Page'` (the viewer says "Page N / n").
- Summaries: `summaries/rewrite/rw/hist-*.txt` start with a `@meta {json}` line (no older summary to keep fields from), then `rwbuild.py` as usual; `src.pages` gives the booklet pages, written in the lists by `srcmap.py`.
- AI questions: `ai/hist-his.txt`, `ai/hist-art.txt` (`STYLE from the booklet`, `S:` = booklet pages) → `python3 ai_build.py hist`.
- In `app.js`, a sub whose deck is in pages shows "Booklet" instead of "Slides", hides the Exam radar part when it is empty, and, with no past paper, hides the exam door and lets the chapter list open the AI questions.

# Word definitions (December 2026)

A medical word under the mouse shows a small box: simple English + French. On a phone: tap a word in a text, touch and hold it in an answer option or a flashcard. Off during an exam (`data-ex` on the question card) and on answers still hidden. Switch "Word definitions" in the menu (`efm2-gl` on the device).
- Words: `build/gloss/*.txt`, one line per word (`keys | simple English | French term : French definition`), then `node build/gloss/build.js` -> `gloss-data.js` (loaded once, when the browser is idle). A new chapter: add its new words there.
- `gloss.js` finds the word under the pointer without adding any tag to the page. It knows plurals and US / UK spelling; other forms are written as extra keys. A key with capitals must be written with them in the text (ACTH, Graves). The longest term wins ("acute kidney injury"), so a double meaning is solved with a longer key ("cone shaped", "Cushing triad").
- Test: `tests/gloss.js`.

# Our own videos, one per big chapter (24-25 December 2026)

SAM asked for our own short videos (one for a whole chapter, not one per part) in place of the YouTube ones. When a chapter has a clip, the `#w` part of its summary and the "Video" panel beside the questions show the clip; the YouTube lines stay in `picks.tsv` and still serve the chapters without a clip.
- Files: `clips/<module>-<part>-<chapter>.mp4` (H.264 + AAC mono, 30 frames per second; the first ones 1080p, the long ones 720p: SAM asked for lighter files that still move smoothly, 24 Dec 2026) and a `.webp` poster. The service worker never handles nor keeps `/clips/` (a video player asks for byte ranges). GitHub Pages limits the site to 1 GB: check the total before adding a subject.
- Where they show (SAM, 24 Dec 2026: at the bottom of the chapter nobody found them): first part of the chapter's summary, a yellow Video button on the chapter (home page and part page), and `#/videos/<module>[/<part>/<chapter>]`, the page with all of them. YouTube lessons stay after the explanations.
- `build/clips/publish.py <work folder> <key>…` takes a finished recording (30 frames per second since 25 Dec 2026, copied as it is; an older one at 60 goes through `light.sh`), writes `build/videos/clips.tsv` and rebuilds `videos.js`. Test: `build/tests/videos.js`.
- Long videos (SAM, 25 Dec 2026: the short clips were good but did not cover the whole course): every clip is made again, 5 to 8 minutes, the WHOLE chapter in 4 to 6 parts, 720p, 30 frames per second, about 1 MB per minute (`enc.js`), so that the site stays under 1 GB. The subjects are replaced one by one; `clips.tsv` gives the length of each.
- Making a clip: `build/clips/setup.sh <work folder>`, put the two Kokoro files there, `pip install kokoro-onnx misaki[en] sherpa-onnx soundfile`, then in the work folder:
  1. `rd.sh <key>` prints the first short script with line numbers and the full text of the summary: the only source of facts. `new/<key>.txt` is the long script (`<12-20` brings lines of the short one, `<12-20!14` leaves one out), `x.py` writes `vids/<key>.txt` from it. In the repository `vids/<key>.txt` is the complete script.
  2. A script: `!title`, `!sub`, `!ac` (colour), `!parts: a | b | c`, then scenes. One sentence per line, `>>`, then what moves, joined by ` && `; `X@"word"` starts it on that spoken word. `{shown|said}` when the voice needs help.
     - `@part n` chapter card. `@stage | title`: animated drawings of `src/icons.js` (`node icons.cjs sheet.jpg` shows them all): `I name:icon[;k=v] x,y[,size] | label`, `M` moves, `V` changes, `X` removes, `P` glows, `A a b | label` arrow, `B a b` blocked, `t x,y[,size] text`, `C x,y,w,h[,#colour] | title` box (x, y in % of the picture).
     - `@flow` (`+ icon: main | sub`), `@table` (`+ a | b | c`), `@bars unit max`, `@plot x0,x1,y0,y1 | title | xname | yname` (`C #colour name: x,y …`), `@list`, `@vs`, `@recap`, `@quiz`, `@big`, `@open`, `@draw <function of src/draws.js>`.
     - `@fig <figure of build/labels or mx/file> | title`: `H` lights a printed label, `O x,y,rx,ry` a ring, `W` a way drawn on the picture, `N` a note, `Z x,y,w,h` a view by hand, `F` the full view. `imgs.sh <name>…` shows pictures with a 10 % grid.
  3. `go.sh <key>…`: script, dry run, one still per sentence on a sheet `out/st/<key>-0.jpg`, texts that overlap or leave the picture, icons that do not exist. Look at every picture.
  4. `vw.sh` (voices, start two) and `rw.sh` (recording, one) work through `out/voice.list`; add keys at the end while they run, `END` stops them. The recording is read again and compared with the drawings (one frame in three), then `flash.py` looks for single wrong frames; `listen.py` reads the voice back.
  5. Never run `go.sh` on a clip whose voice is made (it rewrites the times). Keep the single writer to ffmpeg: several writers sent frames out of order and the first sample stuttered.
  6. Pictures: `node sf.js <summary key>` turns the drawings of a summary into `sf/<key>-<n>.png` with the place of each printed word. Pictures cut from the booklets (History) are in the project folder, `videos-courtes/sources/img/`.

# Label the diagrams (December 2026)

`#/lab/<module>[/<part>|/<part>-<chapter>|/<diagram>]`, `label.js`. The figures of the lectures (cropped from the PDFs in high resolution), their printed labels covered by numbered boxes. Name them from the word bank or from memory, then the covers lift. Each figure's last and best score are in `S.lab` (merged entry by entry between devices, dropped by a reset). Anatomy 3 only for now: 174 figures, 1,902 labels.
- `labels/index.js` (figures and label counts per chapter) loads with the site; `labels/anat3.js` (boxes in 1/10000 of the image, answers) loads with the first diagram page. Images: `labels/<key>.webp`, thumbnails `labels/t/`. The service worker keeps them with the slides, in the limited cache.
- Sources in `build/labels/`: `text/*.txt` one block per figure (`## key | title | cut`, then `printed text => answer`; `@x,y` which one of two equal texts, `#x0,y0,x1,y1` box by hand, `!` covered but not asked, `%x0,y0,x1,y1` painted white, `~` black border made white), `figs*.txt` (key, chapter, deck, slide, crop), `man.txt` and `fix.txt` (boxes corrected by eye), `boxes.json` (the result).
- Steps, in a work folder `/tmp/lab` with the lecture PDFs: `crop.py` → `ocr2.py` (tesseract words) → `match.py` (label text → box) → `build.py` (images, thumbnails and review sheets `R_*.png`: look at every one) → `leak.py` (reads the covered figures again and lists answers still visible) → `emit.py` (writes `labels/`).
- The printed names are the answers. When a printed label was wrong or ambiguous it is covered and not asked. Test: `build/tests/labels.js`.

- Slides: the university logo, its name in the footer and the pale arrows were erased from every slide image (SAM, 21 Dec 2026). `slides.py` fetches the original files again, so clean new decks the same way before publishing.

## Don't mix up (22 Dec 2026)
`#/mix/<module>[/<part>|/<part>-<chapter>]`, `confuse.js` + `confuse.css` (classes `cf-`). For each chapter, small tables with the look-alikes side by side, and a mini-quiz made from them (one line of a table is shown, choose its column). Also a part of every chapter summary ("Mix-ups", `EFM2CONF.fill`).
- Sources: `build/confuse/<module>.txt`, written by hand from the course summaries (format at the top of `build/confuse/build.py`). `python3 build/confuse/build.py` writes `confuse/<module>.js` (loaded on demand) and `confuse/index.js` (loaded with the site). It refuses a number that is not in the summary of the chapter, the same answer in two columns, a cell that gives its column away, and a chapter without a table.
- `~cell` = shown but never asked (same or obvious in the quiz).
- Not on the final, so no table: maxillofacial F1–F3b, O1–O3; biochemistry C12 (C6, C9 and C14 left the final on 25 Dec 2026: their tables stay).
- Last score of each chapter: `S.mix`, saved with the rest of the progress. Test: `build/tests/confuse.js`.

## Virtual patient (22 Dec 2026)
`#/patient[/<part>|/<case>]`, `patient.js` + `patient.css` (classes `vp-`). Semiology 1 only. A patient comes in with one sentence; the student has 20 minutes (a question or a gesture = 1, a test = 2), then two tries for the diagnosis. Mark /10: diagnosis 5 (2 on the second try) + key clues found /5. Then the case is read again: each clue, its meaning, its slide, and why not the other diagnoses.
- Sources in `build/patients/`: `bank.txt` (the questions, gestures and tests, the SAME for every patient so that the list never helps to guess, with the normal answer used when a case says nothing) and `car.txt`, `res.txt`, `dig.txt`, `end.txt` (the cases, format at the top of `build.py`). Written by hand from the course summaries. A clue that is not on the slides says `beyond` and shows "Beyond the slides".
- `python3 build/patients/build.py` writes `patients/sem1.js` (loaded on demand) and `patients/index.js` (how many, loaded with the site). It refuses an unknown id, a slide or a picture that does not exist, and clues that do not fit in the time. `--defaults` lists what each case leaves to the normal answers: read it after a change ("normal" must be true for that patient).
- The slide numbers are the image numbers of the site (`slides/<deck>/<n>.webp`). In E7 they differ from the numbers in the summary (hidden slides).
- Pictures: the ones of "Describe the picture" (`pics/pics.js`), shown without their name, as "the same sign in another person". The side in the text must match the side in the picture, and nothing written on the picture may give the diagnosis.
- Marks: `S.vp[case] = {t, p: best, l: last, c: times}`, saved with the rest of the progress. The visit in progress is in sessionStorage. Test: `build/tests/patient.js`.

## Quick fire (24 Dec 2026)

SAM asked for a separate category like the Gizmo app: one right answer out of four, a few seconds to answer, the options in a new order each time, the important facts of every chapter.

- Questions: `build/quick/<module>-<part>.txt`, written by hand from `sum/*.js` (`## key`, `? question`, `= right | wrong | wrong | wrong`, `> why`, `@ slides`). `python3 build/quick/build.py` writes `quick/<module>.js` and `quick/index.js`; `--all` also refuses a chapter without questions.
- Every question was read again with the lecture slides (SAM, 24 Dec 2026): the slide is the authority, `@ 12` names it (`@ N7:13` = slide 13 of another chapter of the part, `@ exam` = on no slide but asked in a past exam, `@ -` = on no slide). The answer shows a "Slide 12" button: `QUICK.source` + `openSlide` in `app.js`, also in the list of missed questions and in `weak.js`. N1, N2a, N2b and N2c have no deck on the site: the number is only text. The numbers are those of `slides/<deck>/<n>.webp`; a few slides print another number.
- The builder refuses: a slide that does not exist, a number that is not in the summary of the chapter (only a warning when the question names its slide), a right answer clearly longer than the others, a word of the question that is only in the right answer, two questions alike, fewer than 12 questions in a chapter.
- Page `#/quick/<module>[/<part>|/<part>-<chapter>]`: `quick.js`, `quick.css` (classes `qf-`). Progress in `S.qf["<module>-<part>-<chapter>"] = {t, q: {code: [level, minute]}}`; a code is a hash of the question, so rewording a question starts it again.
- A missed question comes back a few questions later in the round, then after 1, 3, 7, 14 and 30 days.
- Test: `build/tests/quick.js`.

## The professor's traps (25 Dec 2026)

`#/traps[/<module>[/<part>]]`, `traps.js` + `traps.css` (classes `tp-`). For each professor: how the questions are written (counted), the topics that come back (counted), the tricky wordings with the real options that carried them, and a series of 10 questions. The line "The trap" also shows in the correction of these questions, everywhere on the site.

- Sources written by hand: `build/traps/<module>.txt` → `node build/traps/build.js` → `traps/<module>.js` + `traps/index.js`. Evidence = real questions of that professor only (`@papers`: the beginnings of the allowed sources). Where nothing was found, `@note` says so; nothing is guessed.
- Format: `@part key`, `@subs` (parts of the site, if not the key), `@who`, `@papers a|b`, `@note`; `= topic | chapter | question ids | what to know`; `# trap`, `> how it works`, `x id "piece of the wrong option" | the truth` (`n` instead of `x` when the question asks for the false answer), `! how to avoid it`, `~ chapters : words` (only to look for AI questions), `a ids` (AI questions on the same trap, chosen by hand after `build.js --ai <part>`).
- The builder stops when an example is not in the papers, is a right option, or belongs to a chapter that is not on the final; the counts are never written by hand.
- No progress of its own: it reads `S.q`. Test: `build/tests/traps.js`.

`build/mid25.py` → `data/mid25.js`: 25 real questions of the midterm 2025-26 added on 25 Dec 2026 (15 History, 10 Endocrine), no official key, answers checked on the booklet and the slides. It also holds 28 Semiology questions (Digestive, Endocrine): 20 of the final 2025 (`exam`, students' copy, no official key) and 8 of the mock of December 2024 (`other`). Two answers of the students' copy were wrong and are corrected here (sf21, sf28).

## Mock exams (28 Dec 2026)

SAM gets mock exams on Evalbox before the finals and pastes them. `#/mock[/<module>]`, `mocks.js` + `mocks.css` (classes `mo-`): one section in every module, the paper Evalbox style or one question at a time, and the whole correction with the letters of the paper.

- A new paper: its questions in `build/mock26.py` (`python3 build/mock26.py` from `efm2/` writes its line in `data/mid25.js`), a hint for each in `build/why/`, then one entry in `PAPERS` (`mocks.js`). A question already on the site is not written twice: the paper points to it and its `src` gets one more line.
- No key is given with these papers: the answers come from the slides, SAM enters them on Evalbox, and `got` keeps the mark. The questions where the mistake may be stay in `doubt` (and `ks: "warn"`) and show "To confirm" until it is found.
- In the sources the paper is called "Evalbox Dec 2026": the site leaves out of the final papers what is called "mock" (students' banks).
- The home page shows the last paper sent, right under the greeting, until the day of its exam (`homeCard()`); nothing to do for a new paper but its `day`.
- The mark is kept in `S.ex[].mk`. Test: `build/tests/mocks.js`.

## Pictures of the summaries (27 Dec 2026)

SAM found the pictures ugly and badly placed. `figs.js` + `figs.css` (classes `fg-`, full screen `fgz`): `EFM2FIG.dress(article)`, called by `renderSum`, gives the same plate to every `.fig`, `.im` and `.slides figure`. The files in `sum/` are not changed; a new picture written with these classes gets the plate by itself, so no size or style on it.

- Drawings: view box cut to what is drawn, letters of the site, labels of about 14 px. Beside the text if the labels stay at 11 px or more there, else above it.
- "(slide 44)" at the end of a caption goes to the right of the line. Lecture pictures and photos: full rows of equal height. Drawings on paper are told from photos by their corners.
- A tap opens the picture full screen (arrows, swipe, a second tap = bigger, Escape). Small labels on a phone are read there.
- Test: `build/tests/figs.js` (all the chapters, computer and phone).

## Essentials (25 Dec 2026)

SAM asked for a button that keeps, in a chapter summary, only the sentences that come up in the exam. "Full chapter | Essentials" under the title; the choice stays on the device (`localStorage efm2-ess`). Essentials shows the kept lines and the test, nothing else.

- Lines: `build/essential/<module>-<part>.txt`, chosen by hand: `## <chapter> title`, then full lines of the summary, `a ` = asked in a real paper of the prof (red bar), `l ` = likely (exam radar, what the prof stressed). About a third of the summary. `node build/essential/build.js` writes `essential/<module>.js`; `--show N4` prints every line of a chapter with its mark, to choose again.
- **Run it after any change of a summary.** A line is found by a hash of its words: a rewritten line leaves the essentials, and the builder stops and shows the closest line of today. A new past question or a new hint on the exam = also mark its line `a` or `l` here.
- Chapters that are not on the final (`FIN.OFF`) have no lines and no switch.
- `essential.js` (reading the lines, hiding the rest, the switch), `essential.css` (classes `es-`), loaded by `sumView` in `app.js`. Test: `build/tests/essential.js`.

## My weak points (24 Dec 2026)

`#/weak[/<module>[/<part>|/<part>-<chapter>]]`, `weak.js` + `weak.css` (classes `wk-`). SAM starts a chapter with its summary, skips a missed question until it comes back, ends up learning the answer of that one question, and loses points by forgetting. So one short round a day (10, 15 or 25 questions) from everything missed on the site: `S.log`, `S.q`, and the Quick fire questions at level 0 or 1.

- A missed idea comes back on 3 different days (the next day, then 2 days later, never after the eve of its exam): twice with another question of the chapter on the same idea, then with the missed question itself, its options hidden first when it can be answered in the head (`alone`). One wrong answer: back to 0.
- One question in five is a right answer that fades (`isDue`). Half of the round comes from the module chosen under "Most questions from" (`S.wf`; Semiology on SAM's own calendar), then the next exam; the day before an exam, only that exam. Chapters off the exam and modules already sat are left out.
- After a mistake, the lines of the summary on that idea show in place. "Same idea" (`near`) and "lines of the summary" (`passage`) have no data file: they are found by the words two texts share, rare words counting more, so new questions and summaries work at once. Limits set on samples read by eye: `NEAR` .34, and `SURE` 1 for the lines, which must hold the right answer (under it, only a link to the summary: a wrong passage would mislead).
- An answer counts for its question everywhere (`record`, `QUICK.mark`). Progress: `S.wp`, `S.wk` (the round of the day, goes on on another device), format at the top of `weak.js`. Test: `tests/weak.js`.

# Hint and "Why?" on the questions (25 Dec 2026)

`why.js` + `why.css` (classes `wy`). Before the answer, the button "Hint" (key H) shows how to reason, never the answer. After the answer, where there is a real mechanism, a question "Why …?" with its answer hidden: SAM says it out loud, then "Show the answer" (key W) opens it with the correction. "Say it out loud first" in the Options of a QCM turns the hiding off (localStorage `efm2-why`). Not in the exams (Evalbox or free order), nor in the duels and Quick fire; My weak points has both.

- Questions that come back in other words (SAM, 28 Dec 2026: the Biochem MCQs repeat questions of the other papers): `build/repeats/<module>.txt`, one line per question, `title | ids`, then `node build/repeats/build.js` → `repeats.js` (`--read` prints the versions side by side, to compare their answers). Same options = one question with all its sources, not a line there. `finals.js`: never two of a group in one paper (variants included), and `likely()` counts the papers of the group. `app.js` shows the tag "comes back in N papers" and, in the correction, the other versions. A mock without an author is not counted. Test: `build/tests/repeats.js`.
- Texts: `build/why/<module>-<part>.txt`, one line per question: `id | hint`, or `id | hint | why question | why answer`. `python3 build/why_build.py` checks them and writes `data/why-<module>.js`, loaded with the module (`EXTRA`, app.js).
- **A new question needs its line**: `python3 build/why_build.py --missing` lists the parts with a hole and stops with an error; `--list <module>-<part>` prints the questions without a hint. A question without a line works, only without the button.
- Rules checked: no right option copied word for word in the hint, no option letter, 230 characters for a hint, 330 for an answer. When a key is disputed, the hint follows the key of the site.
- Test: `build/tests/why.js`.

# Options that do not give the answer away (23 Dec 2026)

`build/check_options.py`: the right option must not be the longest by habit (its details go in the reason after the `|`), and Pr Covasa (`phy2`, `neu` and `mus`) has exactly one right option per question. `ai_build.py` and `td_build.py` stop on a question that breaks this; run the script alone to see the balance of the whole site. Write the four options with the same length and the same amount of detail: vary which one is the longest, and do not make the right one always the shortest either. Two class / exam questions of Pr Covasa with two right options (`pc13`, `pc16`) were changed to one directly in `data/phy2.js`; their note says so.

# Vital Functions, chapter H: immune system (24 December 2026)

- A lecture given late (Pr Haoudar, 44 slides, not on Drive): deck `slides/vf-immune` (`nd: 1`), cleaned by `build/immune/slides.py PDF OUT_DIR` (no logo, no name of the school, no typed notes).
- Summaries H1 to H5: `build/summaries/rewrite/rw/vf-vf-H*.txt`. AI questions and cases: `# CH H` in `build/ai/vf-vf.txt` and `build/ai/final/vf-vf.txt`.
- No real question on purpose: no past paper of Pr Haoudar has one on this lecture, and SAM had the 38 questions of the Immunology module (another subject) taken off on 25 December 2026. Do not put them back.
- `node build/finals_build.js --swap vf H 3` put 3 questions of the chapter in each fixed final paper; the other 47 did not move.

## Key signs (`#/signs`, 25 Dec 2026)

Asked by SAM: for each disease, the signs that make you recognise it at once (to learn by heart), apart from the ones found in many diseases.
Page `#/signs/<module>/<part>-<chapter>`, part "Key signs" of each summary (`k`, kept in Essentials mode), line "To know by heart" in the corrections, quiz "Which one is it?".

- Texts: `build/signs/<module>.txt`, then `node build/signs/build.js` (checks, then writes `signs/<module>.js` and `signs/index.js`). `--words` lists the words that the summary does not have: read them.
- Format: `## sem1-res-R1a`; `= name`; `! line to learn` (what only this disease has); `- signs seen in many diseases`; `x what it is taken for: the difference`; `? ids of the real questions`; `~ names never offered together in the quiz; ...`; `*` = not in the quiz.
- Every sign comes from the summary of its chapter: each number must be there, and the name must not be in the line to learn.
- **"Asked by the prof" only when it is sure** (SAM's rule). `build/signs/asked.txt` says it for every question: `sure`; `recent` = "Probably by the prof" (real recent exam or training bank without a name); `older` and `other` = "In an older exam"; `unproven` = left out. Add the ids of a new paper there first.
- Anatomy: a sign is what is true of one structure only, or the sign of its lesion.
- A module that has a file must cover every chapter of its final. New past paper: add the ids to the `?` lines.
- Code: `signs.js`, `signs.css` (classes `ks-`, box `ks-box`). Progress: `S.sg`. Test: `build/tests/signs.js`.
