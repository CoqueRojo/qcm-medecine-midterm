"""Turn the chapters of a printed guide (dumped by dumpall.py) into efm2/sum/<mod>-<sub>-<code>.js.
usage: emit2.py <dump dir> <guide build dir> <site efm2 dir> <mod> <sub> [codes...]
Adds to each chapter: course slide crops, flashcards (cloze cards cut from the guide's own sentences),
and the exam radar (the guide's hot list, with its past-question counts)."""
import sys, json, re, os, shutil, glob, html
dump, build, site, mod, sub = sys.argv[1:6]
only = set(sys.argv[6:])
SRC = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sources.json')))
imgdir = os.path.join(site, 'sum', 'img', sub); os.makedirs(imgdir, exist_ok=True)

COPIED = set()
def trim(src, dst):
    """Copy an image, cutting the white margins baked in by the print layout; cap the width at 900 px."""
    from PIL import Image, ImageChops
    if not src.lower().endswith(('.jpg', '.jpeg', '.png', '.webp')):
        shutil.copy(src, dst); return
    im = Image.open(src); im.load()
    rgb = im.convert('RGB')
    bg = Image.new('RGB', rgb.size, (255, 255, 255))
    box = ImageChops.difference(rgb, bg).convert('L').point(lambda v: 255 if v > 18 else 0).getbbox()
    if box and (box[2] - box[0]) * (box[3] - box[1]) < rgb.size[0] * rgb.size[1] * 0.97:
        pad = 4; box = (max(0, box[0] - pad), max(0, box[1] - pad), min(rgb.size[0], box[2] + pad), min(rgb.size[1], box[3] + pad))
        rgb = rgb.crop(box)
    if rgb.size[0] > 900: rgb = rgb.resize((900, round(rgb.size[1] * 900 / rgb.size[0])), Image.LANCZOS)
    rgb.save(dst, quality=84, optimize=True)

def copyimg(name):
    p = os.path.join(build, 'img', name)
    if not os.path.exists(p): p = os.path.join(build, name)
    dst = os.path.join(imgdir, os.path.basename(name))
    if dst not in COPIED:
        COPIED.add(dst); trim(p, dst)
    return f'sum/img/{sub}/{os.path.basename(name)}'

def inline_svg(name):
    p = os.path.join(build, 'img', name)
    if not os.path.exists(p): p = os.path.join(build, name)
    t = open(p).read()
    if '<text' not in t:  # a page crop with its letters drawn as paths: keep it as an image
        return f'<img src="{copyimg(name)}" alt="">'
    t = re.sub(r'<\?xml[^>]*\?>|<!DOCTYPE[^>]*>', '', t).strip()
    return t

def fix(h):
    if not isinstance(h, str): return h
    # drawings saved as .svg files are put inline, so the label quiz and "Name it" can use them
    h = re.sub(r'<img src="(?:img/)?([^"]+\.svg)"[^>]*>', lambda m: inline_svg(m.group(1)), h)
    h = re.sub(r'<img src="(?:img/)?([^"]+)"', lambda m: f'<img src="{copyimg(m.group(1))}" alt=""', h)
    h = re.sub(r'<colgroup>.*?</colgroup>', '', h, flags=re.S)
    # inline styles come from the print layout (mm sizes): drop them outside drawings
    parts = re.split(r'(<svg.*?</svg>)', h, flags=re.S)
    for i in range(0, len(parts), 2):
        p = parts[i]
        p = re.sub(r'<div style="height:[^"]*"></div>', '', p)
        p = re.sub(r'<div style="margin[^"]*"></div>', '', p)
        p = re.sub(r'(<(?:div|table|td|th|tr|p|img|ol|ul|li|col|span|b)\b[^>]*?)\s+style="[^"]*"', r'\1', p)
        parts[i] = p
    for i in range(1, len(parts), 2):
        # a cubic curve given only 2 points (a slip in one guide drawing) is drawn as a quadratic one
        parts[i] = re.sub(r'C(\s*-?[\d.]+,-?[\d.]+\s+-?[\d.]+,-?[\d.]+)\s*(?=[A-Za-z])', r'Q\1 ', parts[i])
    return ''.join(parts)

def walk(x):
    if isinstance(x, dict): return {k: walk(v) for k, v in x.items()}
    if isinstance(x, list): return [walk(v) for v in x]
    return fix(x)

def labels(s): return tuple(re.findall(r'>([^<>]+)</t(?:ext|span)>', s))

def plain(h): return html.unescape(re.sub(r'<[^>]+>', '', h or '')).strip()

STOP = {'not', 'no', 'only', 'all', 'both', 'never', 'always', 'and', 'or', 'false', 'true', 'one', 'two', 'yes'}
def cloze_units(C):
    units = []  # (context, html)
    for t, x in C.get('story', []): units.append((plain(t) or plain(C.get('title', '')), x))
    for x in C.get('prof', []): units.append(('The prof stressed', x))
    for s in C.get('secs', []):
        for li in re.findall(r'<li>(.*?)</li>', s.get('body', ''), re.S): units.append((plain(s.get('title', '')), li))
        if s.get('key'): units.append((plain(s.get('title', '')), s['key']))
    for p in re.findall(r'<p>(.*?)</p>', C.get('memo', ''), re.S):
        if 'NOT' not in p: units.append(('Exam memo', p))
    for sent in re.split(r'(?<=\.)\s+', C.get('in3', '')): units.append(('In 3 lines', sent))
    return units

