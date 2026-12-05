"""Cardio-Respiratory Semiology guide (2 books, PDF only): read each chapter back into the CH format of emit2.py.
usage: python3 -I crmain.py <guide.pdf> <out dump dir> <site efm2 dir> <res|car>
Each chapter = an UNDERSTAND IT page + 2 SUMMARY SHEET pages (+ a QCM page, skipped: its questions are in data/sem1.js).
Book 1 (Respiratory, Pr Zaghba) = R1a ... R3c, book 2 (Cardiovascular, Pr Dinh-Xuan) = C1 ... C6."""
import sys, os, re, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pymupdf
import pdfkit
from pdfkit import Line, bold, lines as _lines, Draw, Region, FigOut, Box, join, inside, overlap, rgb, esc, strip_lead


PSCALE = {}


def page_scale(pg):
    """the endocrine book is printed with a different zoom on each page: font sizes are brought back to one scale
    (the white chapter code in the header = 15 pt, as in the cardio-respiratory book)"""
    if pg.number not in PSCALE:
        PSCALE[pg.number] = 1.0
        if book in ('end', 'bc'):
            cs = [x['size'] for l in _lines(pg) if l.y0 < 60 for x in l.spans
                  if re.fullmatch(r'[EXC]\d{1,2}[ab]?', x['text'].strip()) and rgb(x['color']) == (255, 255, 255)]
            if cs: PSCALE[pg.number] = 15.0 / cs[0]
    return PSCALE[pg.number]


def lines(pg, clip=None):
    L = _lines(pg, clip)
    k = page_scale(pg)
    if k != 1:
        for l in L:
            for x in l.spans: x['size'] *= k
            l.size *= k
    return L

pdf, out, site, book = sys.argv[1:5]
os.makedirs(os.path.join(out, 'img'), exist_ok=True)
doc = pymupdf.open(pdf)
pdfkit.KEEP_HYPHEN = book in ('end', 'bc')  # these guides are not hyphenated: a hyphen at a line end belongs to the word
MOD = 'bioc' if book == 'bc' else 'sem1'
fo = FigOut(pdf, os.path.join(site, 'sum', 'img', MOD), 'sum/img/' + MOD, book)
FOOT = 812
WHITE = (255, 255, 255)
# what differs between the two guides (sizes after page_scale)
CFG = {'res': dict(lab=(8.8, 9.2), strict=True, sub=(9.49, (93, 102, 112)), num=10.5, txt=(31, 35, 40)),
       'end': dict(lab=(7.9, 8.6), strict=False, sub=(9.92, (68, 68, 68)), num=10.38, txt=(22, 22, 22)),
       'bc': dict(lab=(8.0, 9.1), strict=False, sub=(9.69, (68, 68, 68)), num=10.38, txt=(22, 22, 22))}
for k_, v_ in CFG.items(): v_['rtol'] = .5 if k_ == 'bc' else .15  # the biochemistry guide shrinks some sections a little
CFG['car'] = CFG['res']
K = CFG[book]
BODY = {}


def body(pg):
    """the size of running text on this page (the most common size)"""
    if pg.number not in BODY:
        from collections import Counter
        c = Counter(round(x['size'], 2) for l in lines(pg) for x in l.spans if rgb(x['color']) != WHITE for _ in x['text'].strip())
        BODY[pg.number] = c.most_common(1)[0][0] if c else 9.19
    return BODY[pg.number]
CUE = (107, 67, 0)
PROF = {'res': 'Pr N. Zaghba', 'car': 'Pr A.T. Dinh-Xuan', 'end': 'Pr I. Hristov', 'bc': 'Pr N. Kamal'}[book]
CHIPS = {'signs': 'sg', 'tests': 'ts', 'causes / why': 'cs', 'treat / do': 'tr', 'facts': 'fc'}
CHIPCOL = {}  # rect fill -> chip class, read from the colour legend of the summary sheets


def is_lab(l):
    if not K['strict']:
        # endocrine guide: the label is the leading bold run; a lower-case explanation may follow it on the same line
        sp = [x for x in l.spans if x['text'].strip()]
        if not sp or not bold(sp[0]) or rgb(sp[0]['color']) == WHITE or not (K['lab'][0] <= sp[0]['size'] <= K['lab'][1]) or not (60 < l.y0 < FOOT): return False
        head = l.text.split(' (')[0].split(' — ')[0].split(' · ')[0]
        letters = [c for c in head if c.isalpha()]
        return bool(re.match(r"^[A-Z][A-Z0-9 ,?’'&/·—–()+=×.:-]{5,}", l.text) or l.text.strip() in ('TRAP', 'NEXT →')) \
            and sum(c.isupper() for c in letters) >= .85 * len(letters)  # "PHEOCHROMOCYTOMA vs NEUROBLASTOMA" is a label too
    return l.is_bold and abs(l.size - 9) < .2 and re.match(r"^[A-Z][A-Z0-9 ,?’'&/·—–()+=×.:-]{6,}", l.text) and l.text == l.text.upper() and 60 < l.y0 < FOOT


def split_far(L, gap=7):
    """lines() glues pieces up to 12 pt apart: cut them again where two columns touch"""
    out = []
    for l in L:
        cur = []
        for sp in l.spans:
            real = [x for x in cur if x['text'].strip()]
            if real and sp['text'].strip() and sp['bbox'][0] - real[-1]['bbox'][2] > gap and rgb(real[-1]['color']) != WHITE and rgb(sp['color']) != WHITE:
                out.append(Line(cur, (min(x['bbox'][0] for x in cur), l.y0, max(x['bbox'][2] for x in cur), l.y1))); cur = []
            cur.append(sp)
        if cur: out.append(Line(cur, (min(x['bbox'][0] for x in cur), l.y0, max(x['bbox'][2] for x in cur), l.y1)) if len(out) and out[-1] is not l and cur is not l.spans else l)
    return out


def cut(L, x0, x1):
    """the parts of lines whose spans fall between x0 and x1 (captions side by side are merged by lines())"""
    res = []
    for l in L:
        sp = [s for s in l.spans if x0 <= (s['bbox'][0] + s['bbox'][2]) / 2 <= x1]
        if not sp or not ''.join(s['text'] for s in sp).strip(): continue
        while sp and not sp[0]['text'].strip(): sp = sp[1:]
        res.append(Line(sp, (min(s['bbox'][0] for s in sp), l.y0, max(s['bbox'][2] for s in sp), l.y1)))
    return res


def chipped(L, D):
    """white words on a coloured box inside a sentence -> ⟦cls|word⟧ (rendered as a chip)"""
    rects = [d for d in D if d.rectlike and d.fill and d.h < 16 and d.w < 120]
    out = []
    for l in L:
        if all(rgb(s['color']) == WHITE for s in l.spans if s['text'].strip()): out.append(l); continue
        sp = []
        for s in l.spans:
            if rgb(s['color']) == WHITE and s['text'].strip():
                b = Box(*s['bbox'])
                r = next((r for r in rects if inside(b, r, 2.5)), None)
                cls = CHIPCOL.get(tuple(round(v, 2) for v in r.fill)) if r is not None else None
                s = dict(s, text=f'⟦{cls or "fc"}|{s["text"].strip()}⟧ ', color=0x1f2328, flags=s['flags'] & ~16)
            sp.append(s)
        out.append(Line(sp, (l.x0, l.y0, l.x1, l.y1)))
    return out


