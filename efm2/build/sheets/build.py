#!/usr/bin/env python3
"""Formulas and normal values sheets (#/sheet/<module>): build/sheets/sheets.txt → efm2/sheets.js.
Every number written in sheets.txt must be in the summary of its chapter (sum/<module>-<sub>-<chapter>.js),
so the sheet never says anything the checked summaries do not say. Run from efm2/: python3 build/sheets/build.py"""
import json, re, sys, html, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
src = open('build/sheets/sheets.txt', encoding='utf-8').read().split('\n')
ready = json.loads(re.search(r'EFM2_SUMS\s*=\s*(\{.*?\});', open('sum/ready.js', encoding='utf-8').read(), re.S).group(1))
out, cur, bad, n, nk = {}, None, [], 0, 0
# question id → the papers it comes from, to say who asked a value (the AI questions never count)
QS = {}
for fn in ('bioc', 'td-bioc', 'phy2'):
    d, _ = json.JSONDecoder().raw_decode(re.sub(r'^.*?EFM2\.(?:add\(|more\("[^"]+",)', '', open(f'data/{fn}.js', encoding='utf-8').read(), count=1, flags=re.S).lstrip())
    for q in d['q'] if isinstance(d, dict) else d: QS[q['id']] = [y for x in q['src'] for y in x.split(';')]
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
    k = l.startswith('*'); l = l[1:].strip() if k else l   # one of the few values to remember
    ids = []
    if k and '@' in l: l, x = l.rsplit('@', 1); ids = x.split()
    f = l.startswith('= ')
    t, v, *why = [x.strip() for x in (l[2:] if f else l).split('|', 2)]
    for num in re.findall(r'\d+(?:[.,]\d+)?', t + ' ' + v):
        if not re.search(r'(?<![\d.,])' + re.escape(num) + r'(?![\d])', body): bad.append(f'line {ln}: {num} not in {key} ({t})')
    it = {'t': t, 'v': v}
    if f: it['f'] = 1
    if k:
        it['k'] = 1; nk += 1
        srcs = []
        for i in ids:
            if i not in QS: bad.append(f'line {ln}: no question {i}'); continue
            for x in QS[i]:
                x = x.split('·')[0].strip()
                if x and x not in srcs: srcs.append(x)
        if not srcs and not why: bad.append(f'line {ln}: a value to remember needs a reason ({t})')
        if srcs: it['s'] = srcs
        if why: it['w'] = why[0]
    elif why: bad.append(f'line {ln}: too many | ({t})')
    cur['items'].append(it); n += 1
if bad: print('\n'.join(bad)); sys.exit(1)
open('sheets.js', 'w', encoding='utf-8').write('/* formulas and normal values, from the course summaries (build/sheets/build.py, source build/sheets/sheets.txt) */\nwindow.EFM2_SHEETS = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(f'{n} lines ({nk} to remember), {sum(len(v) for v in out.values())} chapters → sheets.js')
