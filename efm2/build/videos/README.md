# Video lessons (efm2/videos.js)

SAM (16 Dec 2026): one YouTube video per chapter, in English, that explains the chapter like a teacher,
played inside the site, also while doing the questions.

- `picks.tsv`: one line per video, tab-separated: chapter key (`<module>-<sub>-<chapter>` as on the site),
  YouTube id, title, channel. Several lines with the same key = the parts of one lesson, in order.
- `python3 build/videos/build.py` (from `efm2/`) writes `efm2/videos.js` (`window.EFM2_VIDS`).
  Change `?v=` in index.html when you publish.
- Before a video goes in: it exists and allows embedding (YouTube oEmbed or noembed.com gives its title and
  channel, no 401), it is in English, from a known teaching channel (Ninja Nerd, AnatomyZone, Kenhub,
  Armando Hasudungan, Osmosis, Khan Academy, Dr Matt & Dr Mike, St John Ambulance, British Red Cross...),
  and it covers what the chapter's summary covers. No good match = no video for that chapter.
- The player is the youtube-nocookie embed. Site: Video part in each summary (`#w`), and a Video button on
  each question that opens the side panel (PC, iPad sideways) or the bottom sheet (phone, iPad upright).
  The lesson keeps playing from one question to the next; Slides / Video tabs when the chapter has both.
- Test: `build/tests/videos.js` (YouTube is stubbed; it checks the page, not the video).
- 24 Dec 2026 (SAM): the chapters left without a video were done, and History and Art of Medicine (Crash Course,
  TED-Ed, TEDx). Still none, on purpose: the pages of old papers that mix many topics (vf X, phy2 X0, sem1 RX, CX, OLD).
- 31 Dec 2026 (SAM): `yt.tsv` = our own videos on our YouTube channel. They come before everything else for their chapters. See `build/README.md`.
