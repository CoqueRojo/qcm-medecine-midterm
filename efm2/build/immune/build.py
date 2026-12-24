#!/usr/bin/env python3
"""Vital Functions, chapter H "Immune system" (lecture given by SAM on 24 Dec 2026, 44 slides, not on his Drive).

    python3 build/immune/build.py      (from efm2/)

Puts the chapter and the questions of questions.txt in data/vf.js. No question of Pr Haoudar on this lecture was found in
her past papers: these are real exam questions of another module, Immunology (Pr Akarid, Pr Guessous). They carry "im": 1,
so the site says so (whoTag in app.js), "Most asked" does not count them and the final papers do not use them.
slides.py cleaned the images of the slides (no logo, no name of the school, no typed notes): slides/vf-immune/."""
import json, pathlib, re
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parent.parent
CH, DECK, FILE = {'id': 'H', 'sub': 'vf', 't': 'Immune system'}, 'vf-immune', 'Immune System Functions'
f = ROOT / 'data' / 'vf.js'; s = f.read_text(); i, j = s.index('EFM2.add(') + 9, s.rindex(')')
d = json.loads(s[i:j])
qs, cur = [], None
for ln, l in enumerate((HERE / 'questions.txt').read_text().splitlines(), 1):
    l = l.strip()
    if not l or l.startswith('//'): continue
    k, v = (l[0], l[1:].strip()) if l[0] in '+-' else (l[0], l[2:].strip())
    if k == 'F':
        cur = {'id': '', 'sub': 'vf', 'ch': 'H', 'src': ['Immunology · ' + x.strip() for x in v.split('|')], 'cat': 'set', 'im': 1, 'q': '', 'o': [], 'a': [], 'e': '', 'ks': ''}
        qs.append(cur)
    elif k == 'K': cur['ks'] = v
    elif k == 'Q': cur['q'] = v
    elif k == '+': cur['a'].append(len(cur['o'])); cur['o'].append(v)
    elif k == '-': cur['o'].append(v)
    elif k == 'E': cur['e'] = v
    elif k == 'S': cur['img'] = {'sls': [{'p': f'efm2/slides/{DECK}/{n}.webp', 'cap': f'{FILE}, slide {n}'} for n in re.findall(r'\d+', v)]}
    else: raise SystemExit(f'line {ln}: {l}')
for n, q in enumerate(qs, 1):
    q['id'] = f'vfim{n:02d}'
    assert len(q['o']) == 4 and 1 <= len(q['a']) <= 3 and q['q'] and q['e'] and q['ks'] in ('off', 'sl') and q['img'], q
    q['ad'] = 'A real exam question of the Immunology module (other profs), not of Pr Haoudar. The paper had 5 options; one is left out here' + ('.' if q['ks'] == 'off' else ', and it had no official key: the answer comes from the course.')
assert len({q['q'] for q in qs}) == len(qs)
d['chapters'] = [c for c in d['chapters'] if c['id'] != 'H']; d['chapters'].insert([c['id'] for c in d['chapters']].index('G') + 1, CH)
d['q'] = [q for q in d['q'] if not q['id'].startswith('vfim')]
last = max(k for k, q in enumerate(d['q']) if q['ch'] == 'G') + 1
d['q'][last:last] = qs
f.write_text(s[:i] + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + s[j:])
print(len(qs), 'questions of the Immunology module ·', len({x for q in qs for x in q['src']}), 'places in the papers')
