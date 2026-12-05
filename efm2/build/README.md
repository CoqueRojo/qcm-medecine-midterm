# How the EFM2 question files are built

1. `extract.py BUILD_DIR raw.json` — loads a workbook's build folder (from the `*_sources.zip` of each guide in the EFM2 project files) and captures every QCM card with its key line.
2. `norm.py raw.json norm.json` — drops practice questions, dedupes, parses the key letters and the reason.
3. Anatomy 3: `anat3_match.py` (links workbook questions to the old midterm site, to reuse its wording and images), `anat3_final.py` (4-option rewrite: `DROP` lists the options left out, key status, source labels), `emit_anat3.py` (writes `../data/anat3.js`).

Run from a folder that has `src/<book>/...`, `src/site_ent.json`, `raw/`, `norm/`.
Key status: `off` = official key, `sl` = no official key (answer from the slides), `warn` = disputed.
