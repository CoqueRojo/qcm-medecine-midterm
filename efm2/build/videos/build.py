#!/usr/bin/env python3
"""Build efm2/videos.js from picks.tsv (one line per video: chapter key, YouTube id, title, channel)
and yt.tsv (our own videos on our YouTube channel: only the poster is on the site) and clips.tsv (our own videos
kept on the site, written by build/clips/publish.py). A chapter with a video of ours shows only that one: its other
lines stay in picks.tsv.

A chapter key is <module>-<sub>-<chapter> as on the site (anat3-neuro-N4). Several lines with the
same key = the parts of one lesson, in that order. Each video was checked before it was added:
 - it exists and allows embedding (YouTube oEmbed / noembed answer with its title, no 401 error);
 - it is in English, from a known teaching channel, and it covers the chapter as the summary has it.
Run: python3 build/videos/build.py   (from efm2/)
"""
import json, os, re
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(os.path.dirname(here))
out = {}
for ln in open(os.path.join(here, 'picks.tsv'), encoding='utf8'):
    ln = ln.rstrip('\n')
    if not ln.strip() or ln.startswith('#'):
        continue
    key, vid, title, by = (ln.split('\t') + ['', '', '', ''])[:4]
    assert re.fullmatch(r'[A-Za-z0-9_-]{11}', vid), (key, vid)
    # "Neurology | Cerebellum Anatomy & Function" -> "Cerebellum Anatomy & Function"
    t = re.sub(r'^(Neurology|Renal|Musculoskeletal System|Endocrinology|Special Senses|Circulatory System|Metabolism|Endocrinology|Cardiovascular|Respiratory|Gastrointestinal|Musculoskeletal|Hematology|Immunology)\s*\|\s*', '', title.strip())
    t = re.sub(r'\s*-\s*(First Aid Training|Quick Anatomy)$', '', t)
    out.setdefault(key, []).append({'id': vid, 't': t, 'by': by.strip()})
# our own short videos: one per big chapter, so the parts of a chapter (N2a, N2b, N2c) share it
n_clips = 0
for ln in open(os.path.join(here, 'clips.tsv'), encoding='utf8'):
    if not ln.strip() or ln.startswith('#'):
        continue
    clip, v, mins, title, keys = ln.rstrip('\n').split('\t')
    for ext in ('mp4', 'webp'):
        assert os.path.exists(os.path.join(root, 'clips', clip + '.' + ext)), clip + '.' + ext
    n_clips += 1
    for key in keys.split():
        out[key] = [{'clip': clip, 'v': v, 'min': int(mins), 't': title}]
# our videos on YouTube (SAM, 31 Dec 2026): 'clip' names the poster, 'id' the YouTube video; 'soon' = said on the site, not published yet
n_yt, soon = 0, {}
for ln in open(os.path.join(here, 'yt.tsv'), encoding='utf8'):
    if not ln.strip() or ln.startswith('#'):
        continue
    clip, v, mins, title, keys, vid = ln.rstrip('\n').split('\t')
    for key in keys.split():
        if vid == 'soon':
            out.pop(key, None); soon[key] = title
            continue
        assert re.fullmatch(r'[A-Za-z0-9_-]{11}', vid), (clip, vid)
        assert os.path.exists(os.path.join(root, 'clips', clip + '.webp')), clip
        out[key] = [{'clip': clip, 'id': vid, 'v': v, 'min': int(mins), 't': title}]
    n_yt += vid != 'soon'
body = ',\n'.join(json.dumps(k) + ':' + json.dumps(v, ensure_ascii=False, separators=(',', ':')) for k, v in out.items())
js = '// Video lessons: our video of the chapter (clip + id = on our YouTube channel, clip alone = a file of the site), or a YouTube lesson (several = its parts). Built by build/videos/build.py from yt.tsv, clips.tsv and picks.tsv.\nwindow.EFM2_VIDS = {\n' + body + '\n};\n// our videos that are being made: chapter -> title\nwindow.EFM2_SOON = ' + json.dumps(soon, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(os.path.join(root, 'videos.js'), 'w', encoding='utf8').write(js)
print(len(out), 'chapters,', n_yt, 'of our videos on YouTube,', n_clips, 'on the site,', sum(len(v) for v in out.values() if 'by' in v[0]), 'YouTube lessons of others')
