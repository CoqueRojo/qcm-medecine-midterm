#!/usr/bin/env python3
"""Text per slide for each deck in a folder: <folder>/<d>.pdf|pptx -> <out>/<d>.txt ("S<n> text" one line per slide)."""
import sys, pathlib, subprocess, re
src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
for f in sorted(src.iterdir()):
    lines = []
    if f.suffix == '.pdf':
        m = re.search(r'Pages:\s+(\d+)', subprocess.run(['pdfinfo', str(f)], capture_output=True, text=True).stdout)
        if not m:
            print(f.stem, 'skipped: pdfinfo gave no page count'); continue
        n = int(m.group(1))
        for i in range(1, n + 1):
            t = subprocess.run(['pdftotext', '-f', str(i), '-l', str(i), '-layout', str(f), '-'], capture_output=True, text=True).stdout
            lines.append(f'S{i} ' + re.sub(r'\s+', ' ', t).strip())
    elif f.suffix == '.pptx':
        import zipfile, html
        z = zipfile.ZipFile(f)
        names = sorted((n for n in z.namelist() if re.fullmatch(r'ppt/slides/slide\d+\.xml', n)), key=lambda n: int(re.search(r'(\d+)', n.rsplit('/', 1)[1]).group(1)))
        # slide order = presentation order
        pres = z.read('ppt/presentation.xml').decode('utf8', 'ignore'); rels = z.read('ppt/_rels/presentation.xml.rels').decode('utf8', 'ignore')
        rid = dict(re.findall(r'Id="(rId\d+)"[^>]*Target="(?:/ppt/)?(slides/slide\d+\.xml)"', rels)); rid.update({a: b for b, a in re.findall(r'Target="(?:/ppt/)?(slides/slide\d+\.xml)"[^>]*Id="(rId\d+)"', rels)})
        order = ['ppt/' + rid[r] for r in re.findall(r'<p:sldId [^>]*r:id="(rId\d+)"', pres) if r in rid] or names
        order = [n for n in order if not re.search(r'<p:sld [^>]*show="0"', z.read(n).decode('utf8', 'ignore')[:600])]  # hidden slides are not in the viewer
        for i, n in enumerate(order, 1):
            x = z.read(n).decode('utf8', 'ignore')
            paras = [''.join(re.findall(r'<a:t>([^<]*)</a:t>', para)) for para in re.findall(r'<a:p>.*?</a:p>', x, flags=re.S)]
            lines.append(f'S{i} ' + html.unescape(' / '.join(t for t in paras if t.strip())))
    else:
        continue
    (out / (f.stem + '.txt')).write_text('\n'.join(lines))
    print(f.stem, len(lines), sum(len(l.split()) for l in lines))
