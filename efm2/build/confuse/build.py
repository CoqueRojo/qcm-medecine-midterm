#!/usr/bin/env python3
"""The "Don't mix up" tables (#/mix/<module>): build/confuse/<module>.txt → confuse/<module>.js (loaded on demand) + confuse/index.js (what exists).
Format, one block per chapter:
  ## <module>-<sub>-<chapter>
  = Title of the table (a short question)
  | | Column A | Column B | …        2 to 4 look-alikes, the first cell stays empty
  | Criterion | cell | cell | …      "~cell" = shown, never asked in the quiz ; "~" alone = empty cell
  > a clue under the table           "*word*" = bold (clues only)
Every asked cell becomes a quiz question: title + criterion + cell → which column?
So the build refuses: a number that is not in the summary of the chapter (sum/<key>.js), two columns with the same answer,
a cell that gives its column away, a row that is too short, a chapter without a table.
Run from anywhere: python3 build/confuse/build.py"""
import glob, html, json, os, re, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
ready = json.loads(re.search(r'EFM2_SUMS\s*=\s*(\{.*?\});', open('sum/ready.js', encoding='utf-8').read(), re.S).group(1))
# chapters that are not on the final (same list as the morning sheet)
SKIP = {f'anat3-mx-{c}' for c in ('F1', 'F2a', 'F2b', 'F3a', 'F3b', 'O1', 'O2', 'O3')} | {'bioc-bc-C12'}
STOP = {'with', 'from', 'then', 'only', 'high', 'low', 'left', 'right', 'the', 'and', 'not', 'type', 'cell', 'cells', 'syndrome', 'disease', 'after', 'before', 'that', 'does', 'normal'}

def text_of(key):
    t = open(f'sum/{key}.js', encoding='utf-8').read()
    d = json.loads(t[t.index('(') + 1:t.rindex(')')])
    strs = []
    def walk(x):
        if isinstance(x, str): strs.append(x)
        elif isinstance(x, dict): [walk(v) for v in x.values()]
        elif isinstance(x, list): [walk(v) for v in x]
    walk(d)
    t = html.unescape(re.sub(r'</?[a-zA-Z][^>]*>', ' ', ' '.join(strs)))
    return re.sub(r'[\s\u202f\u00a0]+', ' ', t)

def fmt(s):
    s = html.escape(s, quote=False)
    if s.count('*') % 2: raise ValueError('odd number of *')
    return re.sub(r'\*([^*]+)\*', r'<b>\1</b>', s)

words = lambda s: {w for w in re.findall(r'[a-zà-ÿα-ω0-9]+', s.lower()) if len(w) > 3 and w not in STOP}
bad, warn, out, seen = [], [], {}, set()

