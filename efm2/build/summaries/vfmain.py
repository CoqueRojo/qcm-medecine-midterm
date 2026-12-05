"""Vital Functions revision book, parts A-C (PDF only, no sources): read each lesson back into the CH format of emit2.py.
usage: python3 -I vfmain.py <book.pdf> <out dump dir> <site efm2 dir>
An "Understand it" page and the summary sheet after it make one part (A1 ... C9) of the site chapter A, B or C."""
import sys, os, re, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pymupdf
from pdfkit import strip_lead, lines, Draw, Region, FigOut, Box, join, html, inside, rgb, esc

pdf, out, site = sys.argv[1:4]
os.makedirs(out, exist_ok=True)
doc = pymupdf.open(pdf)
fo = FigOut(pdf, os.path.join(site, 'sum', 'img', 'vf'), 'sum/img/vf', 'vfm')
PART = {'A': 'Neural', 'B': 'Cardiovascular', 'C': 'Respiratory'}
W = 561


def split_html(h):
    """Region HTML -> (figures, paragraphs, other blocks)"""
    figs = re.findall(r'<div class="fig">.*?</svg>(?:<div class="cap">.*?</div>)?</div>', h, re.S)
    for f in figs: h = h.replace(f, '')
    # the story is the long paragraphs; short ones are labels of a panel and stay with it
    paras = [p for p in re.findall(r'<p>(.*?)</p>', h, re.S) if len(re.sub(r'<[^>]+>', '', p)) >= 60]
    rest = re.sub(r'<p>(.*?)</p>', lambda m: '' if len(re.sub(r'<[^>]+>', '', m.group(1))) >= 60 else
                  ('' if len(re.sub(r'<[^>]+>|\s', '', m.group(1))) <= 2 else f'<p class="lbl">{m.group(1)}</p>'), h, flags=re.S)
    rest = re.sub(r'<div class="two">(?:<div></div>)+</div>', '', rest)
    return figs, paras, rest


def understand(pno):
    pg = doc[pno]; L = lines(pg); D = [Draw(d) for d in pg.get_drawings()]
    head = L[0].text.replace(' ', '')
    code = re.search(r'·([A-C]\d)', head).group(1)
    title = ' '.join(l.text for l in L if l.size >= 17)
    tl = max(l.y1 for l in L if l.size >= 17)
    wh = next(l for l in L if l.text.startswith('Where we are.'))
    wl = [l for l in L if abs(l.x0 - wh.x0) < 3 and abs(l.size - wh.size) < .3 and wh.y0 <= l.y0 < wh.y0 + 60]
    wl2 = [wl[0]]
    for l in wl[1:]:
        if l.y0 - wl2[-1].y1 < 6: wl2.append(l)
    where = re.sub(r'^<b>Where we are\.</b>\s*', '', join(wl2))
    top = wl2[-1].y1 + 4
    etag = None
    et = next((l for l in L if 'EXAM-TESTED' in l.text and l.y0 < 200), None)
    if et:
        n = next((l for l in L if re.fullmatch(r'\d+×', l.text) and abs(l.base - et.base) < 4), None)
        etl = [et]
        for l in L:
            if l is not n and etl[-1].y1 - 2 < l.y0 < etl[-1].y1 + 6 and l.size < 9.5 and l.x0 > et.x0 - 2: etl.append(l)
        etag = (re.sub(r'^.*EXAM-TESTED\s*', '', ' '.join(l.text for l in etl)).strip(), int(n.text[:-1]) if n else None)
        top = max(l.y1 for l in etl) + 4
    ntk = next((l for l in L if l.text.endswith('NUMBERS TO KNOW')), None)
    pic = next((l for l in L if l.text.startswith('Picture it.')), None)
    q0 = next(l for l in L if l.text.startswith('Before you turn the page'))
    bottom = (ntk.y0 - 8) if ntk else (pic.y0 - 6) if pic else q0.y0 - 6
    reg = Region(pg, pno, Box(30, top, W + 2, bottom), fo, None, L, D, small=9.8)
    figs, paras, rest = split_html(reg.blocks())
    cards = []
    if ntk:
        vals = [l for l in L if ntk.y1 < l.y0 < ntk.y1 + 30 and l.size >= 9.5]
        for v in vals:
            d = [l for l in L if v.y1 - 1 < l.y0 < v.y1 + 22 and l.x0 < v.x1 + 25 and l.x1 > v.x0 - 25 and l.size < 9]
            cards.append((esc(v.text), join(d, True)))
    picture = ''
    if pic:
        pl = [pic] + [l for l in L if abs(l.x0 - pic.x0) < 3 and pic.y1 - 1 < l.y0 < pic.y1 + 40 and l.y0 < q0.y0 - 4]
        picture = re.sub(r'^<b>Picture it\.</b>\s*', '', join(pl))
    nx = next(l for l in L if l.text.startswith('→ Next page'))
    ql = [l for l in L if q0.y1 < l.y0 < nx.y0 - 2 and not re.fullmatch(r'\d\.', l.text)]
    cya, cur = [], []
    for l in ql:
        if cur and l.y0 - cur[-1].y1 > 3: cya.append(join(cur)); cur = []
        cur.append(l)
    if cur: cya.append(join(cur))
    cya = [re.sub(r'^\d\.\s*', '', q) for q in cya]
    return dict(code=code, title=title, where=where, etag=etag, figs=figs, story=paras, extra=rest.strip(), ntk=cards, picture=picture, cya=cya)


