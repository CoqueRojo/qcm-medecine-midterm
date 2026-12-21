#!/usr/bin/env python3
"""The morning sheet (#/eve/<module>): build/eve/eve.txt → efm2/eve.js.
One block per chapter: "+ text" = what to know, "! text" = a trap, "*word*" = bold; "@ <module>-<sub> | text" = a note on a part.
Every number written in a chapter block must be in the summary of that chapter (sum/<module>-<sub>-<chapter>.js),
so the sheet never says anything the checked summaries do not say. Run from efm2/: python3 build/eve/build.py"""
import json, re, sys, html, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
src = open('build/eve/eve.txt', encoding='utf-8').read().split('\n')
ready = json.loads(re.search(r'EFM2_SUMS\s*=\s*(\{.*?\});', open('sum/ready.js', encoding='utf-8').read(), re.S).group(1))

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
    # escape, then *word* → bold
    s = html.escape(s, quote=False)
    if s.count('*') % 2: raise ValueError('odd number of *')
    return re.sub(r'\*([^*]+)\*', r'<b>\1</b>', s)

out, notes, cur, bad, n, seen = {}, {}, None, [], 0, set()
for ln, l in enumerate(src, 1):
    l = l.rstrip()
    if not l or (l.startswith('#') and not l.startswith('## ')): continue
    if l.startswith('@ '):
        key, t = [x.strip() for x in l[2:].split('|', 1)]; mod, sub = key.split('-')
        if mod + '-' + sub not in ready: bad.append(f'line {ln}: no part {key}'); continue
        notes.setdefault(mod, {})[sub] = fmt(t); continue
    if l.startswith('## '):
        key = l[3:].strip(); mod, sub, ch = key.split('-')
        if ch not in ready.get(mod + '-' + sub, []): bad.append(f'line {ln}: no summary {key}'); cur = None; continue
        if key in seen: bad.append(f'line {ln}: {key} twice')
        seen.add(key)
        cur = {'sub': sub, 'ch': ch, 'k': [], 't': []}; out.setdefault(mod, []).append(cur); body = text_of(key); continue
    if cur is None: bad.append(f'line {ln}: text outside a chapter'); continue
    if l[:2] not in ('+ ', '! '): bad.append(f'line {ln}: starts with neither "+ " nor "! "'); continue
    t = l[2:].strip()
    for num in re.findall(r'\d+(?:[.,]\d+)?', t):
        if not re.search(r'(?<![\d.,])' + re.escape(num) + r'(?![\d])', body): bad.append(f'line {ln}: {num} not in {key} ({t[:60]})')
    try: cur['k' if l[0] == '+' else 't'].append(fmt(t))
    except ValueError as e: bad.append(f'line {ln}: {e}')
    n += 1
for mod, l in out.items():
    for c in l:
        if not c['k']: bad.append(f'{mod}-{c["sub"]}-{c["ch"]}: nothing to know')
if bad: print('\n'.join(bad)); sys.exit(1)
open('eve.js', 'w', encoding='utf-8').write('/* the morning sheet: what to know and the traps, chapter by chapter, from the course summaries (build/eve/build.py, source build/eve/eve.txt) */\nwindow.EFM2_EVE = '
    + json.dumps({'ch': out, 'note': notes}, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(f'{n} lines, {sum(len(v) for v in out.values())} chapters ({", ".join(f"{k} {len(v)}" for k, v in out.items())}) → eve.js')
