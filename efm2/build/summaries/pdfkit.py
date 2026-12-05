"""Read a page region of a printed guide (PDF made from HTML) back into simple HTML for the site.
Generic pieces shared by the book adapters (vfmain.py, ...):
  lines()      text lines with their spans (merged on the same baseline)
  html()       spans -> HTML: red -> <r>, green -> <g>, bold -> <b>
  Region       the text lines and drawings of a rectangle, cut into blocks (XY-cut):
               tables (accent header cells), boxes (TRAP, REMEMBER ...), small cards, figures, paragraphs and lists
  figure()     a drawing exported as an SVG: the drawing without its words as a PNG, the words on top as real <text>,
               so "Hide the labels" and "Name it" work on it."""
import re, os, html as H
import pymupdf
from PIL import Image

# ---------------------------------------------------------------- spans and lines

def rgb(c): return ((c >> 16) & 255, (c >> 8) & 255, c & 255)


def kind(c):
    r, g, b = rgb(c)
    if r > 140 and g < 100 and b < 100: return 'r'
    if g > 95 and r < 90 and g > b + 10: return 'g'
    return ''


def bold(sp): return bool(sp['flags'] & 16) or 'Bold' in sp['font'] or 'Semi' in sp['font'] or 'Black' in sp['font'] or 'Heavy' in sp['font']


class Line:
    def __init__(self, spans, bbox):
        self.spans = spans
        self.x0, self.y0, self.x1, self.y1 = bbox
        self.size = max((s['size'] for s in spans if s['text'].strip()), default=spans[0]['size'])
        self.base = spans[0]['origin'][1]

    @property
    def text(self): return ''.join(s['text'] for s in self.spans).strip()

    @property
    def color(self):
        for s in self.spans:
            if s['text'].strip(): return s['color']
        return 0

    @property
    def is_bold(self): return all(bold(s) for s in self.spans if s['text'].strip())

    @property
    def italic(self): return all('Italic' in s['font'] for s in self.spans if s['text'].strip())

    def __repr__(self): return f'<{self.x0:.0f},{self.y0:.0f} {self.size:.1f} {self.text[:40]}>'


def lines(page, clip=None):
    """text lines of a page; pieces on the same baseline and close together are one line (inline chips)"""
    raw = []
    for b in page.get_text('dict', clip=clip, flags=pymupdf.TEXT_PRESERVE_WHITESPACE)['blocks']:
        if b['type'] != 0: continue
        for l in b['lines']:
            sps = [s for s in l['spans'] if s['text']]
            if not sps or not ''.join(s['text'] for s in sps).strip(): continue
            # split a line where two spans are far apart (two columns on one baseline)
            cur = [sps[0]]
            for s in sps[1:]:
                if s['bbox'][0] - cur[-1]['bbox'][2] > 3 * s['size']:
                    raw.append(cur); cur = [s]
                else: cur.append(s)
            raw.append(cur)
    out = [Line(s, (min(x['bbox'][0] for x in s), min(x['bbox'][1] for x in s), max(x['bbox'][2] for x in s), max(x['bbox'][3] for x in s))) for s in raw]
    out.sort(key=lambda l: (round(l.base), l.x0))
    merged = []
    for l in out:
        for m in merged:
            if abs(m.base - l.base) < 1.6 and -2 < l.x0 - m.x1 < 12 and abs(m.size - l.size) < 3 and l.text != '›' and not m.text.endswith('›'):
                if l.x0 - m.x1 > 1.5 and not m.spans[-1]['text'].endswith(' ') and not l.spans[0]['text'].startswith(' '):
                    m.spans.append(dict(l.spans[0], text=' '))
                m.spans += l.spans; m.x1 = max(m.x1, l.x1); m.y0 = min(m.y0, l.y0); m.y1 = max(m.y1, l.y1)
                m.size = max(m.size, l.size)
                break
        else: merged.append(l)
    return merged


def esc(t): return H.escape(t, quote=False)


