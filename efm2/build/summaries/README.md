# Course summaries (interactive chapters)

Each chapter of a printed guide becomes `sum/<module>-<sub>-<code>.js` (one `EFM2.sum({...})` call), loaded only when the chapter opens.
List the ready chapters in `SUMS` at the top of the summaries section of `app.js`.

ENT example (guide sources zip `ENT_Anatomy_v1_sources.zip`, folder `build/`):

    python3 -I dump_ent.py <build> ch_e1 e1.json
    python3 -I emit_sum.py e1.json <build> <site efm2 dir> anat3 ent "Anatomy of the Tyhroid Gland EFM2.pdf" "<Drive link>" 50

Images go to `sum/img/<sub>/` (white borders trimmed with PIL afterwards). The chapter page has: Understand it (story, figures with a hide-the-labels quiz, 5 steps, picture it, prof), Summary (hot list, sections with recall mode, exam memo, trap, in 3 lines), Test (link to the chapter's exam questions).