def fiche(pno):
    pg = doc[pno]; L = lines(pg); D = [Draw(d) for d in pg.get_drawings()]
    hd = sorted([l for l in L if l.y0 < 60 and rgb(l.color) == (255, 255, 255) and l.size >= 14], key=lambda l: l.x0)
    code, title = hd[0].text, ' '.join(l.text for l in hd[1:])
    slides = next((l.text for l in L if l.y0 < 60 and l.text.startswith('Slide')), '')
    g0 = next(l for l in L if l.text.startswith('After this page you can'))
    gl = [g0] + [l for l in L if abs(l.x0 - g0.x0) < 3 and g0.y1 - 1 < l.y0 < g0.y1 + 30 and l.size == g0.size]
    goal = re.sub(r'^After this page you can:\s*', '', join(gl))
    memo0 = next((l for l in L if 'EXAM MEMO' in l.text or re.search(r'^\W*\s*MEMO\b', l.text)), None)
    in3 = next(l for l in L if l.text == 'IN 3 LINES')
    cues = sorted([d for d in D if d.rectlike and d.fill and 30 <= d.x0 <= 38 and 100 < d.w < 115 and d.h > 20], key=lambda d: d.y0)
    rows = []
    end = (memo0.y0 - 4) if memo0 else in3.y0 - 6
    for i, c in enumerate(cues):
        y0, y1 = c.y0 - 8, (cues[i + 1].y0 - 8 if i + 1 < len(cues) else end)
        cl = [l for l in L if l.x1 < 145 and y0 < l.y0 < y1]
        items = [d for d in D if d.rectlike and d.fill and 38 <= d.x0 <= 42 and d.w > 80 and y0 < d.y0 < y1]
        qs, tags = [], []
        chip = [l for l in cl if 'EXAM-TESTED' in l.text or re.fullmatch(r'(asked )?\d+×', l.text)]
        if chip:
            t = ' '.join(l.text for l in chip)
            m = re.search(r'(\d+)×', t)
            tags.append(['ex', '◎ EXAM-TESTED · asked ' + (m.group(1) + '×' if m else '')])
        for it in sorted(items, key=lambda d: d.y0):
            il = [l for l in cl if inside(l, it, 1.5) and l not in chip]
            if il: qs.append(' '.join(l.text for l in il))
        main = [l for l in L if l.x0 >= 145 and y0 < l.y0 < y1]
        h3 = next((l for l in main if l.size >= 11 and l.is_bold), None)
        h3l = [h3] if h3 else []
        for l in main:
            if h3l and l is not h3 and abs(l.size - h3.size) < .3 and abs(l.x0 - h3.x0) < 3 and -3 < l.y0 - h3l[-1].y1 < 5: h3l.append(l)
        top = h3l[-1].y1 + 1 if h3 else y0
        reg = Region(pg, pno, Box(146, y0 + 4, W + 2, y1), fo, None, L, D, small=7.6, skip=h3l)
        body = reg.blocks()
        rows.append(dict(title=' '.join(l.text for l in h3l), cues=qs, tags=tags, body=body, n=(int(re.search(r'(\d+)×', ' '.join(tags[0])).group(1)) if tags and re.search(r'(\d+)×', ' '.join(tags[0])) else None)))
    memo = ''
    if memo0:
        ml = [l for l in L if memo0.y0 - 1 <= l.y0 < in3.y0 - 4 and l.x0 < 60]
        lab = re.match(r'^\W*\s*(?:EXAM )?MEMO', ml[0].text).group(0)
        memo = join([strip_lead(ml[0], lab)] + ml[1:])
        memo = memo.replace('■', '<br>')
    il = [l for l in L if in3.y0 - 2 <= l.y0 < 800 and l.text != 'IN 3 LINES' and not l.text.startswith('Next →') and l.x0 < 60]
    return dict(code=code, title=title, slides=slides, goal=goal, rows=rows, memo=memo, in3=join(il, True))