def html(spans, plain_bold=False):
    """spans -> inline HTML; the colour carries the meaning (red key word, green term), bold stays bold"""
    parts = []
    for s in spans:
        t = s['text'].replace('­', '')
        k = kind(s['color'])
        if not k and bold(s) and not plain_bold and t.strip(): k = 'b'
        if parts and parts[-1][0] == k: parts[-1][1] += t
        else: parts.append([k, t])
    out = ''
    for k, t in parts:
        lead, core, trail = re.match(r'^(\s*)(.*?)(\s*)$', t, re.S).groups()
        out += esc(lead) + (f'<{k}>{esc(core)}</{k}>' if k and core else esc(core)) + esc(trail)
    return re.sub(r'\s+', ' ', out).strip()


KEEP_HYPHEN = False


def join(ls, plain_bold=False):
    """lines of one paragraph -> HTML, mending hyphenated line ends"""
    out = ''
    for l in ls:
        h = html(l.spans, plain_bold)
        if not out: out = h; continue
        m = re.search(r'([a-z0-9])[‐-]((?:</[a-z]>)*)$' if KEEP_HYPHEN else r'([a-z])[‐-]((?:</[a-z]>)*)$', out)
        if m and re.match(r'^[a-z]', re.sub(r'<[^>]+>', '', h)):
            # KEEP_HYPHEN: books printed without hyphenation, where a hyphen at a line end is part of the word
            out = out[:m.start() + 1] + (out[m.start() + 1] if KEEP_HYPHEN else '') + m.group(2) + h
        else: out += ' ' + h
    return out


# ---------------------------------------------------------------- drawings

class Draw:
    def __init__(self, d):
        self.d = d
        self.x0, self.y0, self.x1, self.y1 = d['rect']
        self.fill = d.get('fill'); self.color = d.get('color')
        self.w, self.h = self.x1 - self.x0, self.y1 - self.y0

    @property
    def rectlike(self):
        """a box (square or rounded corners): every point on the border of its bounding box"""
        if self.w < 0.5 or self.h < 0.5: return False
        pts = []
        for it in self.d['items']:
            if it[0] == 're': return True
            if it[0] == 'qu': return True
            pts += [p for p in it[1:] if hasattr(p, 'x')]
        tol = max(3.5, min(self.w, self.h) * .08)
        return all(min(abs(p.x - self.x0), abs(p.x - self.x1)) < tol or min(abs(p.y - self.y0), abs(p.y - self.y1)) < tol for p in pts)

    @property
    def rule(self):
        """a straight horizontal or vertical line (table rule, border)"""
        return (self.h < 1.6 and self.w > 6) or (self.w < 1.6 and self.h > 6)

    def __repr__(self): return f'D[{self.x0:.0f},{self.y0:.0f},{self.x1:.0f},{self.y1:.0f} {"R" if self.rectlike else "P"}]'


def hexc(c): return '#%02x%02x%02x' % tuple(int(v * 255) for v in c) if c else None


def inside(a, b, tol=1.5):
    return a.x0 >= b.x0 - tol and a.y0 >= b.y0 - tol and a.x1 <= b.x1 + tol and a.y1 <= b.y1 + tol


def overlap(a, b, tol=0):
    return a.x0 < b.x1 + tol and b.x0 < a.x1 + tol and a.y0 < b.y1 + tol and b.y0 < a.y1 + tol


class Box:
    def __init__(self, x0, y0, x1, y1): self.x0, self.y0, self.x1, self.y1 = x0, y0, x1, y1
    def __repr__(self): return f'B[{self.x0:.0f},{self.y0:.0f},{self.x1:.0f},{self.y1:.0f}]'


def bbox(items):
    return Box(min(i.x0 for i in items), min(i.y0 for i in items), max(i.x1 for i in items), max(i.y1 for i in items))


# ---------------------------------------------------------------- figures

class FigOut:
    """where figure images go, and the URL the page will use for them"""
    def __init__(self, pdf, outdir, url, prefix):
        self.pdf, self.outdir, self.url, self.prefix, self.n = pdf, outdir, url, prefix, 0
        os.makedirs(outdir, exist_ok=True)


