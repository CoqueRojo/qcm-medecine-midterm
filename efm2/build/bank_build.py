#!/usr/bin/env python3
"""The prof's question bank of Clinical Biochemistry (French PDF given by SAM on 1 Jan 2027: 13 papers, 2016-2023) -> data/bioc.js
   python3 -I build/bank_build.py          (run from efm2/) check everything, write data/bioc.js, build/why/bank-bioc-bc.txt, build/repeats/bioc.txt, build/signs/asked.txt
   Sources: build/bank/key.json = number of each question in the PDF -> [paper, right letters, OFF or COPIE]; build/bank/*.txt = the English questions.
   Format: "#chapter:number ..." (all the times it was asked), Q, options "+B text" / "-C text" with the letter of the PDF ("x" = a wrong option taken
   from another paper), E, H (hint), N (note), C (case), K (key status, if not deduced), T (group of repeated questions: an id of the group, or a title | ids).
   "@merge id refs" = the question is already on the site: only its sources are added. "CH:" = chapter, for the files with more than one."""
import json, re, glob, sys, os
B = 'build/bank/'; KEY = json.load(open(B + 'key.json')); err = []
CH = {1: 'C1', 2: 'C2', 4: 'C3', 5: 'C4'}
def src(r): return KEY[r][0]
OUTRE = re.compile(r"\b(not|only \w+ \w+ are) (detailed |written )?(on the slides)", re.I)
new, merges, groups = [], [], []
for f in sorted(glob.glob(B + '*.txt')):
    ch = None; q = None
    for i, l in enumerate(open(f).read().split('\n'), 1):
        l = l.strip(); at = f'{f}:{i}'
        if not l: continue
        if l.startswith('CH: '): ch = l[4:]; continue
        if l.startswith('@merge '): _, t, *r = l.split(); merges.append((t, r)); continue
        if l[0] == '#':
            r = [x for x in l.replace('#', '').split()]
            for x in r:
                if x not in KEY: err.append(f'{at} {x} is not in key.json')
            c, n = map(int, r[0].split(':'))
            q = dict(refs=r, ch=ch or CH[c], o=[], id='bo%02d%02d' % (c, n), at=at); new.append(q); continue
        if l[0] in '+-' and re.match(r'[+-][A-Ex] ', l): q['o'].append((l[0], l[1], l[3:])); continue
        k, v = l.split(': ', 1)
        if k not in 'QEHNCKT': err.append(at + ' ?'); continue
        q[k] = v
used = {}
for q in new:
    for r in q['refs']:
        if r in used: err.append(f"{q['at']} {r} already used by {used[r]}")
        used[r] = q['id']
for t, rs in merges:
    for r in rs:
        if r in used: err.append(f'{r} already used by {used[r]}')
        used[r] = t
out = []
for q in new:
    _, key, st = KEY[q['refs'][0]]; a = [i for i, o in enumerate(q['o']) if o[0] == '+']
    if len(q['o']) != 4: err.append(q['at'] + ' needs 4 options')
    if not 1 <= len(a) <= 3: err.append(q['at'] + ' 1 to 3 right options')
    for s, L, t in q['o']:
        if L == 'x':
            if s == '+': err.append(q['at'] + ' x must be wrong')
        elif (L in key) != (s == '+') and not q.get('K'): err.append(f"{q['at']} option {L} does not follow the key {key}: say K")
    for k in 'QEH':
        if k not in q: err.append(f"{q['at']} no {k}")
    n = q.get('N', ''); off = any(KEY[r][2] == 'OFF' for r in q['refs']); outp = bool(OUTRE.search(n))
    ks = q.get('K') or ('off' if off else 'sl')
    if off and q.get('K') == 'sl': ks = 'sl'
    ad = 'The paper had 5 options; one is left out here.' + (' ' + n if n else '')
    if any(o[1] == 'x' for o in q['o']): ad = n
    d = dict(id=q['id'], sub='bc', ch=q['ch'], src=list(dict.fromkeys(src(r) for r in q['refs'])), cat='exam')
    if 'C' in q: d['case'] = q['C']
    d.update(q=q['Q'], o=[o[2] for o in q['o']], a=a, e=q['E'], ks=ks, ad=ad)
    if len(d['src']) > 1: d['n'] = len(d['src'])
    if outp: d['ns'] = 1   # not on the slides of this year: stays in its chapter, out of the final papers
    out.append(d); q['d'] = d
J = 'data/bioc.js'; t = open(J).read(); m = re.match(r'(?s)(.*?EFM2\.add\()(.*)(\);?\s*)$', t); D = json.loads(m.group(2))
D['q'] = [x for x in D['q'] if not x['id'].startswith('bo')]; ids = {x['id']: x for x in D['q']}
PAPERS = {v[0] for v in KEY.values()} - {'Exam Jun 2023'}
mid = open('data/mid25.js').read(); midm = {}
for t_, rs in merges:
    x = ids.get(t_)
    if x is None:
        midm[t_] = [src(r) for r in rs]; continue
    x['src'] = [s for s in x['src'] if s not in PAPERS] + list(dict.fromkeys(src(r) for r in rs)); x['n'] = len(x['src'])
    if any(KEY[r][2] == 'OFF' for r in rs): x['ks'] = 'off'
