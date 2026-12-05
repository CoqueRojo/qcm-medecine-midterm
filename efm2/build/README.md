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
