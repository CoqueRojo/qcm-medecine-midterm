"""Course slides for the slide viewer (SAM, 5 Dec 2026): every lecture named in build/summaries/sources.json is fetched from
Google Drive (the files are shared with "anyone with the link"), turned into one small WebP per slide, and listed in slides/decks.js.
usage: python3 -I build/slides.py [extra.json]   (from efm2/; decks already done are skipped)
extra.json: optional {"<site key>": ["file name", "drive id"]} for chapters that have no summary yet.
PowerPoint files are converted to PDF with LibreOffice first."""
import json, os, re, subprocess, sys, urllib.request, shutil
import pymupdf
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HERE, '..')
OUT = os.path.join(SITE, 'slides')
TMP = '/tmp/decks'
W, Q = 1920, 60
os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)

src = json.load(open(os.path.join(HERE, 'summaries', 'sources.json')))
for extra in sys.argv[1:]: src.update(json.load(open(extra)))
man_p = os.path.join(OUT, 'decks.js')
man = {}
if os.path.exists(man_p):
    t = open(man_p).read(); t = t[t.index('EFM2_DECKS'):]; man = json.loads(t[t.index('{'):t.rindex('}') + 1])

decks = {}
for k, v in src.items():
    if k.startswith('_') or not isinstance(v, list) or len(v) != 2: continue
    name, fid = v
    if fid.startswith('folder:') or not re.fullmatch(r'[\w-]{20,}', fid): continue
    decks.setdefault(fid, [name, []])[1].append(k)


def fetch(fid, name):
    ext = '.pptx' if name.lower().endswith('.pptx') else '.pdf'
    raw = os.path.join(TMP, fid + ext)
    if not os.path.exists(raw):
        url = f'https://drive.google.com/uc?export=download&id={fid}'
        req = urllib.request.Request(url, headers={'User-Agent': 'efm2-slides'})
        data = urllib.request.urlopen(req, timeout=180).read()
        if b'<html' in data[:2000].lower():  # big files: Drive asks to confirm
            m = re.search(rb'name="uuid" value="([^"]+)"', data)
            url = f'https://drive.usercontent.google.com/download?id={fid}&export=download&confirm=t' + (f'&uuid={m.group(1).decode()}' if m else '')
            data = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'efm2-slides'}), timeout=300).read()
        open(raw, 'wb').write(data)
    if ext == '.pdf': return raw
    pdf = os.path.join(TMP, fid + '.pdf')
    if not os.path.exists(pdf):
        subprocess.run(['soffice', '--headless', '--convert-to', 'pdf', '--outdir', TMP, raw], check=True, capture_output=True, timeout=600)
    return pdf


for fid, (name, keys) in sorted(decks.items(), key=lambda x: x[1][0]):
    d = fid[:12]
    if fid in man and os.path.isdir(os.path.join(OUT, d)):
        man[fid]['c'] = sorted(set(man[fid].get('c', []) + keys)); continue
    try:
        pdf = fetch(fid, name)
        doc = pymupdf.open(pdf)
    except Exception as e:
        print('FAIL', name, fid, e); continue
    od = os.path.join(OUT, d)
    shutil.rmtree(od, ignore_errors=True); os.makedirs(od)
    for i, p in enumerate(doc):
        z = W / p.rect.width
        pix = p.get_pixmap(matrix=pymupdf.Matrix(z, z), alpha=False)
        Image.frombytes('RGB', (pix.width, pix.height), pix.samples).save(os.path.join(od, f'{i + 1}.webp'), 'WEBP', quality=Q, method=6)
    man[fid] = dict(d=d, n=doc.page_count, f=name, c=sorted(keys))
    print('ok', name, doc.page_count, 'slides', sum(os.path.getsize(os.path.join(od, x)) for x in os.listdir(od)) // 1024, 'KB')

open(man_p, 'w').write('/* lecture decks for the slide viewer (written by build/slides.py): drive id -> {d: folder, n: slides, f: file name, c: chapters} */\n'
                       'window.EFM2_DECKS = ' + json.dumps(man, ensure_ascii=False) + ';\n')
print('decks', len(man))
