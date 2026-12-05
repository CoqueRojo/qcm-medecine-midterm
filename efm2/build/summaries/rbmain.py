"""Physiology 2 learning guides of Pr Dinh-Xuan (Renal, Bioenergetics; PDF only): read each chapter back into the CH format of emit2.py.
usage: python3 -I rbmain.py <guide.pdf> <out dump dir> <site efm2 dir> <img prefix>
Each chapter is an "UNDERSTAND IT" page + a "SUMMARY" sheet (R1 ... R6, B1 ... B5b); RX is one "CLASS 2026" page.
Panels (a filled box with a small bold capital label at its top-left) give the fixed parts; the rest of the page goes through pdfkit.Region."""
import sys, os, re, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pymupdf
from pdfkit import strip_lead, lines, Draw, Region, FigOut, Box, join, inside, overlap, rgb, esc

pdf, out, site, prefix = sys.argv[1:5]
os.makedirs(out, exist_ok=True)
doc = pymupdf.open(pdf)
fo = FigOut(pdf, os.path.join(site, 'sum', 'img', 'phy2'), 'sum/img/phy2', prefix)
W, FOOT = 568, 805
LAB = re.compile(r"^[A-Z][A-Z0-9 ,?’'&/·—–-]*[A-Z?]")


def labkey(t):
    m = LAB.match(t)
    return m.group(0).strip(' —–-·') if m else ''


class Panel:
    def __init__(self, lab, box, ls, bullets):
        self.lab, self.key, self.box, self.ls, self.bullets = lab, labkey(lab.text), box, ls, bullets

    def __repr__(self): return f'P[{self.key} {self.box}]'


KNOWN = ('REAL EXAM QUESTION', 'PRACTICE QUESTION', 'IN 3 LINES', 'NEXT', 'EXAM HOT LIST', 'EXAM MEMO', 'TRAP', 'IN CLASS', 'CLASS MCQS')


def panels(pg, L, D, lsz):
    """labelled panels of a page, top to bottom (lsz: size of the small header line; labels are the same size)"""
    rects = [d for d in D if d.rectlike and d.fill and d.w > 100 and d.h > 25]
    labs = [l for l in L if l.is_bold and -.1 <= l.size - lsz <= .45 and len(re.sub(r'[^A-Z]', '', labkey(l.text))) >= 4 and l.y0 > 55 and l.y1 < FOOT]
    out = []
    for l in labs:
        own = [r for r in rects if inside(l, r, 1) and l.y0 - r.y0 < 14 and l.x0 - r.x0 < 14]
        row = [m for m in labs if m is not l and abs(m.y0 - l.y0) < 4]
        if not own and not row and not labkey(l.text).startswith(KNOWN): continue  # a heading inside the page: left to Region
        if own:
            r = min(own, key=lambda r: r.w * r.h)
            box = Box(r.x0, r.y0, r.x1, r.y1)
        else:  # a label without a box: down to the next label or box under it, right to the next label on its row
            right = [m.x0 for m in labs if m is not l and abs(m.y0 - l.y0) < 4 and m.x0 > l.x0] + [r.x0 for r in rects if r.y0 < l.y1 + 30 < r.y1 and r.x0 > l.x1]
            x1 = min(right) - 4 if right else W
            below = [m.y0 for m in labs if m.y0 > l.y1 + 2 and m.x0 < x1 and m.x1 > l.x0] + [r.y0 for r in rects if r.y0 > l.y1 + 2 and r.x0 < x1 and r.x1 > l.x0]
            box = Box(l.x0 - 4, l.y0 - 2, x1, min(below) - 2 if below else FOOT)
        ls = [m for m in L if m is not l and inside(m, box, 1.5)]
        bul = sorted([d for d in D if inside(d, box, 1) and 2.5 < d.w < 5 and 2.5 < d.h < 5 and d.fill], key=lambda d: (round(d.x0), d.y0))
        out.append(Panel(l, box, ls, bul))
    # a label box that holds another label's box is cut at it (big background boxes)
    return sorted(out, key=lambda p: (round(p.box.y0), p.box.x0))