def unchip(h):
    return re.sub(r'⟦(\w+)\|(.*?)⟧', r'<span class="chip \1">\2</span>', h)


def clean(L, D):
    """drawn bullet dots -> '• ' at the start of their line; highlighter boxes and underlines dropped"""
    dots = [d for d in D if 2.5 < d.w < 5.5 and 2.5 < d.h < 5.5 and d.fill]
    L2 = []
    for l in L:
        dt = next((d for d in dots if 0 <= l.x0 - d.x1 < 12 and abs((d.y0 + d.y1) / 2 - (l.y0 + l.y1) / 2) < 4), None)
        if dt is None and book in ('end', 'bc'):
            dt = next((d for d in dots if 0 <= l.x0 - d.x1 < 16 and abs((d.y0 + d.y1) / 2 - (l.y0 + l.y1) / 2) < 4), None)
        x0 = l.x0
        if book in ('end', 'bc') and (rgb(l.spans[0]['color']) == WHITE or l.spans[0]['text'].startswith('⟦')):
            # a line that opens with a chip starts at the chip's box, like the lines that wrap under it
            ch = [d for d in D if d.fill and d.h < 16 and inside(Box(*l.spans[0]['bbox']), d, 2.5)]
            if ch: x0 = min(x0, min(d.x0 for d in ch))
        if dt is not None:
            l = Line([dict(l.spans[0], text='• ' + l.spans[0]['text'])] + l.spans[1:], (x0, l.y0, l.x1, l.y1))
        elif x0 != l.x0: l = Line(l.spans, (x0, l.y0, l.x1, l.y1))
        L2.append(l)
    hl = lambda d: d.rectlike and d.fill and d.h < 16 and any(inside(l, d, 3) or (overlap(l, d) and abs(l.y0 - d.y0) < 4 and l.size > 8.5) for l in L)
    ul = lambda d: d.h < 2.5 and d.w < 300 and any(l.size > 8.5 and l.y0 < d.y0 < l.y1 + 3 and d.x0 >= l.x0 - 2 and d.x1 <= l.x1 + 2 for l in L)
    return L2, [d for d in D if d not in dots and not hl(d) and not ul(d)]


TABS = {}


def ruled_tables(pg):
    """endocrine guide: tables are drawn with thin rules under each row (a purple one under the header), no vertical lines"""
    D = [Draw(d) for d in pg.get_drawings()]
    segs = [d for d in D if d.fill and d.h < 1.6 and d.w > 25]
    rows = {}
    for d in sorted(segs, key=lambda d: d.y0):
        k = next((k for k in rows if abs(k - d.y0) < 1.2), d.y0)
        rows.setdefault(k, []).append(d)
    rules = []
    for y, ds in sorted(rows.items()):
        ds.sort(key=lambda d: d.x0)
        # pieces that touch each other = one rule cut at the column borders
        if len(ds) < 2 or any(abs(ds[i + 1].x0 - ds[i].x1) > 1.5 for i in range(len(ds) - 1)): continue
        rules.append((y, [(d.x0, d.x1) for d in ds], ds[0].fill))
    L = lines(pg)
    big = [l for l in L if l.size > 12]
    tabs, cur = [], []
    for r in rules:
        same = cur and len(r[1]) == len(cur[-1][1]) and all(abs(a[0] - b[0]) < 2 and abs(a[1] - b[1]) < 2 for a, b in zip(r[1], cur[-1][1])) \
            and r[0] - cur[-1][0] < 140 and not any(cur[-1][0] < l.y0 < r[0] for l in big)
        if same: cur.append(r)
        else:
            if cur: tabs.append(cur)
            cur = [r]
    if cur: tabs.append(cur)
    out = []
    for t in tabs:
        cols = t[0][1]
        x0, x1 = cols[0][0], cols[-1][1]
        # header: the text just above the first rule (its tinted band if there is one)
        band = [d for d in D if d.fill and abs(d.y1 - t[0][0]) < 2 and d.h > 6 and d.x0 >= x0 - 2 and d.x1 <= x1 + 2]
        above = [l for l in L if t[0][0] - 30 < l.y1 <= t[0][0] + 1 and l.x0 >= x0 - 2 and l.x1 <= x1 + 2]
        if band: top = min(d.y0 for d in band)
        elif above:
            top = min(l.y0 for l in above if l.y1 > max(l.y1 for l in above) - 14) - 2
        else: continue
        ys = [top] + [r[0] for r in t]
        if len(ys) < 3: continue
        rws = [[(a, ys[i], b, ys[i + 1]) for a, b in cols] for i in range(len(ys) - 1)]
        out.append(((x0, top, x1, ys[-1]), rws))
    return out


def fill_tables(pg):
    """biochemistry guide: some tables are only tinted cell boxes (dark header cells with white words, pale rows), no rules"""
    D = [Draw(d) for d in pg.get_drawings()]
    cells = [d for d in D if d.fill and d.rectlike and 6 < d.h < 40 and 12 < d.w < 400]
    sp = [x for l in lines(pg) for x in l.spans if x['text'].strip()]
    dark = lambda d: sum(d.fill) / 3 < .5
    hdr = [d for d in cells if dark(d) and any(rgb(x['color']) == WHITE and inside(Box(*x['bbox']), d, 1.5) for x in sp)]
    out, used = [], set()
    for h in sorted(hdr, key=lambda d: (d.y0, d.x0)):
        if id(h) in used: continue
        row = [h]
        while True:
            nx = next((d for d in hdr if id(d) not in used and d not in row and abs(d.y0 - row[-1].y0) < 1 and abs(d.x0 - row[-1].x1) < 1.5), None)
            if not nx: break
            row.append(nx)
        # an empty dark header cell (over the row names) sits at the left
        while True:
            pv = next((d for d in cells if dark(d) and d not in row and abs(d.y0 - row[0].y0) < 1 and abs(d.y1 - row[0].y1) < 1 and abs(d.x1 - row[0].x0) < 1.5), None)
            if not pv: break
            row.insert(0, pv)
        if len(row) < 2: continue
        used.update(id(d) for d in row)
        cols = [(d.x0, d.x1) for d in row]
        ys = [row[0].y0, row[0].y1]
        while True:
            nx = [d for d in cells if not dark(d) and abs(d.y0 - ys[-1]) < 1.5 and abs(d.x0 - cols[0][0]) < 1.5]
            if not nx: break
            ys.append(max(d.y1 for d in nx))
        if len(ys) < 3: continue
        rws = [[(a, ys[i], b, ys[i + 1]) for a, b in cols] for i in range(len(ys) - 1)]
        out.append(((cols[0][0], ys[0], cols[-1][1], ys[-1]), rws))
    return out