def figure(fo, pno, box, texts, cap='', scale=3):
    """export the drawing in `box` of page `pno`: PNG without the words + SVG <text> for each word line"""
    fo.n += 1
    name = f'{fo.prefix}-p{pno + 1}-{fo.n}.png'
    doc = pymupdf.open(fo.pdf); pg = doc[pno]
    for l in texts:
        pg.add_redact_annot(pymupdf.Rect(l.x0, l.y0 + .3, l.x1, l.y1 - .3), fill=False)
    pg.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE, graphics=pymupdf.PDF_REDACT_LINE_ART_NONE, text=pymupdf.PDF_REDACT_TEXT_REMOVE)
    pad = 2
    r = pymupdf.Rect(box.x0 - pad, box.y0 - pad, box.x1 + pad, box.y1 + pad)
    pix = pg.get_pixmap(matrix=pymupdf.Matrix(scale, scale), clip=r, alpha=False)
    p = os.path.join(fo.outdir, name)
    pix.save(p)
    im = Image.open(p).convert('RGB').quantize(colors=96, method=Image.Quantize.MEDIANCUT)
    im.save(p, optimize=True)
    doc.close()
    w, h = r.width, r.height
    t = ''
    for l in sorted(texts, key=lambda l: (l.y0, l.x0)):
        s = next(s for s in l.spans if s['text'].strip())
        col = '#%06x' % s['color']
        fw = 700 if l.is_bold else 400
        txt = esc(l.text)
        t += (f'<text x="{l.x0 - r.x0:.1f}" y="{l.base - r.y0:.1f}" font-size="{l.size:.1f}" fill="{col}" font-weight="{fw}" '
              f'textLength="{l.x1 - l.x0:.1f}" lengthAdjust="spacingAndGlyphs">{txt}</text>')
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.1f} {h:.1f}" width="{w * 1.45:.0f}" height="{h * 1.45:.0f}" '
           f'style="font-family:\'Fira Sans\',Inter,sans-serif;max-width:{w * 1.6:.0f}px"><image href="{fo.url}/{name}" x="0" y="0" width="{w:.1f}" height="{h:.1f}"/>{t}</svg>')
    c = f'<div class="cap">{cap}</div>' if cap else ''
    return f'<div class="fig">{svg}{c}</div>'


# ---------------------------------------------------------------- a region -> blocks

BOXLAB = re.compile(r'^\W{0,3}\s*(TRAP|REMEMBER|CLINIC|CHECK WITH PROF|BEYOND THE SLIDES|TIP|NOTE|WHY|MNEMONIC|KEY|EXAM|WATCH OUT|CAREFUL|IN CLASS)\b')
BOXCLS = {'TRAP': 'trap', 'CLINIC': 'clin', 'CHECK WITH PROF': 'cwp', 'BEYOND THE SLIDES': 'cwp', 'WATCH OUT': 'trap', 'CAREFUL': 'trap'}