def items(p):
    """bullet items of a panel (drawn dots), else one item per paragraph"""
    if p.bullets:
        res = []
        for i, b in enumerate(p.bullets):
            nxt = [c.y0 for c in p.bullets if abs(c.x0 - b.x0) < 3 and c.y0 > b.y0 + 2]
            colr = [c.x0 for c in p.bullets if c.x0 > b.x0 + 20]
            y1 = min(nxt) - 6 if nxt else p.box.y1
            x1 = min(colr) - 2 if colr else p.box.x1
            il = [l for l in p.ls if b.x0 < l.x0 < x1 and b.y0 - 6 < l.y0 < y1]
            if il: res.append(join(il))
        return res
    return paras(p.ls)


def paras(ls):
    res, cur = [], []
    for l in sorted(ls, key=lambda l: (round(l.y0), l.x0)):
        if cur and l.y0 - cur[-1].y1 > 4: res.append(join(cur)); cur = []
        cur.append(l)
    if cur: res.append(join(cur))
    return res


def numbered(ls):
    """'1. ...' items, continuation lines joined"""
    res, cur = [], []
    for l in sorted(ls, key=lambda l: (round(l.y0), l.x0)):
        if re.match(r'^\d+\.\s', l.text) and cur: res.append(cur); cur = []
        cur.append(l)
    if cur: res.append(cur)
    out = []
    for c in res:
        h = join(c)
        out.append(re.sub(r'^(?:<[^>]+>)*\d+\.\s*', '', h) if re.match(r'^(?:<[^>]+>)*\d+\.', h) else h)
    return out


def head(L, big):
    code = next(l.text for l in sorted(L, key=lambda l: l.x0) if l.y0 < 50 and rgb(l.color) == (255, 255, 255) and l.size >= 14)
    tl = [l for l in L if l.y0 < 50 and l.size >= 12 and rgb(l.color) != (255, 255, 255) and l.x0 < 400]
    title = ' '.join(l.text for l in sorted(tl, key=lambda l: (round(l.y0), l.x0)))
    tbot = max(l.y1 for l in tl)
    sub = [l for l in L if tbot - 2 < l.y0 < tbot + 12 and l.size < 9 and l.x0 < 300]
    et = [l for l in L if 'EXAM-TESTED' in l.text and l.y0 < 60]
    n = re.search(r'(\d+)×', et[0].text) if et else None
    hdr = tl + sub + et + [l for l in L if l.y0 < 40 and (l.text == code or l.x0 > 450)]
    return code, title, ' '.join(l.text for l in sub), (et[0].text if et else ''), (int(n.group(1)) if n else None), hdr, (sub[0].size if sub else 8.5)


def clean(L, D):
    """for Region: drawn bullet dots become a '• ' at the start of their line; highlighter boxes behind words are dropped"""
    from pdfkit import Line
    dots = [d for d in D if 2.5 < d.w < 5 and 2.5 < d.h < 5 and d.fill]
    L2 = []
    for l in L:
        dt = next((d for d in dots if 0 <= l.x0 - d.x1 < 12 and abs((d.y0 + d.y1) / 2 - (l.y0 + l.y1) / 2) < 4), None)
        if dt is not None:
            sp = [dict(l.spans[0], text='• ' + l.spans[0]['text'])] + l.spans[1:]
            l = Line(sp, (l.x0, l.y0, l.x1, l.y1))
        L2.append(l)
    hl = lambda d: d.rectlike and d.fill and d.h < 18 and any(inside(l, d, 3) or (overlap(l, d) and abs(l.y0 - d.y0) < 4 and l.size > 8.5) for l in L)
    ul = lambda d: d.h < 2.5 and d.w < 300 and any(l.size > 8.5 and l.y0 < d.y0 < l.y1 + 3 and d.x0 >= l.x0 - 2 and d.x1 <= l.x1 + 2 for l in L)  # underlines
    return L2, [d for d in D if d not in dots and not hl(d) and not ul(d)]


def good_tables(pg):
    """gridded tables pymupdf finds, without the false ones (boxes and drawings read as grids)"""
    out = []
    for t in pg.find_tables().tables:
        cells = [c for r in t.extract() for c in r]
        full = [c for c in cells if c and c.strip()]
        if t.row_count >= 2 and t.col_count >= 2 and len(full) >= .6 * len(cells): out.append(t)
    return out


def body_size(L):
    from collections import Counter
    c = Counter(round(l.size, 1) for l in L if len(l.text) > 40)
    return c.most_common(1)[0][0] if c else 10