def good_tables(pg, box):
    out = []
    if pg.number not in TABS and book == 'end':
        TABS[pg.number] = ruled_tables(pg)
    if pg.number not in TABS:
        LL = lines(pg)
        sp = [x for l in LL for x in l.spans if x['text'].strip()]
        ok = []
        for t in pg.find_tables().tables:
            # in this book every real table has a header row of white words; anything else is a misread drawing
            hdr = [c for c in t.rows[0].cells if c]
            inh = [x for x in sp if any(inside(Box(*x['bbox']), Box(*c), 1.5) for c in hdr)]
            if not (inh and all(rgb(x['color']) == WHITE for x in inh)): continue
            bb = list(t.bbox)
            # a merged-looking row comes back with None cells (its text is then lost): give them the column and row bounds
            cols = [(c[0], c[2]) if c else None for c in t.rows[0].cells]
            rows = []
            for r in t.rows:
                ys = [c for c in r.cells if c]
                if not ys or None in cols: rows.append(list(r.cells)); continue
                y0, y1 = min(c[1] for c in ys), max(c[3] for c in ys)
                rows.append([c if c else (cols[j][0], y0, cols[j][1], y1) for j, c in enumerate(r.cells)])
            ok.append((tuple(bb), rows))
        if book == 'bc':
            ft = fill_tables(pg)
            area = lambda b: (b[2] - b[0]) * (b[3] - b[1])
            # a found table much bigger than a tinted-cell table inside it is a misread of the whole section
            ok = [o for o in ok if not any(inside(Box(*t[0]), Box(*o[0]), 3) and area(o[0]) > 2 * area(t[0]) for t in ft)]
            ok += [t for t in ft if not any(overlap(Box(*t[0]), Box(*o[0])) for o in ok)]
        TABS[pg.number] = ok
    for bb, rows in TABS[pg.number]:
        if not inside(Box(*bb), box, 3): continue
        cells = [c for r in rows for c in r]
        LL = lines(pg)
        full = [c for c in cells if c and any(inside(l, Box(*c), 2) or (l.x0 >= c[0] - 2 and l.x1 <= c[2] + 2 and c[1] - 2 < (l.y0 + l.y1) / 2 < c[3] + 2) for l in LL) or (book == 'bc' and pg.get_textbox(pymupdf.Rect(*c)).strip())]
        if len(rows) >= 2 and len(rows[0]) >= 2 and len(full) >= .6 * len(cells): out.append((bb, rows))
    return out


def region(pg, pno, box, L, D, pics=True):
    """a box of the page -> HTML blocks (tables, figures, lists, paragraphs); drawings with words are kept as pictures"""
    if pics:
        tabs = good_tables(pg, box)
        V = visuals(L, D, box, tabs, body(pg))
        if V:
            return layout(pg, pno, box, L, D, V)
    Lb = [l for l in L if inside(l, box, 2)]
    Lb, Db = clean(chipped(Lb, D), [d for d in D if inside(d, box, 2)])
    h = Region(pg, pno, box, fo, None, Lb, Db, small=body(pg) - 1.4, ftabs=good_tables(pg, box), hmin=body(pg) + 1.2, seed_gap=5).blocks()
    return unchip(h)


def layout(pg, pno, box, L, D, V):
    """text and pictures of a box: pictures in the right column sit beside the text they face; others in the flow"""
    restL = [l for l in L if not any(inside(l, g, 1.5) for g in V)]
    restD = [d for d in D if not any(inside(d, g, 1.5) for g in V)]
    isrun = lambda l: abs(l.size - body(pg)) < K['rtol'] and len(l.text.strip()) > 3
    inb = [l for l in restL if inside(l, box, 2)]
    w = box.x1 - box.x0
    side = sorted([g for g in V if g.x0 > box.x0 + .45 * w], key=lambda g: g.y0)
    main = [g for g in V if g not in side]
    text = lambda b: region(pg, pno, b, restL, restD, False)

    def pics(gs):
        u = Box(min(g.x0 for g in gs), min(g.y0 for g in gs), max(g.x1 for g in gs), max(g.y1 for g in gs))
        if len(gs) == 1 or not any(isrun(l) and inside(l, u, 1) for l in restL): return crop(pg, u)
        return ''.join(crop(pg, g) for g in gs)

    def flow(ya, yb, xa, xb):
        """text bands and the pictures of the main flow between ya and yb"""
        h, y = '', ya
        for g in sorted([g for g in main if ya - 2 <= g.y0 and g.y1 <= yb + 2 and xa - 2 <= g.x0 and g.x1 <= xb + 2], key=lambda g: g.y0):
            tl = [l for l in inb if l.x0 >= g.x1 - 2 and l.x1 <= xb + 2 and l.y1 > g.y0 + 1 and l.y0 < g.y1 - 1 and l.y0 >= y - 1]
            ty0 = g.y0
            if tl:
                ty0 = min(l.y0 for l in tl)
                for l in sorted([l for l in inb if l.x0 >= g.x1 - 2 and l.x1 <= xb + 2 and l.y1 <= ty0 + 1 and l.y0 >= y - 1], key=lambda l: -l.y0):
                    if ty0 - l.y1 < 4: ty0 = l.y0
                    else: break
                ty0 = min(ty0, g.y0)
            if ty0 - y > 4: h += text(Box(xa, y, xb, ty0 - 1))
            if tl:
                tb = max(l.y1 for l in tl)
                for l in sorted([l for l in inb if l.x0 >= g.x1 - 2 and l.x1 <= xb + 2 and l.y0 >= tb - 1], key=lambda l: l.y0):
                    if l.y0 - tb < 4: tb = l.y1
                    else: break
                h += '<div class="side"><div class="main">' + crop(pg, g) + '</div><div class="aside">' + text(Box(g.x1 + 1, ty0 - 1, xb, tb + 1)) + '</div></div>'
                y = max(g.y1, tb) + 1
            else:
                h += crop(pg, g); y = g.y1 + 1
        if yb - y > 4: h += text(Box(xa, y, xb, yb))
        return h

    # zones: a cluster of right-column pictures and the main-column content facing it
    zones = []
    for g in side:
        if zones and g.y0 < zones[-1][1] + (16 if book == 'bc' else 6): zones[-1][1] = max(zones[-1][1], g.y1); zones[-1][2].append(g)
        else: zones.append([g.y0, g.y1, [g]])
    h, y = '', box.y0
    for z0, z1, gs in zones:
        sx = min(g.x0 for g in gs)
        col = lambda l: l.x1 <= sx + 2 and l.y0 >= y - 1
        ml = [l for l in inb if col(l) and l.y1 > z0 + 1 and l.y0 < z1 - 1]
        if ml:
            t0 = min(l.y0 for l in ml)
            for l in sorted([l for l in inb if col(l) and l.y1 <= t0 + 1], key=lambda l: -l.y0):
                if t0 - l.y1 < 4: t0 = l.y0
                else: break
            t1 = max(l.y1 for l in ml)
            for l in sorted([l for l in inb if col(l) and l.y0 >= t1 - 1], key=lambda l: l.y0):
                if l.y0 - t1 < 4: t1 = l.y1
                else: break
            z0, z1 = min(z0, t0), max(z1, t1)
        for g in main:  # a main picture across the edge of the zone belongs to it
            if g.x1 <= sx + 2 and g.y0 < z1 and g.y1 > z0: z0, z1 = min(z0, g.y0), max(z1, g.y1)
        if z0 - y > 4: h += flow(y, z0 - 1, box.x0, box.x1)
        inner = flow(z0 - 1, z1 + 1, box.x0, sx - 2)
        h += ('<div class="side"><div class="main">' + inner + '</div><div class="aside">' + pics(gs) + '</div></div>') if inner.strip() else pics(gs)
        y = z1 + 2
    if box.y1 - y > 4: h += flow(y, box.y1, box.x0, box.x1)
    return h


NCROP = [0]
CROPS = []


