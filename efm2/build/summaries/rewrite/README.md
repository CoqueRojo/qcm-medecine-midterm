# Rewritten summaries (Dec 2026)

The chapter summaries in `efm2/sum/` are rewritten by hand, one chapter at a time, from a light markup.
The app (`app.js`) is unchanged: the output keeps the same JSON format.

## Steps for one chapter
1. `python3 -I rwdump.py <efm2 dir> <key> --src 53d3a6a > draft.txt`: dumps the original chapter (pre-rewrite commit, `ORIG` in rwbuild.py) as markup, and its figures to `figs/<key>.json`.
2. Write `rw/<key>.txt` by hand (style and markup below). Facts come only from the original chapter and the course slides.
3. `python3 -I rwbuild.py <efm2 dir> <key> [...]`: writes `efm2/sum/<key>.js`.
   Kept from the original: mod, sub, code, ch, title, prof, sub_t, src, tags, slides, radar (and prof_said if `@prof` is absent).
4. `python3 -I rwcheck.py <efm2 dir> <key>`: lists marked words and numbers of the original that the rewrite no longer contains. Most hits are rewording; read each one.
5. Look at it: desktop and 390 px phone width. Every figure is screenshotted alone at 2× and read (cut text, overlapping labels, wrong anatomy).
   To fix a figure: `python3 -I figfix.py <key> <F#> <old> <new> ...` (exact replacements, saved in `newfigs/<key>.json`, which wins over `figs/`).

## Style (per chapter)
- `@where` 1–2 sentences: where the chapter sits. `@story` 6 steps (`# Title` then plain sentences). `@chain` 5 steps. `@picture` one analogy. `@cya` 3 questions. `@goal` one sentence.
- `@sec Title` 5–8 sections, each with `key:` (the why, one line), `cue:` (2–4 recall questions, split by ` | `), `tags:` (JSON) and a body.
- `@memo` lines with `✗NOT` for the classic wrong answer. `@trap` lines tagged `{tp TRAP}`, `{cl CLINIC}`, `{cw CHECK WITH PROF}`, `{bs BEYOND THE SLIDES}`, `{mn ...}`.
- `@radar` (rare) lines `- old text => new text`: corrects a line of the radar, which is otherwise kept from the original.
- `@in3` the chapter in 3 sentences. `@cards` 18–25 cloze cards (`{{answer}}`) grouped under `# Group` lines.
- Never invent facts. A fact not on the slides is tagged BEYOND THE SLIDES; sources that disagree go in CHECK WITH PROF.
- No "Name it" annotated diagrams and no hide-the-labels quiz (SAM, 5 Dec).

## Markup
- Inline: `**bold**`, `!!red!!`, `[[green term]]`, `==number==`, `__asked in exams__`, chips `[sg|ts|cs|tr|fc Label]`, tags `{tp|cl|mn|cw|bs LABEL}`, `✗NOT`.
- Blocks: `- ` bullets (indent for sub-bullets), `1. ` lists, `| a | b |` tables (first row = header), `flow: a > b > !dark step`,
  `box <cls|-> LABEL:` followed by indented `> text` lines, `method - LABEL:`, `note: ...`, `### label`, `cards: front | back ; front | back`, `fig: S1.2` (section figure), `figrow: A, B`.
- **Tables**: consecutive `|` lines form one table. Put a line `---` between two tables that follow each other.
  Never use `|` inside a cell (write `/`).
- Do not put the top figures (`F#`) inside sections.

## Left out on purpose: what is greyed out on the biochemistry slides (SAM, 27 Dec 2026)
"The info that's grayed out on the biochem slides represent things we shouldn't focus on." So it is not in the summaries, the essentials, the values, the AI questions or the final papers. Do not put it back from the slides or from an older version.
**But never remove a point that is in a question of a paper, a mock, the MCQ set or a tutorial, wrong options included** (SAM, 27 Dec 2026). Checked against all of them:
- Grey but kept, because it was asked: C5a s6 fascicular zone "partly androgens" (bc45); C7 s21 haemolysis and drugs raise the aminotransferases (bn02, bn30, bc56); C7 s23 LDH, non-specific, cytolysis (bc59, bn27, TD 6 case 4); C11 s17 calcitonin and the gut (bp43).
- Left out:
- C7 s21, 23–24, 33–34, 36, 40–41, 43–46: normal aminotransferases, their variations with exercise, age and weight; the LDH isoenzymes and normal value; GGT sampling, normal values, causes outside the liver; normal bilirubin; ammonium from gut bacteria, normal value, inherited urea-cycle defects; normal albumin; assay of the clotting factors; alpha-1-antitrypsin; ceruloplasmin.
- C11 s20, 22: normal calcium and phosphate; calciuria.
- C13 s25–26, 29–30: all of chlorine (normal value, variations, causes); global dehydration and global hyperhydration.
The beige titles on the slides (C5, C7, C8) are only running titles: their content is on the exam.