def rest_region(pno, pg, L, D, P, hdr, small, holes=()):
    """everything that is not header, panel, footer or one of the holes (boxes already read)"""
    used = set(id(l) for l in hdr)
    for h in holes: used.update(id(l) for l in L if inside(l, h, 2))
    for p in P:
        used.add(id(p.lab)); used.update(id(l) for l in p.ls)
    top = max(l.y1 for l in hdr) + 2
    L2 = [l for l in L if id(l) not in used and l.y1 < FOOT]
    L2, D = clean(L2, D)
    D2 = [d for d in D if not any(inside(d, b, 1) for b in [p.box for p in P] + list(holes)) and not (d.rectlike and d.w > 500)]
    ft = [(t.bbox, [r.cells for r in t.rows]) for t in good_tables(pg)
          if not any(inside(Box(*t.bbox), b, 2) for b in [p.box for p in P] + list(holes))]
    return Region(pg, pno, Box(20, top, W + 2, FOOT), fo, None, L2, D2, small=.85 * body_size(L), ftabs=ft, hmin=body_size(L) + 1.2, seed_gap=5)


def split_html(h):
    figs = re.findall(r'<div class="fig">.*?</svg>(?:<div class="cap">.*?</div>)?</div>', h, re.S)
    for f in figs: h = h.replace(f, '')
    long_ = lambda p: len(re.sub(r'<[^>]+>', '', p)) >= 60
    paras_ = [p for p in re.findall(r'<p>(.*?)</p>', h, re.S) if long_(p)]
    rest = re.sub(r'<p>(.*?)</p>', lambda m: '' if long_(m.group(1)) else
                  ('' if len(re.sub(r'<[^>]+>|\s', '', m.group(1))) <= 2 else f'<p class="lbl">{m.group(1)}</p>'), h, flags=re.S)
    rest = re.sub(r'<div class="two">(?:<div></div>)+</div>', '', rest)
    return figs, paras_, rest.strip()


def xbox(p, cls='clin', pg=None, pno=0, L=(), D=()):
    lab = esc(p.lab.text.capitalize() if p.lab.text.isupper() else p.lab.text)
    if pg is not None:  # tables, figures, columns: through Region
        ft = [(t.bbox, [r.cells for r in t.rows]) for t in good_tables(pg) if inside(Box(*t.bbox), p.box, 2)]
        LC, DC = clean([l for l in L if l is not p.lab], D)
        body = Region(pg, pno, p.box, fo, None, LC, DC, small=.85 * body_size(L), ftabs=ft, hmin=body_size(L) + 1.2).blocks()
    else:
        body = ''.join(f'<p>{x}</p>' for x in paras(p.ls))
    return f'<div class="xb {cls}"><div class="xl">{lab}</div>{body}</div>'


SKIP = ('REAL EXAM QUESTION', 'PRACTICE QUESTION', 'NEXT', 'CLASS MCQS')


def understand(pno):
    pg = doc[pno]; L = lines(pg); D = [Draw(d) for d in pg.get_drawings()]
    code, title, sub, et, n, hdr, lsz = head(L, 15)
    P = panels(pg, L, D, lsz)
    hdr += [l for l in L if l.y0 < 40 and 'UNDERSTAND' in l.text]
    C = dict(where='', picture='', cya=[], prof=[], extra=[])
    for p in P:
        k = p.key
        if k == 'WHERE WE ARE': C['where'] = join(p.ls)
        elif k == 'PICTURE IT': C['picture'] = join(p.ls)
        elif k.startswith('CAN YOU ANSWER'): C['cya'] = numbered(p.ls)
        elif k.startswith('IN CLASS'): C['prof'] = items(p)
        elif k.startswith(SKIP): pass
        else: C['extra'].append(xbox(p, 'trap' if k.startswith('TRAP') else 'clin', pg, pno, L, D))
    reg = rest_region(pno, pg, L, D, P, hdr, 9.8)
    figs, story, rest = split_html(reg.blocks())
    return dict(code=code, title=title, sub=sub, et=et, n=n, figs=figs, story=story, rest=rest, panels=[p.key for p in P], **C)