def crop(pg, b, alt=''):
    """a part of the page kept as a picture (drawings with their words: timelines, glasses, flow boxes)"""
    NCROP[0] += 1
    nm = f'{book}-p{pg.number + 1}-{NCROP[0]}.png'
    CROPS.append([pg.number, b.x0, b.y0, b.x1, b.y1])
    pg.get_pixmap(clip=pymupdf.Rect(b.x0 - 1.5, b.y0 - 1.5, b.x1 + 1.5, b.y1 + 1), dpi=200).save(os.path.join(out, 'img', nm))
    return f'<div class="fig"><img src="img/{nm}" alt="{esc(alt)}"></div>'


def visuals(L, D, box, tabs, body):
    """groups of drawings + their small words inside box (not tables, chips, highlights, rules of running text)"""
    isrun = lambda l: len(l.text.strip()) > 3 and sum(len(x['text']) for x in l.spans if abs(x['size'] - body) < K['rtol']) >= .5 * len(''.join(x['text'] for x in l.spans if rgb(x['color']) != WHITE)) > 0
    run = [l for l in L if inside(l, box, 2) and isrun(l)]
    def skip(d):
        if d.w > (box.x1 - box.x0) * .9 and d.h > 30: return True  # the background of the whole box
        if d.rectlike and d.fill and d.h < 16 and d.w < 600 and any(overlap(l, d) for l in run): return True  # chip / highlight
        if d.h < 2.5 and any(l.y0 < d.y0 < l.y1 + 3 and overlap(l, Box(d.x0, l.y0, d.x1, l.y1)) for l in run): return True  # underline
        if 2.5 < d.w < 5.5 and 2.5 < d.h < 5.5: return True  # bullet dot
        for t in tabs:
            x0, y0, x1, y1 = t[0][0] - 6, t[0][1] - 6, t[0][2] + 6, t[0][3] + 6
            iw, ih = min(d.x1, x1) - max(d.x0, x0), min(d.y1, y1) - max(d.y0, y0)
            if iw > 0 and ih > 0 and iw * ih >= .5 * max(d.w, .5) * max(d.h, .5): return True
        return False
    ds = [d for d in D if inside(d, box, 2) and not skip(d)]
    gap = lambda a, b: max(a.x0 - b.x1, b.x0 - a.x1, a.y0 - b.y1, b.y0 - a.y1, 0)
    groups = [Box(d.x0, d.y0, d.x1, d.y1) for d in ds]
    # a table without rules (header row of white words, rows under it): one picture down to its last row
    wsp = [sp for l in L for sp in l.spans if rgb(sp['color']) == WHITE and sp['text'].strip() and inside(Box(*sp['bbox']), box, 2)]
    heads = [d for d in ds if d.rectlike and d.fill and 8 < d.h < 24 and d.w > 30 and any(inside(Box(*sp['bbox']), d, 2) for sp in wsp)]
    rows = []
    for d in sorted(heads, key=lambda d: d.x0):
        r = next((r for r in rows if abs(r.y0 - d.y0) < 2.5 and d.x0 - r.x1 < 6), None)
        if r is None: rows.append(Box(d.x0, d.y0, d.x1, d.y1))
        else: r.x1 = max(r.x1, d.x1); r.y1 = max(r.y1, d.y1)
    for d in rows:
        wx = {round(sp['bbox'][0] / 15) for sp in wsp if inside(Box(*sp['bbox']), d, 2)}
        if d.x1 - d.x0 < 150 or len(wx) < 2: continue
        y = d.y1
        for l in sorted([l for l in L if l.y0 > d.y1 - 2 and inside(l, box, 2)], key=lambda l: l.y0):
            if l.y0 - y > 14 or l.x0 < d.x0 - 4 or l.x1 > d.x1 + 4: break
            y = max(y, l.y1)
        groups.append(Box(d.x0, d.y0, d.x1, y + 2))
    words = [l for l in L if inside(l, box, 2) and not isrun(l) and not any(overlap(l, Box(*t[0]), 2) for t in tabs)]
    changed = True
    while changed:
        changed = False
        for i in range(len(groups)):
            for j in range(i + 1, len(groups)):
                # biochemistry: a row of small charts with one baseline is one picture (their titles sit above the shorter ones)
                if gap(groups[i], groups[j]) < (11 if book == 'bc' else 7) or (book == 'bc' and abs(groups[i].y1 - groups[j].y1) < 2 and gap(groups[i], groups[j]) < 14):
                    a, b = groups[i], groups[j]
                    u = Box(min(a.x0, b.x0), min(a.y0, b.y0), max(a.x1, b.x1), max(a.y1, b.y1))
                    if any(inside(l, u, 1) and not inside(l, a, 1) and not inside(l, b, 1) for l in run): continue  # would swallow running text
                    groups[i] = u; groups.pop(j); changed = True; break
            if changed: break
        if not changed:
            for i, g in enumerate(groups):
                for l in words:
                    # biochemistry: a chart title can float a little higher above its chart
                    above = book == 'bc' and l.y1 <= g.y0 + 1 and l.x0 >= g.x0 - 2 and l.x1 <= g.x1 + 2 and l.size < body - 1.5
                    if not inside(l, g, .5) and gap(l, g) < (17 if above else 14 if book == 'bc' else 11):
                        u = Box(min(g.x0, l.x0), min(g.y0, l.y0), max(g.x1, l.x1), max(g.y1, l.y1))
                        if any(inside(r, u, 1) and not inside(r, g, 1) for r in run): continue
                        groups[i] = u; changed = True
                if changed: break
    # biochemistry: a grid of small words with no drawing (a mini table drawn as a figure) is a picture too
    if book == 'bc':
        free = [l for l in words if not any(inside(l, g, 1) for g in groups) and l.size < body - 1.5]
        cl = [[Box(l.x0, l.y0, l.x1, l.y1), 1] for l in free]
        merged = True
        while merged:
            merged = False
            for i in range(len(cl)):
                for j in range(i + 1, len(cl)):
                    a, b = cl[i][0], cl[j][0]
                    if gap(a, b) < 20:
                        cl[i] = [Box(min(a.x0, b.x0), min(a.y0, b.y0), max(a.x1, b.x1), max(a.y1, b.y1)), cl[i][1] + cl[j][1]]
                        cl.pop(j); merged = True; break
                if merged: break
        for u, n in cl:
            if n >= 6 and not any(overlap(r, u) for r in run): groups.append(Box(u.x0 - 3, u.y0 - 3, u.x1 + 3, u.y1 + 3))
    # a group must hold words or be big enough to be a picture, and must not swallow running text
    res = []
    for g in groups:
        if (g.x1 - g.x0) * (g.y1 - g.y0) < 900: continue
        inner = [l for l in run if inside(l, g, 1)]
        if len(inner) > 2: continue
        res.append(g)
    return sorted(res, key=lambda g: g.y0)


def paras(ls):
    res, cur = [], []
    for l in sorted(ls, key=lambda l: (round(l.y0), l.x0)):
        if cur and l.y0 - cur[-1].y1 > 4: res.append(join(cur)); cur = []
        cur.append(l)
    if cur: res.append(join(cur))
    return res


