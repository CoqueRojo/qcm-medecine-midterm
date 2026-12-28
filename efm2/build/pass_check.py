#!/usr/bin/env python3
"""Every problem of build/ai/pass/<module>-<part>.txt at once, before ai_build.py (which stops at the first one).

    python3 build/pass_check.py anat3-neuro ...
    python3 build/pass_check.py var/anat3-neuro ...      the variants of the real questions, build/ai/var/ (a V: line each)

Form of the options (check_options.py), 4 options, 1 to 3 right, a hint that does not give an option away, no slide that does not exist.
Then the balance: questions per chapter, share of 1 / 2 / 3 right options, how often a right option is the longest."""
import re, sys, pathlib
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from check_options import problem
norm = lambda s: re.sub(r'[^a-z0-9]+', ' ', s.lower()).strip()
bad = 0
for name in sys.argv[1:]:
    fold, _, name = name.rpartition('/'); fold = fold or 'pass'
    mod, sub = name.split('-', 1); ch = ''; qs = []; cur = None
    for n, line in enumerate((HERE / 'ai' / fold / (name + '.txt')).read_text().splitlines(), 1):
        line = line.strip()
        if line.startswith('# CH '): ch = line[5:]
        elif line.startswith('Q:'): cur = {'sub': sub, 'ch': ch, 'q': line[2:].strip(), 'o': [], 'a': [], 'n': n, 'h': '', 'e': '', 'v': ''}; qs.append(cur)
        elif line[:2] in ('+ ', '- ') and cur:
            t = line[1:].partition('|')
            if line[0] == '+': cur['a'].append(len(cur['o']))
            cur['o'].append(t[0].strip()); 
            if not t[2].strip(): print(f'{name}:{n} no reason: {line}'); bad += 1
        elif line[:2] in ('H:', 'E:', 'V:') and cur: cur[line[0].lower()] = line[2:].strip()
    per, r, longest, seen = {}, [0, 0, 0], [0, 0, 0], {}
    for q in qs:
        e = []
        if len(q['o']) != 4 or not 1 <= len(q['a']) <= 3: e.append(f"{len(q['o'])} options, {len(q['a'])} right")
        else:
            p = problem(mod, q)
            if p: e.append(p + '\n      ' + ' / '.join(('+' if i in q['a'] else '-') + o for i, o in enumerate(q['o'])))
            k = len(q['a']) - 1; r[k] += 1; longest[k] += max(len(q['o'][i]) for i in q['a']) > max(len(o) for i, o in enumerate(q['o']) if i not in q['a'])
        for i in q['a']:
            o = norm(q['o'][i])
            if len(o) > 3 and f' {o} ' in f" {norm(q['h'])} " and f' {o} ' not in f" {norm(q['q'])} ": e.append('the hint gives the answer ' + o)
        if not q['h'] or not q['e']: e.append('no H: or E:')
        if fold == 'var' and not q['v']: e.append('no V:')
        if len(q['h']) > 230: e.append('hint too long')
        if '\u2014' in q['h'] + q['e'] + ''.join(q['o']): e.append('no long dash')
        s = (q['ch'], norm(q['q']), tuple(sorted(norm(q['o'][i]) for i in q['a'])))
        if s in seen: e.append(f'same question as line {seen[s]}')
        seen[s] = q['n']; per[q['ch']] = per.get(q['ch'], 0) + 1
        for x in e: print(f"{name}:{q['n']} {q['q']}\n   {x}"); bad += 1
    t = max(1, len(qs)); print(f"{name}: {len(qs)} questions, 1/2/3 right {'/'.join(str(round(100 * x / t)) for x in r)} %, a right option is the longest in {' / '.join(f'{100 * l // max(1, x)} %' for l, x in zip(longest, r))} (chance 25 / 50 / 75)")
    print('   ' + ' '.join(f'{c}:{n}' for c, n in per.items()))
sys.exit(1 if bad else 0)
