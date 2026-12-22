#!/usr/bin/env python3
"""The virtual patients (#/patient): build/patients/bank.txt + {car,res,dig,end}.txt → patients/sem1.js (loaded on demand) + patients/index.js (how many, loaded with the site).
bank.txt = the questions, gestures and tests offered for EVERY patient, with the answer given when a case says nothing.
One case:
  # id | chapter | F 72 | First name | job
  open: the first sentence of the patient
  <bank id>: answer, finding or result  @picture @picture      (pictures of pics/pics.js)
  + id/id2 | Key clue | what it means | C2 22-24               (found with ANY of these ids; ref = chapter + slides, or "beyond" = not on the slides)
  = Right diagnosis
  - Wrong diagnosis | why not                                  (exactly 4)
  say: the case said in one or two sentences, as to the professor
  trap: the trap
The build refuses unknown ids, a missing vital sign, a slide that does not exist, a picture that does not exist, a clue that nobody can find.
python3 build/patients/build.py            from anywhere
python3 build/patients/build.py --defaults prints what each case leaves to the default answers (to read them again as a doctor)"""
import json, os, re, subprocess, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
SUBS = ('car', 'res', 'dig', 'end')
MUST = {'start', 'like', 'vital', 'bmi'}
LET = {'C': 'car', 'R': 'res', 'G': 'dig', 'E': 'end'}
LIMIT = 20  # simulated minutes, same as patient.js
WORDS = re.compile(r'UM6SS|Mohammed VI|Casablanca|—', re.I)

node = lambda js: json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)
pics = set(node("global.window={};require('./pics/pics.js');console.log(JSON.stringify(window.EFM2_PICS.map(p=>p.id)))"))
decks = node("global.window={};require('./slides/decks.js');console.log(JSON.stringify(Object.values(window.EFM2_DECKS).map(d=>[d.n,d.c])))")
slides = {c.split('-', 1)[1]: n for n, cs in decks for c in cs if c.startswith('sem1-')}
bad = []

# ---------- the bank ----------
bank, byid, grp = [], {}, None
for l in open('build/patients/bank.txt', encoding='utf-8').read().split('\n'):
    if not l.strip() or l.startswith('# '): continue
    m = re.match(r'\[(ask|exam|test)\] (.+)', l)
    if m: grp = {'k': m[1], 'g': m[2], 'q': []}; bank.append(grp); continue
    i, t, d = [x.strip() for x in l.split(' | ')]
    if i in byid: bad.append(f'bank: {i} twice')
    byid[i] = d; grp['q'].append([i, t])

def default(i, who):
    d = byid[i]
    if 'M: ' not in d: return d
    p = dict(re.findall(r'(F50|F|M): (.*?)(?= F50: | M: |$)', d))
    return p['M'] if who[0] == 'M' else p.get('F50', p['F']) if int(who[1:]) >= 50 else p['F']

# ---------- the cases ----------
cases, ids = [], set()
def ref(s, own, err):
    if s == 'beyond': return ''
    m = re.fullmatch(r'([CRGE]\d+[a-c]?)(?: (\d+)(?:-(\d+))?)?', s)
    if not m: err(f'reference "{s}"'); return ''
    key = f'{LET[m[1][0]]}-{m[1]}'
    if key not in slides: err(f'no slides for {key}'); return ''
    a, b = int(m[2] or 0), int(m[3] or m[2] or 0)
    if not (0 <= a <= b <= slides[key]): err(f'slides {s}: the course has {slides[key]}')
    return s