def numbered(ls):
    res, cur = [], []
    for l in sorted(ls, key=lambda l: (round(l.y0), l.x0)):
        if re.match(r'^\d+\.\s', l.text) and cur: res.append(cur); cur = []
        cur.append(l)
    if cur: res.append(cur)
    return [re.sub(r'^(?:<[^>]+>)*\d+\.\s*(?:</[^>]+>)*\s*', '', join(c)) for c in res]


def tbullets(ls):
    """items of a list whose bullets are '•' characters (two columns may share a text line)"""
    parts = []
    for l in ls:
        cur = []
        for x in l.spans:
            if cur and x['text'].lstrip().startswith('•') and x['bbox'][0] > l.x0 + 60:
                parts.append(cur); cur = []
            cur.append(x)
        parts.append(cur)
    P = [Line(sp, (min(x['bbox'][0] for x in sp), min(x['bbox'][1] for x in sp), max(x['bbox'][2] for x in sp), max(x['bbox'][3] for x in sp)))
         for sp in parts if ''.join(x['text'] for x in sp).strip()]
    items = []
    for p in sorted(P, key=lambda p: p.y0):
        if p.text.lstrip().startswith('•'):
            items.append([p.x0, strip_lead(p, '•'), []])
        else:
            own = [it for it in items if it[0] - 2 <= p.x0 <= it[0] + 25 and it[1].y0 < p.y0]
            if own: max(own, key=lambda it: it[1].y0)[2].append(p)
            else: items.append([p.x0, p, []])
    xs = sorted({round(it[0] / 40) for it in items})
    items.sort(key=lambda it: (xs.index(round(it[0] / 40)), it[1].y0))
    return [join([it[1]] + it[2]) for it in items]


def bullets(ls, D, box):
    """items of a list whose bullets are drawn dots"""
    dots = sorted([d for d in D if inside(d, box, 1) and 2.5 < d.w < 5.5 and 2.5 < d.h < 5.5 and d.fill], key=lambda d: (d.y0, d.x0))
    if not dots and any('•' in l.text for l in ls): return tbullets(ls)
    if not dots: return paras(ls)
    groups = {id(d): [] for d in dots}
    for l in ls:
        cand = [d for d in dots if d.x0 < l.x0 < d.x0 + 30 and d.y0 - 6 <= l.y0]
        if cand: groups[id(max(cand, key=lambda d: d.y0))].append(l)
    return [join(sorted(groups[id(d)], key=lambda l: l.y0)) for d in sorted(dots, key=lambda d: (d.x0 > box.x0 + (box.x1 - box.x0) / 2, d.y0)) if groups[id(d)]]


def head(L):
    big = [l for l in L if l.y0 < 60 and l.size >= 14.5]
    sp = [s for l in big for s in l.spans if s['text'].strip()]
    code = next(s['text'].strip() for s in sp if rgb(s['color']) == WHITE)
    # title: the dark spans of the big lines, top to bottom (the endocrine guide spaces its letters in many small spans)
    title = ' '.join(''.join(s['text'] for s in l.spans if rgb(s['color']) != WHITE) for l in sorted(big, key=lambda l: l.y0))
    title = re.sub(r'\s+', ' ', title).strip()
    t = min(big, key=lambda l: l.x0)
    subs = sorted([l for l in L if 45 < l.y0 < 95 and abs(l.size - K['sub'][0]) < .2 and rgb(l.color) == K['sub'][1]], key=lambda l: l.y0)
    subs = [l for i, l in enumerate(subs) if i == 0 or l.y0 - subs[i - 1].y1 < 6]
    sub = ' '.join(l.text.strip() for l in subs)
    et = next((l for l in L if ('EXAM-TESTED' in l.text or 'NOT YET ASKED' in l.text) and l.y0 < 80), None)
    etn = next((l for l in L if et is not None and l is not et and abs(l.base - et.base) < 2 and l.x0 > et.x1), None)
    hb = max([l.y1 for l in big + subs] + [et.y1 if et is not None else 0])
    hdr = [l for l in L if l.y0 < max(62, hb - 2)]
    return code, title, sub, et, etn, hdr, t.x0


def boxes(L, D, mx):
    """section labels of a page and the box each one heads"""
    W = mx + 523
    rects = [d for d in D if d.rectlike and d.fill and d.w > 100 and d.h > 25]
    labs = [l for l in L if is_lab(l)]
    owned = lambda l: not K['strict'] and any(inside(l, r, 1) and l.y0 - r.y0 < 14 and l.x0 - r.x0 < 14 for r in rects)
    labs = [l for l in labs if l.x0 < mx + 9 or any(m is not l and m.x0 < mx + 9 and abs(m.y0 - l.y0) < 6 for m in labs) or owned(l)]
    res = []
    for l in sorted(labs, key=lambda l: (round(l.y0), l.x0)):
        own = [r for r in rects if inside(l, r, 1) and l.y0 - r.y0 < 14 and l.x0 - r.x0 < 14]
        if own:
            r = min(own, key=lambda r: r.w * r.h); b = Box(r.x0, r.y0, r.x1, r.y1)
        else:
            right = [m.x0 for m in labs if m is not l and abs(m.y0 - l.y0) < 6 and m.x0 > l.x0]
            x1 = min(right) - 6 if right else W
            below = [m.y0 for m in labs if m.y0 > l.y1 + 2 and m.x0 < x1 and m.x0 >= l.x0 - 30] + \
                    [r.y0 for r in rects if r.y0 > l.y1 + 2 and r.x0 < x1 and r.x1 > l.x0 and not inside(r, Box(l.x0 - 8, l.y0, x1, FOOT), 1)]
            b = Box(l.x0 - 6, l.y0 - 3, x1, min(below) - 3 if below else FOOT)
        res.append((l, b))
    return res


ACR = r'(hs-crp|crp|pth|who|ada|ckd|kdigo|mt-k|q\d+|ldl|hdl|tsh|acth|gfr|ela)'


def sent(t):
    """a capitalised label in sentence case, its abbreviations kept in capitals (biochemistry)"""
    t = t[:1] + t[1:].lower()
    if book == 'bc': t = re.sub(r'\b' + ACR + r'\b', lambda m: m.group(0).upper().replace('HS-', 'hs-'), t)
    return t


def cap(t):
    t = re.split(r' — | \(', t)[0].strip()
    return sent(t)