def cards(C):
    out, seen = [], set()
    for ctx, u in cloze_units(C):
        u = re.sub(r'<span class="chip[^"]*">(.*?)</span>', r'<i class="cx">\1</i> ', u)
        if len(plain(u)) > 320:
            # keep the sentence that holds the first good span
            sents = re.split(r'(?<=[.;])\s+', u)
        else: sents = [u]
        for s in sents:
            best = None
            for m in re.finditer(r'<(r|g|b|u)>(.*?)</\1>', s, re.S):
                a = plain(m.group(2))
                if not (3 <= len(a) <= 45) or not re.search(r'[A-Za-z]{2}', a) or a.lower() in STOP: continue
                rest = plain(s[:m.start()] + s[m.end():])
                if len(rest) < 25 or len(rest.split()) < 5: continue
                rank = {'r': 0, 'g': 1, 'u': 2, 'b': 3}[m.group(1)]
                if best is None or rank < best[0]: best = (rank, m, a)
            if not best: continue
            _, m, a = best
            k = a.lower()
            if k in seen: continue
            seen.add(k)
            front = s[:m.start()] + '<span class="blank">?</span>' + s[m.end():]
            out.append({'c': ctx, 'f': front.strip(), 'a': m.group(2).strip(), 'x': s.strip()})
            break
    return out[:40]

def radar(C):
    out = []
    for x in C.get('hot', []):
        m = re.search(r'<span class="tag (\w+)">\s*([^<]*)</span>', x)
        n = None; kind = 'ex'
        if m:
            kind = m.group(1); mm = re.search(r'(\d+)\s*×', m.group(2)); n = int(mm.group(1)) if mm else None
        body = re.sub(r'<span class="tag[^"]*">[^<]*</span>', '', x).strip()
        srcm = re.search(r'\[([^\]]+)\]\s*$', body)
        src = srcm.group(1) if srcm else ''
        if srcm: body = body[:srcm.start()].strip()
        out.append({'n': n, 'k': kind, 't': body, 's': src, 'tag': plain(m.group(2)) if m else ''})
    return out

done = []
for f in sorted(glob.glob(os.path.join(dump, 'ch_*.json'))):
    C = json.load(open(f))
    code = C['code']
    if only and code not in only: continue
    key = f'{mod}-{sub}-{code}'
    if key not in SRC: print('NO SOURCE', key); continue
    sf, sid = SRC[key]
    url = ('https://drive.google.com/drive/folders/' + sid[7:]) if sid.startswith('folder:') else f'https://drive.google.com/file/d/{sid}/view'
    C = walk(C)
    sl = [{'img': copyimg(re.sub(r'^img/', '', s[0])), 'cap': s[2]} for s in (C.get('slides') or []) if isinstance(s, list)]
    out = dict(mod=mod, sub=sub, code=code)
    if C.get('ch'): out['ch'] = C['ch']  # a part (E1) of a bigger site chapter (E)
    out.update(title=C['title'], prof=C.get('prof_name', ''), sub_t=re.sub(r'<b[^>]*>Source:[^<]*</b>,?\s*', '', C.get('u_sub', '')),
               src=dict(file=sf, url=url), tags=C.get('tags', []), where=C['where'], figs=C['figs'], slides=sl,
               story=C['story'], chain_t=C.get('chain_t', ''), chain=C.get('chain', []), picture=C['picture'], cya=C['cya'], prof_said=C['prof'],
               goal=C['goal'], radar=radar(C), secs=C['secs'], extra=[x for x in (C.get('extra1'), C.get('extra2')) if x and plain(x)],
               memo=C['memo'], trap=C['trap'], in3=C['in3'], cards=cards(C),
               nfigs=[f'<div class="fig">{s}</div>' for x in C['secs'] for s in re.findall(r'<svg.*?</svg>', x.get('body', ''), re.S)
                      if re.sub(r'^<svg[^>]*>', '', s) not in ''.join(C['figs']) and labels(s) not in [labels(f) for f in C['figs']]])  # same drawing twice: once is enough
    path = os.path.join(site, 'sum', f'{key}.js')
    open(path, 'w').write('EFM2.sum(' + json.dumps(out, ensure_ascii=False) + ');\n')
    done.append(code)
    print(key, os.path.getsize(path) // 1024, 'KB', 'cards', len(out['cards']), 'radar', len(out['radar']), 'slides', len(sl))
print('DONE', ' '.join(done))

# list of ready chapters, read by app.js (window.EFM2_SUMS)
ready, parts = {}, {}
for p in sorted(glob.glob(os.path.join(site, 'sum', '*.js'))):
    b = os.path.basename(p)[:-3]
    if b == 'ready': continue
    m_, s_, c_ = b.split('-', 2)
    ready.setdefault(m_ + '-' + s_, []).append(c_)
    head = open(p).read(600)
    pm = re.match(r'EFM2\.sum\(\{"mod": "[^"]*", "sub": "[^"]*", "code": "[^"]*", "ch": "([^"]*)", "title": "((?:[^"\\]|\\.)*)"', head)
    if pm: parts.setdefault(m_ + '-' + s_, {})[c_] = [pm.group(1), json.loads('"' + pm.group(2) + '"')]
open(os.path.join(site, 'sum', 'ready.js'), 'w').write('/* chapters that have an interactive summary (written by build/summaries/emit2.py) */\nwindow.EFM2_SUMS = ' + json.dumps(ready) + ';\n'
    '/* parts of a site chapter: code -> [chapter, title] */\nwindow.EFM2_SUMPARTS = ' + json.dumps(parts, ensure_ascii=False) + ';\n')
