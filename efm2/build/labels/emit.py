"""final.json + crops of build.py -> efm2/labels/: the images, labels/index.js (loaded with the site, counts only) and
labels/anat3.js (boxes and answers, loaded when a diagram page is opened).
Run: python3 emit.py <work folder of build.py> (default /tmp/lab), from this folder."""
import json, os, re, shutil, sys
W = sys.argv[1] if len(sys.argv) > 1 else '/tmp/lab'
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(HERE, '..', '..'); OUT = os.path.join(SITE, 'labels')
SUB = {'N': 'neuro', 'E': 'ent', 'F': 'mx', 'O': 'mx'}
D = json.load(open(f'{W}/final.json')); S = json.load
R = [json.load(open(f"{W}/crop/{d['k']}.json")) for d in D]
nat = lambda s: [int(x) if x.isdigit() else x for x in re.split(r'(\d+)', s)]
rows = []
for d, r in zip(D, R):
    b = [[round(v * 1e4) for v in (x0, y0, x1 - x0, y1 - y0)] for x0, y0, x1, y1 in d['b']]
    e = {'k': d['k'], 'c': SUB[r['ch'][0]] + '-' + r['ch'], 't': d['t'], 'w': d['w'], 'h': d['h'], 'n': r['n'], 'b': b, 'a': d['a']}
    if os.path.exists(os.path.join(SITE, 'slides', r['d'], f"{r['n']}.webp")): e['d'] = r['d']
    x = [i for i, h in enumerate(d['hide']) if h]
    if x: e['x'] = x          # covered but not asked
    rows.append(e)
order = {'neuro': 0, 'ent': 1, 'mx': 2}
rows.sort(key=lambda e: (order[e['c'].split('-')[0]], nat(e['c']), e['n'], e['k']))
os.makedirs(OUT + '/t', exist_ok=True)
keep = {e['k'] + '.webp' for e in rows}
for p in ('', '/t'):
    for f in os.listdir(OUT + p):
        if f.endswith('.webp') and f not in keep: os.remove(OUT + p + '/' + f)
    for f in keep: shutil.copyfile(f'{W}/out{p}/{f}', OUT + p + '/' + f)
js = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
open(OUT + '/anat3.js', 'w').write('/* label the diagrams, Anatomy 3 (written by build/labels/emit.py): boxes in 1/10000 of the image */\n(window.EFM2_LABELS=window.EFM2_LABELS||{}).anat3=[\n' + ',\n'.join(js(e) for e in rows) + '\n];\n')
ix = {}
for e in rows: ix.setdefault(e['c'], []).append([e['k'], len(e['a']) - len(e.get('x', []))])
open(OUT + '/index.js', 'w').write('/* label the diagrams: the diagrams of each chapter and how many labels they ask (written by build/labels/emit.py) */\nwindow.EFM2_LABIX={"anat3":' + js(ix) + '};\n')
print(len(rows), 'diagrams', sum(len(e['a']) - len(e.get('x', [])) for e in rows), 'labels asked')