class Region:
    def __init__(self, page, pno, box, fo, accent, all_lines=None, all_draws=None, small=7.6, skip=(), ftabs=(), hmin=10.8, seed_gap=10):
        self.seed_gap = seed_gap
        self.page, self.pno, self.box, self.fo, self.accent, self.small, self.hmin = page, pno, box, fo, accent, small, hmin
        # tables found by pymupdf (gridded tables): [(bbox, [[cell rect or None, ...], ...])]
        self.ftabs = [ft for ft in ftabs if inside(Box(*ft[0]), box, 3)]
        L = all_lines if all_lines is not None else lines(page)
        D = all_draws if all_draws is not None else [Draw(d) for d in page.get_drawings()]
        self.L = [l for l in L if inside(l, box, 2) and l not in skip]
        self.D = [d for d in D if inside(d, box, 2) and not (d.w > box.x1 - box.x0 - 8 and d.h > box.y1 - box.y0 - 8)]

    # ---- figures first: they must stay whole
    def chains(self, used):
        """a row of boxes joined by › (a chain of steps)"""
        arrows = [l for l in self.L if l.text in ('›', '→', '➜', '▸', '>')]
        if len(arrows) < 2: return []
        frames = []
        for d in sorted(self.D, key=lambda d: -d.w * d.h):
            if not d.rectlike or d.w < 25 or d.h < 12 or d.h > 90: continue
            if any(inside(d, f, 1) and inside(f, d, 1) for f in frames): continue
            if any(inside(l, d, 1) for l in self.L if l not in arrows): frames.append(d)
        out = []
        rows = {}
        for f in frames:
            k = next((k for k in rows if abs(k - f.y0) < 4), f.y0); rows.setdefault(k, []).append(f)
        for k, fs in rows.items():
            fs.sort(key=lambda d: d.x0)
            ar = [a for a in arrows if abs((a.y0 + a.y1) / 2 - (fs[0].y0 + fs[0].y1) / 2) < 12]
            if len(fs) < 3 or len(ar) < len(fs) - 1: continue
            if not all(any(fs[i].x1 - 2 <= a.x0 and a.x1 <= fs[i + 1].x0 + 2 for a in ar) for i in range(len(fs) - 1)): continue
            steps = []
            for f in fs:
                ins = sorted([l for l in self.L if inside(l, f, 1) and l not in arrows], key=lambda l: (l.y0, l.x0))
                steps.append(join(ins)); used.update(id(l) for l in ins)
                used.update(id(e) for e in self.D if inside(e, f, 1))
            used.update(id(a) for a in ar)
            out.append(dict(box=bbox(fs + ar), steps=steps))
        return out

    def cards(self):
        """small frames with one big value and a short description (numbers to know)"""
        out, seen = [], set()
        for d in sorted(self.D, key=lambda d: -d.w * d.h):
            if not d.rectlike or d.w < 30 or d.w > 200 or d.h > 70: continue
            if d.fill and sum(d.fill) < 2.1: continue  # a dark box with white words belongs to a drawing
            ins = [l for l in self.L if inside(l, d, 1.5)]
            if any(id(l) in seen for l in ins): continue
            if any(e.rectlike and e.w > d.w + 6 and inside(d, e, .5) and any(not x.rectlike and (not x.rule or max(x.w, x.h) < 60) and inside(x, e, 1) for x in self.D) for e in self.D):
                continue  # a box inside a drawing
            if 2 <= len(ins) <= 4 and ins[0].size >= max(l.size for l in ins[1:]) + 1.5 and not any(x is not d and inside(x, d, 1) and not x.rectlike for x in self.D):
                out.append((d, ins)); seen.update(id(l) for l in ins)
        return out

    def figures(self, taken):
        def big_text(d): return any(id(l) not in taken and l.size >= self.small + 1.5 and inside(l, d, 1) for l in self.L)
        seeds = [d for d in self.D if id(d) not in taken and not d.rectlike and not d.rule and d.w * d.h > 4]
        seeds += [l for l in self.L if id(l) not in taken and l.size < self.small and not l.italic and not BOXLAB.match(l.text)]
        groups = []
        for s in seeds:
            hit = [g for g in groups if any(overlap(s, x, self.seed_gap) for x in g)]
            ng = [s] + [x for g in hit for x in g]
            groups = [g for g in groups if g not in hit] + [ng]
        # labels a little away from their drawing (a caption row above or below the shapes) join it
        def gap(a, b): return max(a.x0 - b.x1, b.x0 - a.x1, a.y0 - b.y1, b.y0 - a.y1, 0)
        drawn = [g for g in groups if any(isinstance(x, Draw) for x in g)]
        for g in [g for g in groups if not any(isinstance(x, Draw) for x in g)]:
            near = [d for d in drawn if gap(bbox(g), bbox(d)) < 22]
            if near: near[0].extend(g); groups.remove(g)
        def grow(g):
            b = bbox(g)
            changed = True
            while changed:
                changed = False
                for d in self.D:
                    if id(d) not in taken and d not in g and overlap(d, b, 2) and not big_text(d) and not (d.rectlike and d.w > (self.box.x1 - self.box.x0) * .9) and not (d.rule and d.w > 150):
                        g.append(d); b = bbox(g); changed = True
                for l in self.L:
                    if id(l) not in taken and l not in g and overlap(l, b, 6 if l.size < self.small else 1) and (l.size < self.small + 1 or any(isinstance(x, Draw) and x.w < 400 and inside(l, x, 1) for x in g)) and not l.italic:
                        g.append(l); b = bbox(g); changed = True
            return g
        groups = [grow(g) for g in groups]
        # groups that now touch are one drawing, unless the box around both would swallow running text
        def body_between(a, b):
            u = bbox(a + b)
            return sum(1 for l in self.L if id(l) not in taken and l not in a and l not in b and l.size >= self.small + 1 and u.x0 < (l.x0 + l.x1) / 2 < u.x1 and u.y0 < (l.y0 + l.y1) / 2 < u.y1) > 2
        merged = True
        while merged:
            merged = False
            for i in range(len(groups)):
                for j in range(i + 1, len(groups)):
                    if gap(bbox(groups[i]), bbox(groups[j])) < 24 and not body_between(groups[i], groups[j]):
                        groups[i] = grow(groups[i] + [x for x in groups[j] if x not in groups[i]]); del groups[j]; merged = True; break
                if merged: break
        # a group whose box holds running text is cut into pieces that do not
        def split(g):
            if not body_between(g, []): return [g]
            comps = []
            for x in g:
                hit = [c for c in comps if any(overlap(x, y, 3) for y in c)]
                nc = [x] + [y for c in hit for y in c]
                comps = [c for c in comps if c not in hit] + [nc]
            changed = True
            while changed:
                changed = False
                for i in range(len(comps)):
                    for j in range(i + 1, len(comps)):
                        if not body_between(comps[i], comps[j]):
                            comps[i] = comps[i] + comps[j]; del comps[j]; changed = True; break
                    if changed: break
            return comps
        groups = [c for g in groups for c in split(g)]
        # a group that grew over another drawing gives it back
        for i in range(len(groups)):
            for j in range(len(groups)):
                if i != j and len(groups[i]) > len(groups[j]):
                    sj = set(map(id, groups[j]))
                    if sum(id(x) in sj for x in groups[i]) > .5 * len(groups[j]):
                        groups[i] = [x for x in groups[i] if id(x) not in sj]
        out = []
        for g in groups:
            if not g: continue
            b = bbox(g)
            ds = [x for x in g if isinstance(x, Draw)]
            if not ds or (b.x1 - b.x0) * (b.y1 - b.y0) < 1800: continue
            # a real drawing has lines or curves, or several boxes (a flow chart); one coloured frame is just a text box
            shapes = {(round(d.x0 / 4), round(d.y0 / 4), round(d.x1 / 4), round(d.y1 / 4)) for d in ds if d.rectlike}
            if not any(not d.rectlike and (d.w * d.h > 30 or d.rule and max(d.w, d.h) < 60) for d in ds) and len(shapes) < 4: continue
            out.append(g)
        return out

    def blocks(self):
        """[(y0, x0, x1, html)] in reading order, columns kept side by side"""
        used = set()
        atoms = []  # (box, kind, payload)
        for ch in self.chains(used):
            atoms.append((ch['box'], 'chain', ch['steps']))
        for d, ins in self.cards():
            for l in ins: used.add(id(l))
            for e in self.D:
                if inside(e, d, 1): used.add(id(e))
            atoms.append((d, 'card', ins))
        # boxes: a filled frame holding a TRAP / REMEMBER ... label
        for d in self.D:
            if id(d) in used or not d.rectlike or not d.fill or d.w < 60: continue
            ins = [l for l in self.L if id(l) not in used and inside(l, d, 1.5)]
            if ins and BOXLAB.match(ins[0].text):
                for l in ins: used.add(id(l))
                used.add(id(d))
                for e in self.D:
                    if inside(e, d, 1.5): used.add(id(e))
                atoms.append((d, 'box', ins))
        # gridded tables
        for bb, rows in self.ftabs:
            tb = Box(*bb)
            ls = [l for l in self.L if id(l) not in used and inside(l, tb, 2)]
            def cell(c):
                if c is None: return None
                cb = Box(*c); cl = []
                for l in ls:
                    sp = [s for s in l.spans if inside(Box((s['bbox'][0] + s['bbox'][2]) / 2, (s['bbox'][1] + s['bbox'][3]) / 2, (s['bbox'][0] + s['bbox'][2]) / 2, (s['bbox'][1] + s['bbox'][3]) / 2), cb, .5)]
                    if sp and ''.join(s['text'] for s in sp).strip():
                        cl.append(Line(sp, (sp[0]['bbox'][0], l.y0, sp[-1]['bbox'][2], l.y1)))
                return join(sorted(cl, key=lambda l: (round(l.y0), l.x0)))
            trs = [[cell(c) for c in r] for r in rows]
            for l in ls: used.add(id(l))
            for d in self.D:
                if inside(d, tb, 2): used.add(id(d))
            atoms.append((tb, 'table', dict(head=trs[0], rows=trs[1:])))
        # tables: accent-filled header cells with white words
        for t in self.tables(used):
            for x in t['items']: used.add(id(x))
            atoms.append((t['box'], 'table', t))
        figs = self.figures(used)
        for g in figs:
            b = bbox(g)
            texts = [x for x in g if isinstance(x, Line)]
            cap = ''
            for l in self.L:  # an italic line just below or beside = caption
                if l.italic and l not in texts and l.y0 > b.y1 - 4 and l.y0 - b.y1 < 22 and l.x0 < b.x1 and l.x1 > b.x0:
                    cap = join([l], True); used.add(id(l)); b = bbox([b, l]) ; break
            for x in g: used.add(id(x))
            atoms.append((b, 'fig', (Box(*[getattr(bbox([y for y in g]), k) for k in ('x0', 'y0', 'x1', 'y1')]), texts, cap)))
        for l in self.L:
            if id(l) not in used: atoms.append((l, 'line', l))
        return self.layout(atoms)

    def tables(self, used):
        def white_in(d):
            return any(s['text'].strip() and rgb(s['color']) == (255, 255, 255) and inside(Box(*s['bbox']), d, 1) for l in self.L for s in l.spans)
        heads = [d for d in self.D if id(d) not in used and d.rectlike and d.fill and d.h < 40 and d.w > 8 and white_in(d)]
        heads.sort(key=lambda d: (round(d.y0), d.x0))
        rows = []
        for h in heads:
            for r in rows:
                if abs(r[0].y0 - h.y0) < 2 and abs(r[0].y1 - h.y1) < 2 and min(abs(h.x0 - x.x1) for x in r) < 3: r.append(h); break
            else: rows.append([h])
        out = []
        for hr in rows:
            if len(hr) < 2 and not any(d for d in self.D if d.rule and abs(d.y0 - hr[0].y1) < 40 and d.x0 < hr[0].x0 - 5): pass
            hb = bbox(hr)
            # the body: rules and cells below, inside the header's width (or starting a column to its left)
            x0 = hb.x0
            body = []
            y = hb.y1
            cand = sorted([d for d in self.D if id(d) not in used and d not in hr and not any(BOXLAB.match(l.text) and inside(l, d, 1) for l in self.L) and d.y0 >= hb.y1 - 1 and d.x1 <= hb.x1 + 2 and d.x1 > hb.x0 + 5 and d.x0 >= hb.x0 - 120 and (d.rule or (d.rectlike and d.h < 60))], key=lambda d: d.y0)
            for d in cand:
                if d.y0 - y > 48: break
                body.append(d); y = max(y, d.y1)
            if not body or not any(d.rule for d in body): continue
            if len(hr) < 2 and hb.x1 - hb.x0 < (self.box.x1 - self.box.x0) * .5: continue
            x0 = min([hb.x0] + [d.x0 for d in body])
            # a first column without a header cell: row labels just left of the header
            lab = [l for l in self.L if id(l) not in used and hb.y1 < l.y0 < y and l.x1 <= hb.x0 + 2 and l.x0 >= hb.x0 - 120]
            if lab: x0 = min(x0, min(l.x0 for l in lab) - 2)
            tb = Box(x0, hb.y0, hb.x1, y)
            cols = [(x0, hr[0].x0)] if hr[0].x0 - x0 > 8 else []
            cols += [(d.x0, d.x1) for d in sorted(hr, key=lambda d: d.x0)]
            ys = sorted({round(d.y0, 1) for d in body if d.rule} | {round(d.y1, 1) for d in body if d.rule} | {round(d.y0, 1) for d in body if not d.rule} | {round(d.y1, 1) for d in body if not d.rule})
            cuts = [hb.y1]
            for v in ys:
                if v - cuts[-1] > 6: cuts.append(v)
            if tb.y1 - cuts[-1] > 6: cuts.append(tb.y1)
            ls = [l for l in self.L if id(l) not in used and inside(l, tb, 1.5)]
            def cell(c0, c1, r0, r1):
                # by spans, not lines: words of two cells on one baseline were read as one line
                cl = []
                for l in ls:
                    if not ((l.y0 + l.y1) / 2 > r0 and (l.y0 + l.y1) / 2 < r1): continue
                    sp = [s for s in l.spans if c0 - 2 <= s['bbox'][0] < c1 - 2]
                    if sp and ''.join(s['text'] for s in sp).strip():
                        cl.append(Line(sp, (sp[0]['bbox'][0], l.y0, sp[-1]['bbox'][2], l.y1)))
                return join(sorted(cl, key=lambda l: (l.y0, l.x0)))
            head = [cell(c0, c1, hb.y0, hb.y1) for c0, c1 in cols]
            trs = [[cell(c0, c1, cuts[i], cuts[i + 1]) for c0, c1 in cols] for i in range(len(cuts) - 1)]
            trs = [r for r in trs if any(r)]
            out.append(dict(box=tb, head=head, rows=trs, items=hr + body + ls))
        return out

    def layout(self, atoms):
        """XY-cut: stack bands top to bottom; inside a band, put columns side by side"""
        def cols(at):
            s = sorted(at, key=lambda a: a[0].x0)
            groups, cur, xmax = [], [s[0]], s[0][0].x1
            for a in s[1:]:
                if a[0].x0 > xmax + 6: groups.append(cur); cur = [a]
                else: cur.append(a)
                xmax = max(xmax, a[0].x1)
            groups.append(cur)
            return groups

        def cut(at):
            if len(at) <= 1: return ('leaf', at)
            # columns first: a gutter running down the whole band keeps each column's flow together
            g = cols(at)
            if len(g) > 1 and all(len(x) > 1 for x in g): return ('h', [cut(x) for x in g])
            s = sorted(at, key=lambda a: a[0].y0)
            groups, cur, ymax = [], [s[0]], s[0][0].y1
            for a in s[1:]:
                gap = a[0].y0 - ymax
                if gap > -.5 and (a[1] != 'line' or cur[-1][1] != 'line' or gap > max(5, .62 * a[0].size)):
                    groups.append(cur); cur = [a]
                else: cur.append(a)
                ymax = max(ymax, a[0].y1)
            groups.append(cur)
            if len(groups) > 1: return ('v', [cut(g) for g in groups])
            s = sorted(at, key=lambda a: a[0].x0)
            groups, cur, xmax = [], [s[0]], s[0][0].x1
            for a in s[1:]:
                if a[0].x0 > xmax + 6: groups.append(cur); cur = [a]
                else: cur.append(a)
                xmax = max(xmax, a[0].x1)
            groups.append(cur)
            if len(groups) > 1: return ('h', [cut(g) for g in groups])
            return ('leaf', at)
        return self.render(cut(atoms))

    def render(self, node):
        k, ch = node
        if k == 'v':
            out = [self.render(c) for c in ch]
            # consecutive text bands are one flow: lists cut by a band gap are joined again
            return re.sub(r'</(ul|ol)><\1>', '', ''.join(out))
        if k == 'h':
            cols = [self.render(c) for c in ch]
            cols = [c for c in cols if c.strip()]
            if len(cols) == 1: return cols[0]
            return '<div class="two">' + ''.join(f'<div>{c}</div>' for c in cols) + '</div>'
        return self.leaf(ch)

    def leaf(self, at):
        out = ''
        ls = [a for a in at if a[1] == 'line']
        if ls: out += self.text([a[2] for a in ls])
        for b, kd, p in sorted(at, key=lambda a: (round(a[0].y0), a[0].x0)):
            if kd == 'fig': out += figure(self.fo, self.pno, p[0], p[1], p[2])
            elif kd == 'table' and not any(c for r in [p['head']] + p['rows'] for c in r if c):
                continue
            elif kd == 'table':
                th = ''.join(f'<th>{c}</th>' for c in p['head'] if c is not None)
                th = f'<tr>{th}</tr>' if any(p['head']) else ''
                out += '<table class="t">' + th + ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r if c is not None) + '</tr>' for r in p['rows']) + '</table>'
            elif kd == 'box':
                first = p[0]
                m = BOXLAB.match(first.text)
                lab = m.group(1)
                lab_full = re.match(r'^\W{0,3}\s*' + re.escape(lab), first.text).group(0).strip()
                body = join([strip_lead(first, lab_full)] + p[1:])
                out += f'<div class="xb {BOXCLS.get(lab, "rem")}"><b class="xl">{esc(lab_full)}</b> {body}</div>'
            elif kd == 'chain':
                out += '<div class="flow">' + '<div class="ar">›</div>'.join(f'<div class="st">{s}</div>' for s in p) + '</div>'
            elif kd == 'card':
                out += f'<div class="cards"><div class="card"><div class="v">{esc(p[0].text)}</div><div class="d">{join(p[1:], True)}</div></div></div>'
        out = re.sub(r'</div></div><div class="cards"><div class="card">', '</div><div class="card">', out)
        return out

    def text(self, ls):
        """lines -> headings, paragraphs and lists"""
        ls = sorted(ls, key=lambda l: (round(l.y0), l.x0))
        # bullets: a lone '•' (or 1. 2.) left of a line on the same baseline
        marks = {}
        rest = []
        for l in ls:
            if re.fullmatch(r'[•·▪●◦]|\d{1,2}\.', l.text): marks[id(l)] = l
            else: rest.append(l)
        items = []  # [kind, [lines], x0]
        for l in rest:
            mk = next((m for m in marks.values() if abs(m.base - l.base) < 2 and 0 <= l.x0 - m.x1 < 14), None)
            mx = mk.x0 if mk is not None else l.x0
            if mk is None and re.match(r'^[•▪◦]\s', l.text):
                mk = l; l = strip_lead(l, l.text[0])
            elif mk is None and re.match(r'^\d{1,2}\.\s', l.text) and l.size < 11:
                mk = Line([dict(l.spans[0], text='1.')], (l.x0, l.y0, l.x0 + 6, l.y1)); l = strip_lead(l, re.match(r'^\d{1,2}\.', l.text).group(0))
            head = l.size >= self.hmin and l.is_bold or (l.size >= self.hmin + .2)
            if mk is not None:
                items.append(['ol' if mk.text[0].isdigit() else 'li', [l], l.x0, mx])
            elif head:
                if items and items[-1][0] == 'h' and l.y0 - items[-1][1][-1].y1 < 6: items[-1][1].append(l)
                else: items.append(['h', [l], l.x0])
            elif items and items[-1][0] in ('li', 'ol', 'p') and l.y0 - items[-1][1][-1].y1 < l.size * .75 and abs(l.size - items[-1][1][-1].size) < 1 \
                    and (abs(l.x0 - items[-1][2]) < 4 or items[-1][0] != 'p' and abs(l.x0 - items[-1][3]) < 4):
                items[-1][1].append(l)
            else: items.append(['p', [l], l.x0])
        out, lst = '', None
        for k, L, *_ in items:
            if k in ('li', 'ol'):
                tag = 'ul' if k == 'li' else 'ol'
                if lst != tag:
                    if lst: out += f'</{lst}>'
                    out += f'<{tag}>'; lst = tag
                out += f'<li>{join(L)}</li>'
                continue
            if lst: out += f'</{lst}>'; lst = None
            if k == 'h': out += f'<p class="lbl">{join(L, True)}</p>'
            else: out += f'<p>{join(L)}</p>'
        if lst: out += f'</{lst}>'
        return out


def strip_lead(l, lead):
    """a copy of line l without its first characters `lead` (a bullet, a box label)"""
    n = len(re.sub(r'\s', '', lead)); sp = []
    for s in l.spans:
        if n > 0:
            txt = s['text']; k = 0
            while k < len(txt) and n > 0:
                if not txt[k].isspace(): n -= 1
                k += 1
            s = dict(s, text=txt[k:].lstrip() if n == 0 else '')
            if not s['text'].strip(): continue
        sp.append(s)
    while len(sp) > 1 and not sp[0]['text'].strip(): sp = sp[1:]  # the space after the bullet is not where the text starts
    c = Line(sp or l.spans, (l.x0, l.y0, l.x1, l.y1))
    if sp: c.x0 = sp[0]['bbox'][0]
    return c
