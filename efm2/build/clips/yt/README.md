# Videos for YouTube (1080p, 60 images/s)

Three so far: `vids/middle-ear.txt` (ENT, the middle ear, 7 min 27), `vids/immune.txt` (Vital Functions H, the immune system, 8 min 22) and `vids/vestib.txt` (Physiology 2, the vestibular system, 5 min 55). Not on the site: the file goes to the project folder, `site-revision/videos-youtube/`.

Longer and more animated than the site videos (`../README`, "Our own videos"). Everything is drawn here: no course image, no borrowed music.

Before: in this folder, links to the models and lists of `../` (`kokoro-v1.0.onnx`, `voices-v1.0.bin`, `asr`, `tools`, and `boxes.json` from `../../labels/`), and Python 3.12.

1. **Text**: `vids/<key>.txt`. Facts from the chapter summary only. One `@draw <scene>` per scene, one sentence per line, `>> c@"word" cue` = a time mark on that word, `p 0.9` = a pause.
2. **Voice**: `python make.py <key>` (same models as `../make.py`), then `python align.py <key>`: time of each word from the real pauses -> `out/<key>.tl.json`. `python listen.py <key>` reads the voice back.
3. **Drawings**: `src/`. `scenes.js` draws the picture at a time t, and nothing depends on the picture before. `kit.js` = camera, labels, cards, subtitles. Worlds that can serve again: `ear.js` (the ear cut from the front), `side.js` (the head from the side, the bones from above), `room.js` (the tympanic cavity in real 3D, WebGL).
   A new video = `src/<key>.js` + `src/<key>.html` (copy `immune.*`), on top of the shared files: `base.js` (part cards, quiz, true/false, five things, end card) and `cells.js` (characters: cells, microbes, a person, a dog). `gal.js` draws them all on one sheet.
4. **Look**: `node still.js <key> sheet.jpg 5 12.5 walls.up+1 ...` = a sheet of frames; prints OUT (text outside the picture) and OVER (two texts on each other).
5. **Film**: `node film.js <key>` (4 pages at once, about 12 minutes) -> `out/<key>.h264`. After a small change, `node film.js <key> 6 7` films only the chunks 6 and 7 (15 s each).
6. **Sound**: `python audio.py <key>` = voice + music + small sounds -> `out/<key>.mix.wav`. The sounds are placed on the cue names of the scenes, so each video has its own `fx_<name>()` there.
7. **File**: `python mux.py <key>` (needs `pip install av`) -> `out/<key>.mp4`. Then `python check.py <key>`: number of images, frozen parts, flashes.

`youtube.md`, `youtube-immune.md`, `youtube-vestib.md` = title, description and chapters to paste.
