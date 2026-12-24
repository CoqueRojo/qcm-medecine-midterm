#!/usr/bin/env python3
"""One rule for every space of the site (SAM, 24 Dec 2026): the Fibonacci numbers.
1 2 3 5 8 13 21 34 55 89 px, for every margin, padding and gap. Nothing in between.

python3 build/spacing.py        lists the spaces outside the scale (exit 1 if there is one)
python3 build/spacing.py --fix  moves each one to the nearest number of the scale (nearest in proportion)

Not concerned: sizes (width, height, font, radius), positions (top, left, inset), scroll-margin, 0, and values in %, em, vw.
"""
import glob, os, re, sys
SCALE = (1, 2, 3, 5, 8, 13, 21, 34, 55, 89)
MAX = 120                      # above: the width of a page inside a calc(), not a space
KEEP = {'1.5px'}               # half of a 3 px mark, to centre it
SIDE = r'(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?'
DECL = re.compile(r'(?<![-\w])((?:margin|padding)' + SIDE + r'|(?:row-|column-|grid-)?gap)(\s*:\s*)([^;{}"\'`]+)')
NUM = re.compile(r'(?<![\w.])(\d*\.?\d+)px')
near = lambda n: min(SCALE, key=lambda s: max(s / n, n / s))

def files():
    here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
    js = [f for f in glob.glob(here + '/*.js') if not f.endswith(('gloss-data.js', 'icons.js'))]
    return sorted(glob.glob(here + '/*.css') + js + [here + '/index.html'])

def run(fix):
    bad = 0
    for f in files():
        src = open(f, encoding='utf-8').read()
        def decl(m):
            nonlocal bad
            def num(n):
                nonlocal bad
                v = float(n[1])
                if not v or v in SCALE or v > MAX or n[0] in KEEP: return n[0]
                bad += 1
                if not fix: print(f"{os.path.basename(f)}:{src.count(chr(10), 0, m.start()) + 1}  {m[0].strip()[:90]}  ({n[0]} -> {near(v)}px)")
                return f'{near(v)}px'
            return m[1] + m[2] + NUM.sub(num, m[3])
        out = DECL.sub(decl, src)
        if fix and out != src: open(f, 'w', encoding='utf-8').write(out)
    print(f"{bad} spaces {'moved to' if fix else 'outside'} the scale")
    return bad and not fix

if __name__ == '__main__': sys.exit(1 if run('--fix' in sys.argv) else 0)
