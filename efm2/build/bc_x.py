import pdfplumber, re, sys, json
pdf = pdfplumber.open(sys.argv[1]); out = []
for i, pg in enumerate(pdf.pages):
    t = pg.extract_text() or ''
    if 'Copied as written' not in t: continue
    W, H = pg.width, pg.height
    hits = pg.search(r'A\s*N\s*S\s*W\s*E\s*R\s*S')
    ya = hits[0]['top'] if hits else H
    top = pg.search(r'Copied as written')
    yt = top[0]['bottom'] if top else 0
    ch = re.search(r'\b(C\d+[ab]?)\b', t)
    d = dict(page=i + 1, ch=ch.group(1) if ch else '?')
    for half, (x0, x1) in (('qL', (0, W / 2)), ('qR', (W / 2, W)), ('aL', (0, W / 2)), ('aR', (W / 2, W))):
        y0, y1 = (yt, ya) if half[0] == 'q' else (ya + 12, H - 30)
        d[half] = (pg.crop((x0, y0, x1, y1)).extract_text() or '') if y1 > y0 + 2 else ''
    out.append(d)
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
print(len(out), [(d['page'], d['ch']) for d in out])