for sub in SUBS:
    for part in re.split(r'^# ', open(f'build/patients/{sub}.txt', encoding='utf-8').read(), flags=re.M)[1:]:
        ls = [l.rstrip() for l in part.split('\n') if l.strip()]
        i, ch, who, name, job = [x.strip() for x in ls[0].split(' | ')]
        err = lambda m, i=i: bad.append(f'{sub}/{i}: {m}')
        if i in ids: err('id twice')
        ids.add(i)
        if f'{sub}-{ch}' not in slides: err(f'chapter {ch}')
        c = {'id': i, 's': sub, 'c': ch, 'x': who[0], 'a': int(who[2:]), 'n': name, 'j': job, 'f': {}, 'p': {}, 'k': [], 'w': []}
        for l in ls[1:]:
            if WORDS.search(l): err(f'forbidden word: {l[:60]}')
            if l.startswith('+ '):
                r = [x.strip() for x in l[2:].split(' | ')]
                if len(r) != 4: err(f'clue with {len(r)} cells: {l[:50]}'); continue
                keys = [k for k in r[0].split('/') if k != 'open']  # the first sentence is free: it earns nothing
                for k in keys:
                    if k not in byid: err(f'clue on unknown id {k}')
                if not keys: err(f'clue nobody can look for: {l[:50]}')
                c['k'].append([keys, r[1], r[2], ref(r[3], ch, err)])
            elif l.startswith('= '):
                if 'd' in c: err('two diagnoses')
                c['d'] = l[2:].strip()
            elif l.startswith('- '):
                w = [x.strip() for x in l[2:].split(' | ')]
                if len(w) != 2: err(f'wrong diagnosis without a reason: {l[:50]}'); continue
                c['w'].append(w)
            else:
                m = re.match(r'(\w+): (.+)', l)
                if not m: err(f'line not understood: {l[:60]}'); continue
                k, v = m[1], m[2]
                if k in ('open', 'say', 'trap'):
                    if k in c: err(f'{k} twice')
                    c[k] = v; continue
                if k not in byid: err(f'unknown id {k}'); continue
                if k in c['f']: err(f'{k} twice')
                pi = re.findall(r'@([\w-]+)', v)
                for x in pi:
                    if x not in pics: err(f'unknown picture {x}')
                c['f'][k] = re.sub(r'\s*@[\w-]+', '', v).strip()
                if pi: c['p'][k] = pi
        for k in MUST - set(c['f']): err(f'{k} is missing')
        for k in ('open', 'say', 'trap', 'd'):
            if k not in c: err(f'{k} is missing')
        if len(c['w']) != 4: err(f'{len(c["w"])} wrong diagnoses')
        if not 5 <= len(c['k']) <= 9: err(f'{len(c["k"])} clues')
        # the defaults that change with age and sex are written in the case
        for k, d in byid.items():
            if 'M: ' in d and k not in c['f']: c['f'][k] = default(k, who.replace(' ', ''))
        # every clue can be found in the time given (cheapest way: a question or a gesture = 1 min, a test = 2)
        cost = {q: 2 if g['k'] == 'test' else 1 for g in bank for q, _ in g['q']}
        need = set()
        for ks, *_ in c['k']:
            if not need & set(ks): need.add(min(ks, key=lambda q: cost.get(q, 9)))
        t = sum(cost.get(q, 9) for q in need)
        if t > LIMIT - 4: err(f'the clues need {t} minutes')
        # a clue on a default finding is allowed ("no goitre"), but it must be written on purpose
        c['min'] = t
        cases.append(c)

if bad: sys.exit('\n'.join(bad))
if '--defaults' in sys.argv:
    for c in cases:
        print(f"\n{c['id']} {c['x']}{c['a']} = {c['d']}  ({c['min']} min)\n   " + ' '.join(k for g in bank for k, _ in g['q'] if k not in c['f']))
    sys.exit()
dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
for c in cases: del c['min']
os.makedirs('patients', exist_ok=True)
B = [[g['k'], g['g'], [[i, t, '' if 'M: ' in byid[i] else byid[i]] for i, t in g['q']]] for g in bank]
open('patients/sem1.js', 'w', encoding='utf-8').write(f'/* made by build/patients/build.py */\nEFM2VP.data({dump({"bank": B, "cases": cases})});\n')
open('patients/index.js', 'w', encoding='utf-8').write('/* made by build/patients/build.py: how many patients in each part */\nwindow.EFM2_VP = ' + dump({s: sum(c['s'] == s for c in cases) for s in SUBS}) + ';\n')
print(len(cases), 'patients;', ', '.join(f"{s} {sum(c['s'] == s for c in cases)}" for s in SUBS), ';', os.path.getsize('patients/sem1.js') // 1024, 'kB')
