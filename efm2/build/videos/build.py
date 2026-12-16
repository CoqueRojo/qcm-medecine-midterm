#!/usr/bin/env python3
"""Build efm2/videos.js from picks.tsv (one line per video: chapter key, YouTube id, title, channel).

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
body = ',\n'.join(json.dumps(k) + ':' + json.dumps(v, ensure_ascii=False, separators=(',', ':')) for k, v in out.items())
js = '// Video lessons: one YouTube lesson per chapter (several = its parts). Built by build/videos/build.py from picks.tsv.\nwindow.EFM2_VIDS = {\n' + body + '\n};\n'
open(os.path.join(root, 'videos.js'), 'w', encoding='utf8').write(js)
print(len(out), 'chapters,', sum(len(v) for v in out.values()), 'videos')