for f in sorted(glob.glob('build/confuse/*.txt')):
    fn = os.path.basename(f); chap = tab = None; body = key = ''
    def err(m): bad.append(f'{fn}:{ln}: {key} {m}')
    for ln, l in enumerate(open(f, encoding='utf-8').read().split('\n'), 1):
        l = l.rstrip()
        if not l or l.startswith('# '): continue
        if l.startswith('## '):
            key = l[3:].strip(); mod, sub, ch = key.split('-'); tab = None
            if ch not in ready.get(f'{mod}-{sub}', []): err('has no summary'); chap = None; continue
            if key in seen: err('is there twice')
            if key in SKIP: err('is not on the final')
            seen.add(key); chap = []; body = text_of(key)
            out.setdefault(mod, {}).setdefault(sub, {})[ch] = chap; continue
        if chap is None: continue
        if l.startswith('= '):
            tab = {'t': html.escape(l[2:].strip(), quote=False), 'c': [], 'r': []}; chap.append(tab)
        elif tab is None: err('text before the first table'); continue
        elif l.startswith('| '):
            c = [x.strip() for x in l[1:].split('|')]
            if not tab['c']:
                if c[0]: err('the first cell of the header must be empty')
                if not 2 <= len(c) - 1 <= 4: err(f'{len(c) - 1} columns: {l[:50]}')
                if len(set(c[1:])) < len(c) - 1: err('two columns with the same name')
                tab['c'] = [html.escape(x, quote=False) for x in c[1:]]; raw = c[1:]
            else:
                if len(c) - 1 != len(tab['c']): err(f'{len(c) - 1} cells for {len(tab["c"])} columns: {l[:60]}'); continue
                if not c[0]: err('a row without a criterion')
                cells = [x.lstrip('~').strip() for x in c[1:]]; ask = [i for i, x in enumerate(c[1:]) if not x.startswith('~')]
                if any(not x for i, x in enumerate(cells) if i in ask): err(f'an empty cell: {l[:60]}')
                for i in ask:
                    if any(j != i and cells[j].lower() == cells[i].lower() for j in range(len(cells))): err(f'same answer in two columns: "{cells[i]}"')
                    give = words(cells[i]) & words(raw[i])
                    if give: warn.append(f'{fn}:{ln}: {key} "{cells[i]}" says its column "{raw[i]}" {sorted(give)}')
                # shown but not asked: the position of the asked cells is enough
                r = [html.escape(c[0], quote=False), [html.escape(x, quote=False) for x in cells]]
                if len(ask) < len(cells): r.append(ask)
                tab['r'].append(r)
        elif l.startswith('> '):
            try: tab.setdefault('n', []).append(fmt(l[2:].strip()))
            except ValueError as e: err(str(e))
        else: err(f'unknown line: {l[:50]}')
        for num in re.findall(r'\d+(?:[.,]\d+)?', l):
            if not re.search(r'(?<![\d.,])' + re.escape(num) + r'(?![\d])', body): err(f'{num} is not in the summary: {l[:80]}')

want = {f'{k}-{c}' for k, v in ready.items() for c in v} - SKIP
for k in sorted(want - seen): bad.append(f'{k}: no table')
nt = nq = 0; index = {}
for mod, subs in out.items():
    for sub, chs in subs.items():
        subs[sub] = chs = dict(sorted(chs.items(), key=lambda x: [int(p) if p.isdigit() else p for p in re.split(r'(\d+)', x[0])]))
        for ch, tabs in chs.items():
            q = 0
            if not tabs: bad.append(f'{mod}-{sub}-{ch}: no table')
            for t in tabs:
                a = sum(len(r[2]) if len(r) > 2 else len(r[1]) for r in t['r'])
                if not t['r']: bad.append(f'{mod}-{sub}-{ch}: empty table {t["t"]}')
                if not a: bad.append(f'{mod}-{sub}-{ch}: nothing to ask in {t["t"]}')
                q += a
            nt += len(tabs); nq += q; index.setdefault(mod, {}).setdefault(sub, {})[ch] = [len(tabs), q]
if warn: print('\n'.join(warn), f'\n{len(warn)} cells give their column away')
if bad: print('\n'.join(bad), f'\n{len(bad)} errors')
if bad or warn: sys.exit(1)
os.makedirs('confuse', exist_ok=True)
J = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
# a number stays on the line of its sign
J0 = J
J = lambda x: re.sub(r'(\d) %', '\\1\u00a0%', re.sub(r'([<>≤≥≈]|&lt;|&gt;) (\d)', '\\1\u00a0\\2', J0(x)))
for mod, subs in out.items():
    open(f'confuse/{mod}.js', 'w', encoding='utf-8').write(f'/* "Don\'t mix up" tables, from the course summaries (build/confuse/build.py, source build/confuse/{mod}.txt) */\n(window.EFM2_CONF_D = window.EFM2_CONF_D || {{}}).{mod} = {J(subs)};\n')
open('confuse/index.js', 'w', encoding='utf-8').write(f'/* chapters with "Don\'t mix up" tables: [tables, quiz questions] (build/confuse/build.py) */\nwindow.EFM2_CONF_I = {J(index)};\n')
print(f'{nt} tables, {nq} quiz questions, {len(seen)} chapters')