def understand(pno):
    pg = doc[pno]; L = split_far(lines(pg)); D = [Draw(d) for d in pg.get_drawings()]
    code, title, sub, et, etn, hdr, mx = head(L)
    B = boxes(L, D, mx)
    C = dict(where='', picture='', cya=[], prof=[], extra=[], story=[], figs=[], slides=[], chain_t='', chain=[], top='')
    used = set(id(l) for l in hdr)
    for lab, b in B:
        k = lab.text
        ls = [l for l in L if l is not lab and inside(l, b, 2) and id(l) not in used]
        used.update(id(l) for l in ls); used.add(id(lab))
        if k.startswith('CHAPTER MAP'): continue  # the list of sections: the site has its own
        if k.startswith('WHERE WE ARE'): C['where'] = join(ls)
        elif k.startswith('PICTURE IT'): C['picture'] = join(ls)
        elif k.startswith('CAN YOU ANSWER'): C['cya'] = numbered(ls)
        elif k.startswith('THE STORY'): C['story'] = story(ls, b)
        elif k.startswith('FROM THE COURSE SLIDES'): C['slides'] = slides(pg, pno, L, D, b, code)
        elif k.startswith('FROM THE SLIDES') and any(inside(Box(*i['bbox']), b, 2) for i in pg.get_image_info()):
            C['extra'].append(f'<div class="xb clin"><div class="xl">{esc(cap(k))}</div>{photos(pg, Box(b.x0, lab.y1 + 1, b.x1, b.y1), L)}</div>')
        elif k.startswith('FROM THE SLIDES'): C['prof'] = bullets(cut(ls, b.x0, b.x1), D, b)
        elif k.startswith('IN CLASS'):
            C['extra'].append('<div class="xb clin"><div class="xl">In class, the prof said</div><ul>' + ''.join(f'<li>{x}</li>' for x in bullets(cut(ls, b.x0, b.x1), D, b)) + '</ul></div>')
        elif 'PAST-EXAM' in k or k.startswith('CASES SHOWN'):
            C['extra'].append(f'<div class="xb clin"><div class="xl">{esc(cap(k))}</div>{qpanel(cut(ls, b.x0, b.x1))}</div>')
        elif any(re.fullmatch(r'\d', s['text'].strip()) and rgb(s['color']) == WHITE for l in ls for s in l.spans):
            C['chain_t'], C['chain'] = cap(k), chain(ls)
        else:
            # biochemistry: the panel's own frame (drawn around its label) is not a picture
            Dp = [d for d in D if not (d.x0 <= lab.x0 and d.y0 <= lab.y0 and d.x1 >= lab.x1 and d.y1 >= lab.y1)] if book == 'bc' else D
            C['extra'].append(f'<div class="xb clin"><div class="xl">{esc(cap(k))}</div>{region(pg, pno, b, [l for l in L if l is not lab], Dp)}</div>')
    # biochemistry guide: "Where we are · ..." opens the sentence inside its tinted box (no label line)
    wb = next((b for l, b in B if l.text.startswith('WHERE WE ARE')), None)
    if not C['where']:
        wl = next((l for l in L if l.text.startswith('Where we are') and l.y0 < 140), None)
        if wl is not None:
            r = min([d for d in D if d.fill and d.w > 200 and inside(wl, d, 2)] or [None], key=lambda d: d.w * d.h if d else 0)
            wbx = Box(r.x0, r.y0, r.x1, r.y1) if r is not None else Box(wl.x0 - 4, wl.y0 - 3, wl.x1 + 4, wl.y1 + 14)
            ls = [l for l in L if inside(l, wbx, 2) and id(l) not in used]
            used.update(id(l) for l in ls)
            C['where'] = re.sub(r'^(?:<[^>]+>)*Where we are\s*·?\s*(?:</[^>]+>)*\s*', '', join(ls))
            C['where'] = re.sub(r'^((?:<[^>]+>)*)([a-z])', lambda m: m.group(1) + m.group(2).upper(), C['where'])
            wb = wbx
    mp = next((b for l, b in B if l.text.startswith('CHAPTER MAP')), None)
    if mp is None:  # biochemistry: the map's label shares its line with the section names: take the frame around it
        ml = next((l for l in L if l.text.startswith('CHAPTER MAP')), None)
        fr = [d for d in D if ml is not None and inside(ml, d, 2) and d.w > 200]
        if fr: r = min(fr, key=lambda d: d.w * d.h); mp = Box(r.x0, r.y0, r.x1, r.y1)
    if mp is not None and wb is not None and mp.y1 > wb.y1: wb = mp
    # the drawing between "where we are" and the story
    sb = next((l for l, b in B if l.text.startswith('THE STORY')), None)
    if wb and sb:
        fl = [l for l in L if id(l) not in used and wb.y1 < l.y0 and l.y0 < sb.y0 - 3]
        fd = [d for d in D if wb.y1 < d.y0 and d.y0 < sb.y0 - 3 and d.w < 540]
        if fl or fd:
            C['figs'] = [crop(pg, Box(min([x.x0 for x in fl + fd]), min([x.y0 for x in fl + fd]), max([x.x1 for x in fl + fd]), min(sb.y0 - 1, max([x.y1 for x in fl + fd]))))]
    tags = []
    if et is not None and re.search('[◎★]', et.text[1:]):
        for k, t in enumerate(t for t in re.split('([◎★][^◎★]*)', et.text) if t.strip()):
            tags.append(['ex' if k == 0 and 'EXAM-TESTED' in t else 'nv', esc(t.strip())])
    elif et is not None: tags.append(['ex', esc(et.text.strip())])
    if etn is not None: tags.append(['nv', esc(etn.text)])
    return dict(code=code, title=title, sub=sub, tags=tags, labels=[l.text for l, b in B], **C)


def qpanel(ls):
    """past-exam questions and class cases copied as printed: a question (or case) per paragraph, its options under it"""
    ps = []
    for l in sorted(ls, key=lambda l: (round(l.y0), l.x0)):
        first = next((x for x in l.spans if x['text'].strip()), None)
        opt = re.match(r'^[A-E]\.\s', l.text)
        if not ps or opt or (first is not None and bold(first) and not ps[-1][0] == 'q' or re.match(r'^\d{1,2}\.\s', l.text)):
            ps.append(['o' if opt else 'q', [l]])
        else: ps[-1][1].append(l)
    out, opts = '', []
    for k, L in ps:
        if k == 'o': opts.append(join(L)); continue
        if opts: out += '<p>' + '<br>'.join(opts) + '</p>'; opts = []
        out += f'<p>{join(L)}</p>'
    if opts: out += '<p>' + '<br>'.join(opts) + '</p>'
    return out


def story(ls, b):
    """two columns of small ideas: a coloured bold heading, then its paragraph"""
    mid = (b.x0 + b.x1) / 2
    res = []
    for col in (cut(ls, b.x0, mid), cut(ls, mid, b.x1)):
        cur = None
        for l in sorted(col, key=lambda l: l.y0):
            if l.is_bold and l.size >= 9.4 and rgb(l.color) != K['txt']:
                cur = [l, []]; res.append(cur)
            elif book == 'bc' and bold(l.spans[0]) and rgb(l.spans[0]['color']) != K['txt'] and l.spans[0]['text'].strip() \
                    and (cur is None or not (cur[1] or [cur[0]]) or l.y0 - max(x.y1 for x in ([cur[0]] if cur[0] else []) + cur[1]) > 2.5):
                # biochemistry guide: the idea's title is the bold coloured start of its first line
                n = 0
                while n < len(l.spans) and (bold(l.spans[n]) and rgb(l.spans[n]['color']) != K['txt'] or not l.spans[n]['text'].strip()): n += 1
                hd = Line(l.spans[:n], (l.x0, l.y0, l.x1, l.y1))
                rest = [Line(l.spans[n:], (l.x0, l.y0, l.x1, l.y1))] if n < len(l.spans) else []
                cur = [hd, rest]; res.append(cur)
            elif cur is not None: cur[1].append(l)
            else: cur = [None, [l]]; res.append(cur)
    return [[join([h], True) if h else '', join(x)] for h, x in res]