def summary(pno):
    pg = doc[pno]; L = lines(pg); D = [Draw(d) for d in pg.get_drawings()]
    code, title, sub, et, n, hdr, lsz = head(L, 13.5)
    P = panels(pg, L, D, lsz)
    S = dict(hot=[], memo='', trap='', in3='', prof=[], extra=[])
    for p in P:
        k = p.key
        if k.startswith('EXAM HOT LIST'):
            txt = ' '.join(l.text for l in sorted(p.ls, key=lambda l: (round(l.y0), l.x0)))
            for it in re.split(r'(?:^|\s)\d+\.\s+', txt):
                it = it.strip()
                if not it: continue
                m = re.match(r'^(\d+)\s*×\s*(.*)', it) or re.match(r'^(LIKELY|CLASS[^A-Z]?\s*\d*)\s*(.*)', it)
                if m and m.group(1).isdigit(): S['hot'].append(f'<span class="tag ex">{m.group(1)}×</span> {esc(m.group(2))}')
                elif m: S['hot'].append(f'<span class="tag nv">{esc(m.group(1).title())}</span> {esc(m.group(2))}')
                else: S['hot'].append(esc(it))
        elif k.startswith('EXAM MEMO') or k == 'MEMO':
            S['memo'] = '<br>'.join(paras(p.ls))
        elif k.startswith('TRAP'): S['trap'] = '<br>'.join(paras(p.ls))
        elif k.startswith('IN 3 LINES'): S['in3'] = join(sorted(p.ls, key=lambda l: (round(l.y0), l.x0)), True)
        elif k.startswith('IN CLASS'): S['prof'] = items(p)
        elif k.startswith(SKIP): pass
        else: S['extra'].append(xbox(p, 'trap' if k.startswith('TRAP') else 'cwp' if k.startswith('CHECK') else 'clin', pg, pno, L, D))
    # the question / answer grid
    GT = good_tables(pg)
    tabs = sorted([t for t in GT if t.col_count == 2 and t.bbox[0] < 40], key=lambda t: -(t.bbox[3] - t.bbox[1]))
    rows = []
    inner = [(it.bbox, [r.cells for r in it.rows]) for it in GT if not (tabs and it is tabs[0])]
    if tabs:
        cells = [r.cells for r in tabs[0].rows]
    else:  # no full grid: rows from the cue column and the rules between the answers
        rules = sorted([d for d in D if d.h < 3 and d.w > 300 and 135 < d.x0 < 170], key=lambda d: d.y0)
        cl = sorted([l for l in L if l.x0 < 40 and l.x1 < (rules[0].x0 if rules else 160) and rgb(l.color) == (42, 42, 42) and not any(id(l) in [id(m) for m in pp.ls] for pp in P)], key=lambda l: l.y0)
        grp = []
        for l in cl:
            if grp and l.y0 - grp[-1][-1].y1 < 6: grp[-1].append(l)
            else: grp.append([l])
        cells = []
        for i, g in enumerate(grp):
            y0 = g[0].y0 - 5
            nx = grp[i + 1][0].y0 - 5 if i + 1 < len(grp) else FOOT
            rr = [r.y0 for r in rules if g[0].y0 < r.y0 < nx + 4]
            y1 = rr[0] if rr else nx
            xr = rules[0].x0 if rules else 156
            cells.append([(27, y0, xr, y1), (xr, y0, W, y1)])
    if True:
        for c0, c1 in cells:
            cl = [l for l in L if inside(l, Box(*c0), 2)]
            chip = [l for l in cl if 'EXAM-TESTED' in l.text]
            q = join([l for l in cl if l not in chip])
            m = re.search(r'(\d+)×', ' '.join(l.text for l in chip))
            tags = [['ex', '◎ EXAM-TESTED · asked ' + m.group(1) + '×']] if m else ([['ex', chip[0].text]] if chip else [])
            c1 = (c1[0], c1[1], max(c1[2], W + 2), c1[3])
            LC, DC = clean([l for l in L if inside(l, Box(*c1), 2)], D)
            reg = Region(pg, pno, Box(*c1), fo, None, LC, DC, small=.85 * body_size(L), hmin=body_size(L) + 1.2, ftabs=[x for x in inner if inside(Box(*x[0]), Box(*c1), 2)])
            rows.append(dict(title=q, tags=tags, body=reg.blocks(), n=int(m.group(1)) if m else None))
    holes = [Box(c[0][0], c[0][1], W + 2, c[1][3]) for c in cells]
    S['rest'] = rest_region(pno, pg, L, D, P, hdr + [l for l in L if l.y0 < 40], 7.6, holes).blocks()
    return dict(code=code, title=title, sub=sub, rows=rows, panels=[p.key for p in P], **S)


