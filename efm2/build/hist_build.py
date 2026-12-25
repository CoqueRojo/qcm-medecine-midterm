#!/usr/bin/env python3
"""History and Art of Medicine (Pr M. Fourtassi, 2026-27): the module skeleton and the two booklets.

usage (from efm2/): python3 -I build/hist_build.py [<History booklet.pdf> <Art booklet.pdf>]
- always writes data/hist.js: sub-modules and chapters (no question here: the 15 of the Midterm 2025-26 are in data/mid25.js;
  the AI questions are in build/ai/hist-<sub>.txt -> python3 build/ai_build.py hist -> data/ai-hist.js)
- with the two PDFs (SAM sent them on 17 Dec 2026; copies in the project files, folder hist-art/): renders one WebP
  per booklet page in slides/hist-book/ and slides/hist-art/ and lists them in slides/decks.js.
  The booklets are not on Drive in this version, so their decks carry nd=1 (no Drive link) and u='Page'.
"""
import glob, json, os, subprocess, sys, tempfile
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HERE, '..')
W, Q = 960, 55

SUBS = [
    {'id': 'his', 'title': 'History of Medicine', 'prof': 'Pr M. Fourtassi', 'color': '#7d5a1a'},
    {'id': 'art', 'title': 'Art & Medicine', 'prof': 'Pr M. Fourtassi', 'color': '#5b4a9e'},
]
# chapter -> (sub, title, first page, last page) in its booklet
CHAPTERS = [
    ('H0', 'his', 'Why study the history of medicine?', 3, 6),
    ('H1', 'his', 'History of anatomy', 7, 14),
    ('H2', 'his', 'History of physiology', 15, 24),
    ('H3', 'his', 'History of pathology', 25, 36),
    ('H4', 'his', 'History of pharmacology', 37, 45),
    ('H5', 'his', 'Epidemics in history', 46, 54),
    ('H6', 'his', 'History of medical technology', 55, 60),
    ('H7', 'his', 'History of surgery', 61, 67),
    ('A0', 'art', 'Why study art in medicine?', 3, 5),
    ('A1', 'art', 'The art of observation', 6, 11),
    ('A2', 'art', 'The art of storytelling', 12, 16),
    ('A3', 'art', 'The art of listening, seeing and feeling', 17, 20),
    ('A4', 'art', 'Emotional intelligence: caring for the self, understanding others', 21, 34),
]
BOOKS = {'his': ('hist-book', 'History of Medicine booklet 2026-27.pdf'), 'art': ('hist-art', 'Art & Medicine booklet 2026-27.pdf')}


def write_data():
    d = {'id': 'hist', 'title': 'History and Art of Medicine', 'fr': 'Histoire et art de la médecine', 'date': '2027-01-18T11:00:00+01:00',
         'subs': SUBS, 'chapters': [{'id': c, 'sub': s, 't': t} for c, s, t, a, b in CHAPTERS], 'q': []}
    js = '/* History and Art of Medicine: sub-modules and chapters (build/hist_build.py). The questions are in data/mid25.js (Midterm 2025-26, History) and data/ai-hist.js (AI) */\n'
    js += 'EFM2.add(' + json.dumps(d, ensure_ascii=False) + ');\n'
    open(os.path.join(SITE, 'data', 'hist.js'), 'w', encoding='utf-8').write(js)
    print('data/hist.js', len(CHAPTERS), 'chapters')


def render(pdf, folder):
    od = os.path.join(SITE, 'slides', folder)
    os.makedirs(od, exist_ok=True)
    for f in glob.glob(os.path.join(od, '*.webp')): os.remove(f)
    with tempfile.TemporaryDirectory() as t:
        subprocess.run(['pdftoppm', '-scale-to-x', str(W), '-scale-to-y', '-1', '-png', pdf, os.path.join(t, 'p')], check=True)
        fs = sorted(glob.glob(os.path.join(t, 'p-*.png')), key=lambda x: int(x.rsplit('-', 1)[1][:-4]))
        for i, f in enumerate(fs):
            Image.open(f).convert('RGB').save(os.path.join(od, f'{i + 1}.webp'), 'WEBP', quality=Q, method=6)
    return len(fs)


def write_decks(pdfs):
    man_p = os.path.join(SITE, 'slides', 'decks.js')
    t = open(man_p, encoding='utf-8').read(); t = t[t.index('EFM2_DECKS'):]
    man = json.loads(t[t.index('{'):t.rindex('}') + 1])
    for sub, pdf in zip(('his', 'art'), pdfs):
        folder, name = BOOKS[sub]
        n = render(pdf, folder)
        man[folder] = dict(d=folder, n=n, f=name, c=[f'hist-{sub}-{c}' for c, s, *_ in CHAPTERS if s == sub], nd=1, u='Page')
        kb = sum(os.path.getsize(x) for x in glob.glob(os.path.join(SITE, 'slides', folder, '*.webp'))) // 1024
        print(folder, n, 'pages', kb, 'KB')
    open(man_p, 'w', encoding='utf-8').write('/* lecture decks for the slide viewer (written by build/slides.py): drive id -> {d: folder, n: slides, f: file name, c: chapters} */\n'
                                             'window.EFM2_DECKS = ' + json.dumps(man, ensure_ascii=False) + ';\n')


def write_ready():
    """sum/ready.js lists the chapters that have a summary: add the History and Art ones written so far (sum/hist-*.js)."""
    p = os.path.join(SITE, 'sum', 'ready.js')
    lines = open(p, encoding='utf-8').read().split('\n')
    i = next(k for k, l in enumerate(lines) if l.startswith('window.EFM2_SUMS = '))
    sums = json.loads(lines[i][len('window.EFM2_SUMS = '):].rstrip(';'))
    for sub in ('his', 'art'):
        have = [c for c, s, *_ in CHAPTERS if s == sub and os.path.exists(os.path.join(SITE, 'sum', f'hist-{sub}-{c}.js'))]
        if have: sums[f'hist-{sub}'] = have
        else: sums.pop(f'hist-{sub}', None)
    lines[i] = 'window.EFM2_SUMS = ' + json.dumps(sums, ensure_ascii=False) + ';'
    open(p, 'w', encoding='utf-8').write('\n'.join(lines))
    print('sum/ready.js', {k: len(v) for k, v in sums.items() if k.startswith('hist')})


if __name__ == '__main__':
    write_data()
    write_ready()
    if len(sys.argv) == 3:
        write_decks(sys.argv[1:3])
