# Course summaries (interactive chapters)

Each chapter of a printed guide becomes `sum/<module>-<sub>-<code>.js` (one `EFM2.sum({...})` call), loaded only when the chapter opens.
`sum/ready.js` lists the ready chapters (written by `emit2.py`, read by `app.js`).

Pipeline (guides whose sources have one `ch_*.py` per chapter: ENT, neuro, maxillo, First Aid, Physio 2 Covasa, Digestive):

    cd <guide build dir> && python3 -I dumpall.py . /tmp/dump/<guide>      # (dumpall.py: stubs qbank, dumps each CH to JSON)
    python3 -I emit2.py /tmp/dump/<guide> <guide build dir> <site efm2 dir> <mod> <sub> [codes...]

`sources.json` gives the source lecture (file name + Drive id) of every chapter; a chapter without one is skipped.

`srcmap.py` (run from efm2/) writes `sum/src.js`: the lecture file (and slide range taken from the subtitle) of every summary, shown under each chapter name in the summary list. Run it again after changing a `src` field or a subtitle.
Images are copied to `sum/img/<sub>/` with their white margins cut (PIL).

The chapter page has 6 parts: Understand (story, drawings with a hide-the-labels quiz, course slide crops, steps, prof),
Exam radar (the guide's hot list as bars = number of past questions, plus the papers that asked the chapter),
Summary (sections with recall mode, extra tables, memo, trap, in 3 lines), Flashcards (cloze cards cut from the guide's
own sentences, Leitner boxes saved in S.sum[key].fc), Name it (the labels of each SVG drawing become numbered boxes to type),
Test (link to the chapter's exam questions).

## Books without CH sources

- **Vital Functions supplement (parts E–G)**: `python3 -I vfsup_dump.py <supplement dir> /tmp/dump/vfsup`, then
  `python3 emit2.py /tmp/dump/vfsup <supplement dir> ../.. vf vf`. Each page pair (Understand it + summary sheet) becomes a
  part (E1…G5) of the site chapter E, F or G: the JSON gets `"ch": "E"`, and `sum/ready.js` lists the parts in
  `window.EFM2_SUMPARTS` (code → [chapter, title]) so the summary list shows them under their chapter.
- **Vital Functions main book (parts A–C, PDF only)**: `python3 vfmain.py <book.pdf> /tmp/dump/vfmain ../..`, then
  `python3 emit2.py /tmp/dump/vfmain /tmp/dump/vfmain ../.. vf vf`. `pdfkit.py` reads a page region back into HTML:
  lines and their colours (red → `<r>`, green → `<g>`), tables (accent header cells + rules), TRAP/REMEMBER boxes,
  number cards, chains of steps, and drawings (exported as a PNG without its words + the words as SVG `<text>`, so
  "Hide the labels" and "Name it" work). Check the result with a word count against the PDF and by looking at the pages.

## Physiology 2 renal + bioenergetics (rbmain.py)
`python3 -I rbmain.py "<Renal or Bioenergetics guide.pdf>" /tmp/dump/<ren|bio> ../.. <ren|bio>` then `python3 -I emit2.py /tmp/dump/<k> /tmp/dump/<k> ../.. phy2 <k>`.
Panels (filled box + small bold capital label, same size as the header sub-line) give where / picture / can-you-answer / prof said / hot list / memo / trap / in 3 lines; the rest of the page goes through `pdfkit.Region`.
Summary rows come from the 2-column grid (`find_tables`) or, when the grid has no outer lines, from the cue column and the rules between answers.
Images go to `sum/img/phy2/<ren|bio>-*`: delete them before a new run.

## Semiology 1 cardio + respiratory + endocrine (crmain.py)
`python3 -I crmain.py "Cardio_Respiratory_Semiology_2_Books_v3.pdf" /tmp/dump/<res|car> ../.. <res|car>` then `python3 -I emit2.py /tmp/dump/<k> /tmp/dump/<k> ../.. sem1 <k>`.
Each chapter = UNDERSTAND IT page + 2 SUMMARY SHEET pages (+ a QCM page, skipped). Panels are found by their small bold capital label.
Tables: `find_tables` on the whole page, kept only when row 0 is white header text; cells that come back `None` (merged-looking last rows) get the column and row bounds so their text is not lost.
Drawings with words, rule-less tables and side pictures are cropped as images (`visuals` / `layout`), saved in `sum/img/<res|car>/`; their boxes go to `<out>/crops.json` so a word-count check against the PDF can skip them.
Delete `sum/img/res` and `sum/img/car` before a new run.

Endocrine guide (`<book>` = `end`): each page is printed at its own zoom, so `page_scale` brings font sizes back to one scale (chapter code = 15 pt) and `CFG` holds the sizes that differ from the cardio-respiratory book.
Its tables have no white header: `ruled_tables` rebuilds them from the thin rules under each row. Past-exam questions and class cases go through `qpanel`; "From the slides" photos through `photos`.
Hyphens at line ends are kept for this book (`pdfkit.KEEP_HYPHEN`): it is not hyphenated, unlike the cardio-respiratory one. Delete `sum/img/end` before a new run.

## Clinical biochemistry (crmain.py, `<book>` = `bc`)
`python3 -I crmain.py "Clinical_Biochemistry_Guide_v10_recto-verso.pdf" /tmp/dump/bc ../.. bc` then `python3 -I emit2.py /tmp/dump/bc /tmp/dump/bc ../.. bioc bc`. Delete `sum/img/bc` before a new run.
Same page zoom fix as the endocrine guide (`page_scale`, chapter code C1–C14) and `KEEP_HYPHEN`. Differences handled only for `bc`:
- labels are not "strict" (an all-caps first span, ≥ 85 % capitals) and "Where we are · …" opens a tinted box without a label line; the chapter map shares its line with the section names, so its frame is found from the drawing around it;
- some tables are only tinted cells (dark header cells with white words, pale rows, an empty dark cell over the row names): `fill_tables`; a `find_tables` result that swallows one of them is dropped;
- small charts in one row, chart titles a little above their chart and icons with side labels are joined into one picture (wider gaps in `visuals`); a grid of small words with no drawing is cropped as a picture; right-column pictures less than 16 pt apart form one zone in `layout`;
- cue tags such as `JUN23 MOCK`, `MT-K SLIDES`, `EXAM-TESTED · asked N×`; panel titles keep their abbreviations in capitals (`sent`).
Re-running `vfmain.py` today changes three VF chapters (A4, C3, C5 figure labels) because of older `pdfkit` changes: check them before committing a VF rebuild.

## Rewritten summaries
Since 6 Dec 2026 the chapters are rewritten by hand from a markup in `rewrite/` (see `rewrite/README.md`). A chapter with `rewrite/rw/<key>.txt` must be rebuilt with `rewrite/rwbuild.py`, not with `emit2.py`, or the rewrite is lost.