def single(pno):
    """RX: one page of topic panels + class MCQs (on the QCM side of the site) + exam memo"""
    pg = doc[pno]; L = lines(pg); D = [Draw(d) for d in pg.get_drawings()]
    code, title, sub, et, n, hdr, lsz = head(L, 15)
    P = panels(pg, L, D, lsz)
    secs, memo = [], ''
    for p in P:
        if p.key.startswith(SKIP): continue
        if p.key.startswith('EXAM MEMO'): memo = '<br>'.join(paras(p.ls)); continue
        secs.append(dict(title=esc(p.lab.text), tags=[], body=''.join(f'<p>{x}</p>' for x in paras(p.ls)), n=None))
    return dict(code=code, title=title, sub=sub, et=et, n=n, secs=secs, memo=memo, panels=[p.key for p in P])


def dedupe(h, figs):
    """summary-page leftovers, without the drawing already shown on the understand page"""
    lab = lambda x: tuple(re.findall(r'>([^<>]+)</text>', x))
    seen = [lab(f) for f in figs]
    for f in re.findall(r'<div class="fig">.*?</svg>(?:<div class="cap">.*?</div>)?</div>', h, re.S):
        if lab(f) in seen or len(set(lab(f)) & set(sum(seen, ()))) > .6 * max(1, len(set(lab(f)))): h = h.replace(f, '')
    return h


def chunks(h, size=380):
    """a long story paragraph cut into a few ideas, at sentence ends outside tags"""
    if len(re.sub(r'<[^>]+>', '', h)) < 1.6 * size: return [h]
    out, cur = [], ''
    for sent in re.split(r'(?<=[.!?])\s+(?=[A-Z(])', h):
        cur = (cur + ' ' + sent).strip()
        opened = len(re.findall(r'<[a-z][^>]*>', cur)) - len(re.findall(r'</[a-z]+>', cur))
        if len(re.sub(r'<[^>]+>', '', cur)) >= size and opened == 0: out.append(cur); cur = ''
    if cur:
        if out and len(re.sub(r'<[^>]+>', '', cur)) < size / 3: out[-1] += ' ' + cur
        else: out.append(cur)
    return out


PROF = 'Pr A.T. Dinh-Xuan'
done = []
pages = [(i, p.get_text()) for i, p in enumerate(doc)]
for i, t in pages:
    tl = t[:400]
    if 'UNDERSTAND IT' in tl:
        u = understand(i); s = summary(i + 1)
        assert u['code'] == s['code'], (u['code'], s['code'])
        code = u['code']
        hot = s['hot']
        C = dict(code=code, title=u['title'], prof_name=PROF, u_sub=esc(u['sub']),
                 tags=[['ex', u['et']]] if u['et'] else [],
                 where=u['where'], figs=u['figs'], story=[['', c] for p in u['story'] for c in chunks(p)], picture=u['picture'], cya=u['cya'],
                 prof=u['prof'] + [x for x in s['prof'] if x not in u['prof']],
                 goal='', hot=hot,
                 secs=[dict(n=j + 1, title=r['title'], key='', cue=[], tags=r['tags'], body=r['body']) for j, r in enumerate(s['rows'])],
                 memo=s['memo'], trap=s['trap'], in3=s['in3'], extra1=u['rest'] + ''.join(u['extra']) + ''.join(s['extra']) + dedupe(s['rest'], u['figs']))
        print(code, u['title'][:40], '| U panels', u['panels'], '| story', len(u['story']), 'figs', len(u['figs']), '| S panels', s['panels'], 'rows', len(s['rows']), 'hot', len(hot))
    elif re.match(r'\s*RX\b', t):
        x = single(i); code = x['code']
        C = dict(code=code, title=x['title'], prof_name=PROF, u_sub=esc(x['sub']), tags=[['ex', x['et']]] if x['et'] else [],
                 where='', figs=[], story=[], picture='', cya=[], prof=[], goal='', hot=[],
                 secs=[dict(s, n=j + 1, key='', cue=[]) for j, s in enumerate(x['secs'])], memo=x['memo'], trap='', in3='', extra1='')
        print(code, x['title'], '| panels', x['panels'])
    else:
        continue
    json.dump(C, open(os.path.join(out, f'ch_{code.lower()}.json'), 'w'), ensure_ascii=False, indent=1)
    done.append(code)
print('DONE', len(done), done)
