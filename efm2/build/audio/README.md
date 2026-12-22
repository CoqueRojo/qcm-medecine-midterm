# Audio lessons (`#/audio`)

One lesson per chapter. SAM, 22 Dec 2026: a real lesson, explained very well, "not just a reading". So nothing here reads the summary aloud: each lesson is written by hand.

## How to write a lesson (`lessons/<module>-<part>.txt`)

- Start with a question or a patient. One central image for the chapter. Cause, then effect. Every medical word is explained the first time.
- Simple English, short sentences, "we" and "you". Look-alikes side by side, the traps that were asked in the exam, and what can be deduced instead of learned.
- Questions on the way (`? …`, a silence of 4.5 s, then `= …`) and "Let's check together" at the end.
- Only facts of the course summary. About 1,000 words (6 to 8 minutes). No chapter code, no exam code.

## Make the files

```
node source.js /tmp/a                                   # the summaries as text, to write from
python lesson.py /tmp/a/chapters.json /tmp/a/les.json /tmp/a/src   # what the voice says, with checks (numbers not in the summary…)
python synth.py /tmp/a/les.json /tmp/a/les <model dir>  # mp3 + json; several can run at the same time, lessons already made are skipped
python publish.py /tmp/a/les.json /tmp/a/les            # copies to efm2/audio/ and writes index.js, only the parts that are complete
```

Voice: Kokoro 82M (Apache 2.0), `af_heart`, speed 0.95. The model dir holds `k.onnx` (model) and `voices.bin`, from the releases of `thewh1teagle/kokoro-onnx`.
Python: `kokoro-onnx`, `misaki[en]`, `onnxruntime`, `numpy`, and `ffmpeg`. About 1 minute of computing per minute of sound, per core.
`say.py`: units, signs and abbreviations as they are said. `pron.py`: the sound of medical words the voice gets wrong.

Test: `build/tests/audio.js`.
