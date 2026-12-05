"""Dump the Vital Functions supplement (parts E-G, built with its own lib.py) into the CH format read by emit2.py.
usage: python3 -I vfsup_dump.py <supplement source dir> <out dir>
Each "Understand it" page + its summary sheet (fiche) becomes one chapter part (E1, E2 ...) of a site chapter (E, F, G).
The book's markup is mapped to the site's: key words -> <r>, green terms -> <g>, yellow sentences -> <y>."""
import sys, os, json, re, importlib
src, out = sys.argv[1:3]
sys.path.insert(0, src)
os.makedirs(out, exist_ok=True)
import lib

CAP = {}


def understand(code, title, nstars, where, story, etag=None, fig='', ntk=None, picture='', questions=(), nxt='', extra='', story_cols=False):
    CAP.setdefault(code, {}).update(u=dict(title=title, where=where, story=list(story), etag=etag, fig=fig, ntk=ntk or [],
                                           picture=picture, cya=list(questions), extra=extra))
    return lib.Page('', 'pn')


def fiche(code, title, slides, nstars, goal, rows, memo='', in3='', nxt='', fs=None, memo_label=''):
    rs = []
    for r in rows:
        cues, h3, body = r[:3]
        o = r[3] if len(r) > 3 else {}
        rs.append(dict(cues=list(cues), h3=h3, body=body, xt=o.get('xt')))
    CAP.setdefault(code, {}).update(f=dict(title=title, slides=slides, goal=goal, rows=rs, memo=memo, in3=in3))
    return lib.Page('', 'pn')


lib.understand, lib.fiche = understand, fiche
for n in ['ch_e', 'ch_e2', 'ch_e3', 'ch_e4', 'ch_f', 'ch_f3', 'ch_f5', 'ch_g', 'ch_g3', 'ch_g5']:
    m = importlib.import_module(n)
    m.understand, m.fiche = understand, fiche
    m.pages()


def site(h):
    """book classes -> site classes"""
    if not h: return h
    h = re.sub(r'<span class="stars">.*?</span></span>', '', h)
    for cls, tag in (('k', 'r'), ('t', 'g'), ('h', 'y'), ('cc', 'b')):
        h = re.sub(rf'<span class="{cls}">(.*?)</span>', rf'<{tag}>\1</{tag}>', h, flags=re.S)
    h = h.replace('<table class="tb">', '<table class="t">').replace('<table class="tb plain numt">', '<table class="t">')
    h = h.replace('<ul class="b">', '<ul>')
    h = h.replace('class="figcap"', 'class="cap"')
    h = h.replace('<div class="chain">', '<div class="flow">')
    h = h.replace('<div class="minicards">', '<div class="cards">').replace('<div class="mc">', '<div class="card">')
    h = re.sub(r'<div class="(trap|rem|clin|cwp)"><span class="p0">([^<]*)</span>', r'<div class="xb \1"><b class="xl">\2</b>', h)
    h = re.sub(r'<span class="p0">([^<]*)</span>', r'<b class="xl">\1</b>', h)
    h = h.replace('<span class="sq">■</span>', '<br>').replace('<span class="not">', '<span class="no">')
    return h


PART = {'E': 'Digestive', 'F': 'Endocrine', 'G': 'Renal'}
PAPER = r'(?:JAN(?:UARY)? 2023|MT OCT 2023|MT 2025|OCT 2023)'


def qcount(refs):
    n = 0
    for a, b in re.findall(r'Q(\d+)(?:\s*[–-]\s*(\d+))?', refs):
        n += (int(b) - int(a) + 1) if b else 1
    return n


def hot_item(text, fallback):
    """'JAN 2023 Q17 (other causes): viral, shock' -> radar item with the paper references kept apart"""
    refs = re.findall(PAPER + r'\s+Q\d+(?:\s*[–-]\s*\d+)?(?:\s*·\s*Q?\d+)*', text)
    rest = text
    for r in refs: rest = rest.replace(r, '')
    rest = re.sub(r'^[\s·—:,-]+|[\s·—:,-]+$', '', rest).strip()
    rest = re.sub(r'^\((.*)\)', r'\1', rest).strip(' :')
    n = qcount(' '.join(refs)) or None
    return f'<span class="tag ex">{n}×</span> <u>{rest or fallback}</u> [{" · ".join(refs)}]' if n else None


for code, c in CAP.items():
    u, f = c.get('u'), c.get('f')
    if not (u and f): print('incomplete', code); continue
    story = []
    for p in u['story']:
        story.append(['', site(p)])  # the book's story paragraphs have no titles
    hot = []
    if u['etag']:
        h = hot_item(u['etag'][1] + ' ' + u['etag'][0], u['etag'][0])
        if h: hot.append(h)
    secs = []
    for i, r in enumerate(f['rows']):
        tags = []
        if r['xt']:
            tags.append(['ex', '◎ EXAM-TESTED · ' + re.split(r'\s[(—:]', r['xt'])[0]])
            h = hot_item(r['xt'], re.sub(r'<[^>]+>', '', r['h3'] or ''))
            if h: hot.append(h)
        secs.append(dict(n=i + 1, title=site(r['h3'] or ''), key='', cue=r['cues'], tags=tags, body=site(r['body'])))
    extra = ''
    if u['ntk']:
        extra = ('<p class="lbl">Numbers to know</p><div class="cards">' +
                 ''.join(f'<div class="card"><div class="v">{v}</div><div class="d">{d}</div></div>' for v, d in u['ntk']) + '</div>')
    C = dict(code=code, ch=code[0], title=u['title'], prof_name='Pr A. Haoudar',
             u_sub=f"{f['title']} · {f['slides']} · Part {code[0]}, {PART[code[0]]}",
             tags=[['ex', '◎ EXAM-TESTED · ' + u['etag'][1]]] if u['etag'] else [],
             where=site(u['where']), figs=[site(u['fig'])] if u['fig'] else [], story=story, picture=site(u['picture']),
             cya=[site(q) for q in u['cya']], prof=[], goal=site(f['goal']), hot=hot, secs=secs,
             memo=site(f['memo']), trap='', in3=site(f['in3']), extra1=site(u['extra']) + extra)
    json.dump(C, open(os.path.join(out, f'ch_{code.lower()}.json'), 'w'), ensure_ascii=False, indent=1)
    print(code, u['title'], '| rows', len(secs), '| hot', len(hot))
