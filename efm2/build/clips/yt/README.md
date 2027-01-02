# Videos for YouTube (1080p, 60 images/s)

Not on the site: the file goes to the project folder, `site-revision/videos-youtube/`. Made so far:

- `middle-ear` (ENT), `vestib` (Physiology 2), `immune` (Vital Functions H).
- Vital Functions: `endo` (F), `renal` (G), `diges` (E), `neuro` (A), `cardio` (B), `respi` (C).
- First Aid, one per course PDF: `first1` (FA1 to FA3), `bleed` (FA4), `arrest` (FA5, FA6), `trauma` (FA7, FA8).
- Physiology 2, renal: `nephr` (1, 2), `filtr` (3), `regu` (4), `tubu` (5), `acid` (6). Bioenergetics: `enrg` (1, 4), `gluc` (2), `lipi` (3), `bala` (5).
- Neuroanatomy: `asce` (11, ascending tracts), `desc` (10, descending tracts). `tract.js` = brain, midbrain, pons, medulla and cord in slices, `trail` = a road that grows between numbered points, `bodyF` = a person whose limbs change colour, `palsy` = half a face paralysed.
- Anatomy 3, the rest (30 Dec. 2026, SAM's order: neuro, ENT, maxillofacial, eye): one key per video, numbers 25 to 53 in the project memory. New drawings to use again: `tower.js` (brainstem, cut brain), `ento.js` (ENT: neck, thyroid, ear, nose, larynx), `nervo.js` and `nervx.js` (nerves, face from the side), `embr.js` (embryology), `vento.js` (ventricles), `spino.js` (cord), `maxo.js` (mouth, glands, carotid), `eyo.js`, `orbo.js`, `globo.js`, `tearo.js` (eye, orbit, eyeball, tears), `sklo.js` (skull from the side and the front, one colour per bone, jaw joint), `mimo.js` (face that shows feelings, with its muscles), `veno.js` (veins and nodes of the face and neck).
- Physiology 2, Neurophysiology (31 Dec. 2026, numbers 54 to 61): `orgn` (1), `neurn` (2), `synap` (3), `painn` (4), `visn` (5), `hear` (6), `taste` (8), `stres` (9); `muscl` (62) = the whole neuromuscular course and the myotatic reflex in one video. New drawings to use again: `newro.js` (ions, spike curve, big synapse, skin sensors), in `muscl.js` the arm with its muscles, the sarcomere, the heads, the calcium store, the reflex road. `autofx.py <key> scene.cue=sound:volume` writes the sounds. When a scene changes picture without `F`/`A`, fade the old one out too: `check.py` calls it a cut.
- Small tools: `dups.js <key>` (a name declared twice), `fake.py <key>` (guessed times, to look before the voice exists), `fxchk.py <key>` (sounds and chapters that do not exist), `galx.js "<code>"` (one drawing alone), `dur.py <key>` (the word times come from the real voice, not from `fake.py`; `run.sh` stops if not), `jump.js <key>` (before the film: the moments where the picture jumps), `deliver.sh <key> <number> "<name>"` (check, copy, read to the end).

**Every `.yt` file says the chapter and the exact name of the course PDF** (`Course:` and `PDF:` lines), without the name of the faculty.

**Helpers**: `voice.sh <key>` (voice and times), `cues.py <key>` (times of the marks in each scene), `look.sh <key> 4` (sheets of all the scenes in `out/look/`), `run.sh <key> [key to wait for]` (all the film), `redo.sh <key> - 1 13` (only some parts of 15 s), `give.sh <key> <number> "<name>" "<subject>"` (copy to the project folder). `phy.js` (kidney cell, filter, pumps, desert rat...) and `bio.js` (ATP, trucks, mitochondria, ATP synthase, myosin) can serve again. No scene called `num`, `steps`, `w`, `dk` or `cut`.

**Short way for a new video**: write `vids/<key>.txt`, then `make.py`, `align.py`, the scenes in `src/`, `still.js` to look at them, `vids/<key>.fx` (sounds: `scene.cue+d sound gain [times step]`) and `vids/<key>.yt` (title, description, chapters). Then `./run.sh <key> [key to wait for]` does sound, film, file, check, text to paste and thumbnail. `!true: (1, 4)` in the text = the true sentences of the quiz.

Longer and more animated than the site videos (`../README`, "Our own videos"). Everything is drawn here: no course image, no borrowed music.

Before: in this folder, links to the models and lists of `../` (`kokoro-v1.0.onnx`, `voices-v1.0.bin`, `asr`, `tools`, and `boxes.json` from `../../labels/`), and Python 3.12.

1. **Text**: `vids/<key>.txt`. Facts from the chapter summary only. One `@draw <scene>` per scene, one sentence per line, `>> c@"word" cue` = a time mark on that word, `p 0.9` = a pause.
2. **Voice**: `python make.py <key>` (same models as `../make.py`), then `python align.py <key>`: time of each word from the real pauses -> `out/<key>.tl.json`. `python listen.py <key>` reads the voice back.
3. **Drawings**: `src/`. `scenes.js` draws the picture at a time t, and nothing depends on the picture before. `kit.js` = camera, labels, cards, subtitles. Worlds that can serve again: `ear.js` (the ear cut from the front), `side.js` (the head from the side, the bones from above), `room.js` (the tympanic cavity in real 3D, WebGL).
   A new video = `src/<key>.js` + `src/<key>.html` (copy `immune.*`), on top of the shared files: `base.js` (part cards, quiz, true/false, five things, end card) and `cells.js` (characters: cells, microbes, a person, a dog). `organs.js` = organs with a face, vessels, hospital things, tiles and rows. `people.js` = a person in any pose, and the things of first aid (load it after `organs.js`). `gal.js` draws them all on one sheet.
4. **Look**: `node still.js <key> sheet.jpg 5 12.5 walls.up+1 ...` = a sheet of frames; prints OUT (text outside the picture) and OVER (two texts on each other).
5. **Film**: `node film.js <key>` (4 pages at once, about 12 minutes) -> `out/<key>.h264`. After a small change, `node film.js <key> 6 7` films only the chunks 6 and 7 (15 s each).
6. **Sound**: `python audio.py <key>` = voice + music + small sounds -> `out/<key>.mix.wav`. The sounds are placed on the cue names of the scenes, so each video has its own `fx_<name>()` there.
7. **File**: `python mux.py <key>` (needs `pip install av`) -> `out/<key>.mp4`. Then `python check.py <key>`: number of images, frozen parts, flashes.

`youtube.md`, `youtube-immune.md`, `youtube-vestib.md` = title, description and chapters to paste.