for x in D['q']:   # the bank gives the official key of June 2023: same answers as the site, question by question
    if any(s.startswith('Exam Jun 2023') for s in x['src']): x['ks'] = 'off'
# warnings of old questions that the official keys of the bank now settle
ids['bp11'].update(ks='sl', e="Cortisol and testosterone are steroid hormones; adrenaline is a catecholamine. Pregnenolone is only the first step made from cholesterol: a precursor, not a hormone. The official keys of June 2019 and June 2023 also leave it out.")
ids['bc27'].update(ks='sl', e="The slides list 3 catecholamines: dopamine, noradrenaline and adrenaline. The official key of June 2023 also counts dopamine. Renin is an enzyme made by the kidney.")
order = [c['id'] for c in D['chapters']]
if err: print('\n'.join(err)); print(len(err), 'problems, nothing written'); sys.exit(1)
res = []
for c in order: res += [x for x in D['q'] if x['ch'] == c] + [x for x in out if x['ch'] == c]
assert len(res) == len(D['q']) + len(out); D['q'] = res
# repeated questions
R = 'build/repeats/bioc.txt'; RL = open(R).read().split('\n')
for i, l in enumerate(RL):
    if ' | ' in l and l[0] != '#': a_, b_ = l.split(' | '); RL[i] = a_ + ' | ' + ' '.join(x for x in b_.split() if not x.startswith('bo'))
RL = [l for l in RL if not re.search(r' \| ?\S*$', l) or l[:1] == '#']
def find(i): return next((k for k, l in enumerate(RL) if l[:1] != '#' and ' | ' in l and i in l.split(' | ')[1].split()), None)
NG = {}; miss = []
TT = json.load(open(B + 'titles.json')) if os.path.exists(B + 'titles.json') else {}
for q in new:
    if 'T' not in q: continue
    T = q['T']; hd, _, more = T.partition(' | ')
    if re.match(r'^(b[a-z]|mb|td\d)[\w-]*\d\w?( |$)', hd): hd, more = None, T
    k = None
    for i in more.split():
        k = find(i)
        if k is not None: break
    if k is not None: RL[k] += ' ' + q['id']; NG[hd or more] = k; continue
    name = hd or TT.get(more.split()[0])
    if not name: miss.append((q['id'], more, ids[more.split()[0]]['q'] if more.split()[0] in ids else '?')); continue
    k = next((k for k, l in enumerate(RL) if l.startswith(name + ' | ')), None)
    if k is None and name in NG: k = NG[name]
    if k is None: RL.append(name + ' | ' + more); k = len(RL) - 1
    have = RL[k].split(' | ')[1].split()
    RL[k] = RL[k].rstrip() + ''.join(' ' + i for i in more.split() if i not in have) + ' ' + q['id']
if miss: print('titles wanted in titles.json:'); [print(x) for x in miss]; sys.exit(1)
RL = [re.sub(r' +', ' ', l) for l in RL if l[:1] == '#' or not l or len(l.split(' | ')[1].split()) > 1]
open(R, 'w').write('\n'.join(l for l in RL if l) + '\n')
open(J, 'w').write(m.group(1) + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + m.group(3))
open('build/why/bank-bioc-bc.txt', 'w').write('# Written by build/bank_build.py from build/bank/*.txt (H lines)\n' + '\n'.join(f"{q['id']} | {q['H']}" for q in new) + '\n')
A = 'build/signs/asked.txt'; at = re.sub(r'\nbioc sure: bo[^\n]*', '', open(A).read().rstrip('\n'))
open(A, 'w').write(at + '\nbioc sure: ' + ' '.join(sorted(q['id'] for q in new)) + '\n')
for t_, ss in midm.items():
    i = mid.index(f'"id":"{t_}"') if f'"id":"{t_}"' in mid else None
    if i is None: print('not found', t_); continue
    s = re.compile(r'"src":(\[[^\]]*\])').search(mid, i); l = json.loads(s.group(1)); l = [x for x in l if x not in PAPERS] + ss
    mid = mid[:s.start(1)] + json.dumps(l, ensure_ascii=False, separators=(',', ':')) + mid[s.end(1):]
open('data/mid25.js', 'w').write(mid)
from collections import Counter
print(len(out), 'questions;', len(merges), 'already on the site;', sum(len(q['refs']) for q in new) + sum(len(r) for _, r in merges), 'of the PDF')
print('by chapter', dict(Counter(x['ch'] for x in out))); print('right options', dict(Counter(len(x['a']) for x in out))); print('keys', dict(Counter(x['ks'] for x in out)), 'not on the slides', sum('ns' in x for x in out))
print('warn', ' '.join(x['id'] for x in out if x['ks'] == 'warn'))
print('not used', [k for k, v in KEY.items() if k not in used and not v[0].startswith('Exam Jun 2023') and int(k.split(':')[0]) not in (9, 10, 13, 14, 15, 16)])