def chain(ls):
    starts = sorted([l for l in ls if l.spans and rgb(l.spans[0]['color']) == WHITE and re.fullmatch(r'\d', l.spans[0]['text'].strip())], key=lambda l: (round(l.y0 / 30), l.x0))
    res = []
    for i, s in enumerate(starts):
        nx = [t.x0 for t in starts if abs(t.y0 - s.y0) < 4 and t.x0 > s.x0]
        x1 = min(nx) - 2 if nx else 9999
        below = [t.y0 for t in starts if t.y0 > s.y0 + 6]
        y1 = min(below) - 2 if below else 9999
        body = [strip_lead(s, s.spans[0]['text'].strip())] + [l for l in ls if l is not s and s.x0 <= l.x0 < x1 and s.y0 + 2 < l.y0 < y1 and l.text not in ('→', '↓')]
        res.append(join(sorted(body, key=lambda l: l.y0)))
    return res


def slides(pg, pno, L, D, b, code, tag=''):
    """course slide pictures (a crop of the page) and the caption under each"""
    res = []
    imgs = sorted([i for i in pg.get_image_info() if inside(Box(*i['bbox']), b, 2)], key=lambda i: i['bbox'][0])
    frames = sorted([d for d in D if d.rectlike and inside(d, b, 2) and 60 < d.w < 300 and d.h > 40], key=lambda d: d.x0)
    for k, im in enumerate(imgs):
        ib = Box(*im['bbox'])
        fr = next((f for f in frames if inside(ib, f, 3)), None)
        col = fr if fr is not None else ib
        x0, x1 = col.x0 - 2, col.x1 + 2
        nm = f'{book}-{code.lower()}-{tag}sl{k + 1}.png'
        pg.get_pixmap(clip=pymupdf.Rect(ib.x0, ib.y0, ib.x1, ib.y1), dpi=220).save(os.path.join(out, 'img', nm))
        cl = [l for l in cut([l for l in L if col.y1 - 2 < l.y0 < b.y1], x0, x1)]
        res.append([f'img/{nm}', '', join(sorted(cl, key=lambda l: l.y0))])
    return res


def photos(pg, b, L):
    ims = [Box(*i['bbox']) for i in pg.get_image_info() if inside(Box(*i['bbox']), b, 2)]
    gs = []
    for im in sorted(ims, key=lambda r: (r.x0, r.y0)):
        g = next((g for g in gs if any(max(im.x0 - r.x1, r.x0 - im.x1, im.y0 - r.y1, r.y0 - im.y1) < 12 for r in g)), None)
        if g is None: gs.append([im])
        else: g.append(im)
    res = ''
    gbs = sorted([Box(min(r.x0 for r in g), min(r.y0 for r in g), max(r.x1 for r in g), max(r.y1 for r in g)) for g in gs], key=lambda r: r.x0)
    for i, gb in enumerate(gbs):
        xa = (gbs[i - 1].x1 + gb.x0) / 2 if i else b.x0
        xb = (gb.x1 + gbs[i + 1].x0) / 2 if i + 1 < len(gbs) else b.x1
        cl = sorted(cut([l for l in L if gb.y1 - 2 < l.y0 < min(b.y1, gb.y1 + 30)], xa, xb), key=lambda l: l.y0)
        res += crop(pg, gb).replace('</div>', f'<div class="cap">{join(cl)}</div></div>')
    return f'<div class="figs">{res}</div>'


PANEL = ('EXAM MEMO', 'TRAP', 'CHECK WITH PROF', 'CLINIC', 'BEYOND THE SLIDES', 'IN 3 LINES', 'NEXT', 'MNEMONIC', 'REMEMBER', 'KEY POINTS', 'KEY METHOD')


def legend(L, D):
    rects = [d for d in D if d.rectlike and d.fill and d.h < 16 and d.w < 90]
    for l in L:
        for s in l.spans:
            t = s['text'].strip()
            if t in CHIPS and rgb(s['color']) == WHITE:
                r = next((r for r in rects if inside(Box(*s['bbox']), r, 2.5)), None)
                if r is not None: CHIPCOL[tuple(round(v, 2) for v in r.fill)] = CHIPS[t]