def hot(u, f):
    out = []
    if u['etag'] and u['etag'][1]:
        out.append(f'<span class="tag ex">{u["etag"][1]}×</span> <u>{esc(u["etag"][0])}</u>')
    for r in f['rows']:
        if r['n']: out.append(f'<span class="tag ex">{r["n"]}×</span> <u>{esc(r["title"])}</u>')
    return out


pages = {}
for i, p in enumerate(doc):
    t = p.get_text()
    if re.match(r'\s*U N D E R S T\s?A N D', t): pages.setdefault('u', []).append(i)
done = []
for ui in pages['u']:
    u = understand(ui)
    f = fiche(ui + 1)
    assert f['code'] == u['code'], (u['code'], f['code'])
    code = u['code']
    extra = u['extra']
    if u['ntk']:
        extra += '<p class="lbl">Numbers to know</p><div class="cards">' + ''.join(f'<div class="card"><div class="v">{v}</div><div class="d">{d}</div></div>' for v, d in u['ntk']) + '</div>'
    C = dict(code=code, ch=code[0], title=u['title'], prof_name='Pr A. Haoudar',
             u_sub=f"{esc(f['title'])} · {esc(f['slides'])} · Part {code[0]}, {PART[code[0]]}",
             tags=[['ex', '◎ EXAM-TESTED · asked ' + str(u['etag'][1]) + '×']] if u['etag'] and u['etag'][1] else [],
             where=u['where'], figs=u['figs'], story=[['', p] for p in u['story']], picture=u['picture'], cya=u['cya'], prof=[],
             goal=f['goal'], hot=hot(u, f),
             secs=[dict(n=i + 1, title=esc(r['title']), key='', cue=r['cues'], tags=r['tags'], body=r['body']) for i, r in enumerate(f['rows'])],
             memo=f['memo'], trap='', in3=f['in3'], extra1=extra)
    json.dump(C, open(os.path.join(out, f'ch_{code.lower()}.json'), 'w'), ensure_ascii=False, indent=1)
    done.append(code)
    print(code, u['title'][:50], '| story', len(u['story']), 'figs', len(u['figs']), '| rows', len(f['rows']), [len(r['body']) for r in f['rows']], '| hot', len(C['hot']))
print('DONE', len(done))
