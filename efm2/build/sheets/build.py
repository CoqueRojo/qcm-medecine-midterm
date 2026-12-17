#!/usr/bin/env python3
"""Formulas and normal values sheets (#/sheet/<module>): build/sheets/sheets.txt → efm2/sheets.js.
Every number written in sheets.txt must be in the summary of its chapter (sum/<module>-<sub>-<chapter>.js),
so the sheet never says anything the checked summaries do not say. Run from efm2/: python3 build/sheets/build.py"""
import json, re, sys, html, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
src = open('build/sheets/sheets.txt', encoding='utf-8').read().split('\n')
ready = json.loads(re.search(r'EFM2_SUMS\s*=\s*(\{.*?\});', open('sum/ready.js', encoding='utf-8').read(), re.S).group(1))
out, cur, bad, n = {}, None, [], 0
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
for ln, l in enumerate(src, 1):
    l = l.rstrip()
    if not l or l.startswith('#') and not l.startswith('## '): continue
    if l.startswith('## '):
        key = l[3:].strip(); mod, sub, ch = key.split('-')
        if ch not in ready.get(mod + '-' + sub, []): bad.append(f'line {ln}: no summary {key}'); cur = None; continue
        cur = {'sub': sub, 'ch': ch, 'items': []}; out.setdefault(mod, []).append(cur); body = text_of(key); continue
    f = l.startswith('= ')
    t, v = [x.strip() for x in (l[2:] if f else l).split('|', 1)]
    for num in re.findall(r'\d+(?:[.,]\d+)?', t + ' ' + v):
        if not re.search(r'(?<![\d.,])' + re.escape(num) + r'(?![\d])', body): bad.append(f'line {ln}: {num} not in {key} ({t})')
    cur['items'].append({'t': t, 'v': v, 'f': 1} if f else {'t': t, 'v': v}); n += 1
if bad: print('\n'.join(bad)); sys.exit(1)
open('sheets.js', 'w', encoding='utf-8').write('/* formulas and normal values, from the course summaries (build/sheets/build.py, source build/sheets/sheets.txt) */\nwindow.EFM2_SHEETS = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(f'{n} lines, {sum(len(v) for v in out.values())} chapters → sheets.js')