def summary(pno):
    pg = doc[pno]; L = split_far(lines(pg)); D = [Draw(d) for d in pg.get_drawings()]
    legend(L, D)
    code, title, sub, et, etn, hdr, mx = head(L)
    W = mx + 523
    rects = [d for d in D if d.rectlike and d.fill and d.w > 100 and d.h > 25]
    S = dict(hot=[], memo='', trap='', in3='', goal='', extra=[], secs=[])
    used = set(id(l) for l in hdr)
    plabs = [l for l in L if is_lab(l) and (l.text.startswith(PANEL) or l.text.startswith('EXAM HOT LIST') or (l.x0 < mx + 9 and len(l.text) > 14))]
    ptop = FOOT
    PB = []
    for lab in plabs:
        own = [r for r in rects if inside(lab, r, 1) and lab.y0 - r.y0 < 14]
        if own: r = min(own, key=lambda r: r.w * r.h); b = Box(r.x0, r.y0, r.x1, r.y1)
        else:
            right = [m.x0 for m in plabs if m is not lab and abs(m.y0 - lab.y0) < 3 and m.x0 > lab.x0]
            x1 = min(right) - 6 if right else W
            below = [m.y0 for m in plabs if m.y0 > lab.y1 + 2 and m.x0 < x1] + [r.y0 for r in rects if r.y0 > lab.y1 + 2 and r.x0 < x1 and r.x1 > lab.x0 and any(inside(m, r, 1) for m in plabs)]
            b = Box(lab.x0 - 4, lab.y0 - 3, x1, min(below) - 3 if below else FOOT)
        ls = [l for l in L if l is not lab and inside(l, b, 2)]
        used.update(id(l) for l in ls); used.add(id(lab))
        k = lab.text
        if k.startswith('EXAM HOT LIST'): S['hot'] = hot(ls, b); continue
        PB.append(b.y0)
        if k.startswith('EXAM MEMO'): S['memo'] = '<br>'.join(paras(ls))
        elif k.startswith('IN 3 LINES'): S['in3'] = join(sorted(ls, key=lambda l: (round(l.y0), l.x0)))
        elif k.startswith('NEXT'): pass
        elif k.startswith('FROM THE SLIDES') and any(inside(Box(*i['bbox']), b, 2) for i in pg.get_image_info()):
            # real patients shown in class: each group of photos with the caption under it
            S['extra'].append(f'<div class="xb clin"><div class="xl">{esc(sent(k))}</div>{photos(pg, Box(b.x0, lab.y1 + 1, b.x1, b.y1), L)}</div>')
        elif ' — ' in k or not k.startswith(('TRAP', 'CHECK WITH PROF')):  # a boxed clinic / beyond-the-slides / practice-case panel
            S['extra'].append(f'<div class="xb clin"><div class="xl">{esc(sent(k))}</div>{region(pg, pno, Box(b.x0, lab.y1 + 1, b.x1, b.y1), [l for l in L if l is not lab], D)}</div>')
        else: S['trap'] = '<br>'.join(paras(ls))
    # what the 2 pages teach (top box of sheet 1/2)
    hl = [l for l in L if l.text.startswith('EXAM HOT LIST')]
    gy = min(hl[0].y0 - 2, 130) if hl else 112
    lx = min([x['bbox'][0] for l in L if 62 < l.y0 < gy for x in l.spans if x['text'].strip().startswith(('label colour', 'colour of the label'))] or [mx + 245])
    g0 = [l for l in L if 62 < l.y0 < gy and l.x0 < lx - 2 and id(l) not in used]
    gl = cut(g0, 0, lx - 2)
    st = [i for i, l in enumerate(gl) if l.text.startswith('After these')]
    if st: g0, gl = [l for l in g0 if l.y0 >= gl[st[0]].y0 - 1], gl[st[0]:]
    if gl and gl[0].text.startswith('After these'):
        used.update(id(l) for l in g0)
        S['goal'] = re.sub(r'^(?:<[^>]+>)*After these 2 pages you can\s*(?::|…|\.\.\.)?\s*(?:</[^>]+>)*\s*', '', join(gl))
    used.update(id(l) for l in L if 62 < l.y0 < 112 and l.x0 > mx + 240 and l.y1 < 100)
    # numbered sections
    nums = sorted([l for l in L if re.fullmatch(r'\d{1,2}', l.text) and l.is_bold and rgb(l.color) == WHITE and abs(l.size - K['num']) < .3 and l.x0 < mx + 12], key=lambda l: l.y0)
    # the panels under the last numbered section end it (a panel can also sit above the sections)
    ptop = min([y for y in PB if nums and y > nums[-1].y0] or [FOOT])
    for i, n in enumerate(nums):
        t = min([l for l in L if l.size > 12 and abs(l.y0 - n.y0) < 10], key=lambda l: abs(l.y0 - n.y0))
        bx = t.x0
        top = min(n.y0, t.y0) - 3
        y1 = (min(nums[i + 1].y0, min(l.y0 for l in L if l.size > 12 and abs(l.y0 - nums[i + 1].y0) < 10)) - 4) if i + 1 < len(nums) else ptop - 2
        sl = [l for l in L if top <= l.y0 < y1 and id(l) not in used and l is not n and l is not t]
        cue = sorted([l for l in sl if l.x1 < bx - 3], key=lambda l: l.y0)
        tags, qs = [], []
        for l in cue:
            if l.text == 'SLIDES': tags.append(['sl', 'Slides'])
            elif re.fullmatch(r'asked \d+×', l.text): tags.append(['ex', esc(l.text)])
            elif book == 'bc' and re.fullmatch(r'(?:(?:JUN|MT|RT|JAN)\d\d|MT-K|MOCK|CLASS)(?: (?:(?:JUN|MT|RT|JAN)\d\d|MOCK|MT-K|CLASS|SLIDES|\d+×))*', l.text.strip()): tags.append(['ex', esc(l.text.strip())])
            elif re.search(r'EXAM-TESTED · asked \d+×', l.text): tags.append(['ex', re.search(r'asked \d+×', l.text).group(0)])
            elif qs and l.y0 - qs[-1][-1].y1 < 3: qs[-1].append(l)
            else: qs.append([l])
        body = [l for l in sl if l.x1 >= bx - 3]
        key = []
        for l in sorted([l for l in body if l.x0 < bx + 6], key=lambda l: l.y0):
            if not key and l.text.startswith('→') and l.y0 < t.y1 + 8: key.append(l)
            elif key and rgb(l.color) == rgb(key[0].spans[-1]['color']) and l.x0 < bx + 3 and l.y0 - key[-1].y1 < 4: key.append(l)
            elif key: break
        keyh = re.sub(r'^(?:<[^>]+>)*→\s*(?:</[^>]+>)*\s*', '', join(key)) if key else ''
        Lb = [l for l in L if l not in key and l is not t and id(l) not in used]
        y0b = (max(l.y1 for l in key) if key else t.y1) + 1
        # underlines of the key sentence sit just inside the body box: drop them with the key
        Dk = [d for d in D if not (d.h < 2.5 and any(k.y0 < d.y0 < k.y1 + 3 and d.x0 >= k.x0 - 2 and d.x1 <= k.x1 + 2 for k in key + [t]))]
        bodyh = region(pg, pno, Box(bx - 6, y0b, W + 2, y1), Lb, Dk)
        used.update(id(l) for l in sl)
        S['secs'].append(dict(n=int(n.text), title=esc(t.text), key=keyh, cue=[join(q) for q in qs], tags=tags, body=bodyh))
    return dict(code=code, title=title, **S)


def hot(ls, b):
    mid = (b.x0 + b.x1) / 2
    res = []
    for col in (cut(ls, b.x0, mid), cut(ls, mid, b.x1)):
        cur = []
        for l in sorted(col, key=lambda l: l.y0):
            # an item starts with its number (1. 2.) or, in the biochemistry guide, with a white chip (2×, SLIDES, KEY)
            if re.match(r'^\d+\.\s', l.text) or (book == 'bc' and rgb(l.spans[0]['color']) == WHITE and l.spans[0]['text'].strip()): cur.append([l])
            elif cur: cur[-1].append(l)
        for it in cur:
            first = it[0]
            sp = first.spans
            tagh = ''
            m = re.match(r'^\d+\.\s*', first.text)
            rest = strip_lead(first, m.group(0)) if m else first
            t0 = rest.spans[0]['text'].strip()
            if re.fullmatch(r'\d+×', t0):
                tagh = f'<span class="tag ex">{t0}</span> '; rest = strip_lead(rest, t0)
            elif t0 in ('SLIDES', 'CLASS', 'LIKELY', 'KEY', 'NEW'):
                tagh = f'<span class="tag nv">{t0.title()}</span> '; rest = strip_lead(rest, t0)
            res.append(tagh + join([rest] + it[1:]))
    return res


def main():
    done = []
    pages = [(i, ' '.join(l.text for l in lines(p) if l.y0 < 45)) for i, p in enumerate(doc)]
    for i, top in pages:
        if 'UNDERSTANDIT' not in top.replace(' ', ''): continue
        if not head(lines(doc[i]))[0].startswith({'res': 'R', 'car': 'C', 'end': 'E', 'bc': 'C'}[book]): continue
        u = understand(i)
        s1, s2 = summary(i + 1), summary(i + 2)
        assert u['code'] == s1['code'] == s2['code'], (u['code'], s1['code'], s2['code'])
        code = u['code']
        C = dict(code=code, title=u['title'], prof_name=PROF, u_sub=esc(u['sub']), tags=u['tags'],
                 where=u['where'], figs=u['figs'], slides=u['slides'], story=u['story'], chain_t=u['chain_t'], chain=u['chain'],
                 picture=u['picture'], cya=u['cya'], prof=u['prof'], goal=s1['goal'], hot=s1['hot'] + s2['hot'],
                 secs=s1['secs'] + s2['secs'], memo=s1['memo'] or s2['memo'], trap=s1['trap'] or s2['trap'], in3=s1['in3'] or s2['in3'],
                 extra1=u['top'] + ''.join(u['extra']) + ''.join(s1['extra'] + s2['extra']))
        json.dump(C, open(os.path.join(out, f'ch_{code.lower()}.json'), 'w'), ensure_ascii=False, indent=1)
        print(code, u['title'][:40], '| labels', u['labels'], '| story', len(u['story']), 'figs', len(u['figs']), 'slides', len(u['slides']), 'chain', len(u['chain']),
              '| secs', len(C['secs']), 'hot', len(C['hot']), 'memo', bool(C['memo']), 'trap', bool(C['trap']), 'in3', bool(C['in3']))
        done.append(code)
    json.dump(CROPS, open(os.path.join(out, 'crops.json'), 'w'))
    print('DONE', len(done), done)


if __name__ == '__main__':
    main()
