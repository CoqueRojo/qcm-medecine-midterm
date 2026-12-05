"""Bring the questions of the old midterm pages into the EFM2 banks (SAM, 5 Dec 2026: the old home page with 3 categories goes away).
usage: python3 -I build/merge_old.py   (from efm2/; safe to run again; reads the old pages from git history)
- vital-functions/index.html: 206 practice MCQs written from Pr Haoudar's slides -> data/vf.js, category "gen"
  (shown under "Practice questions from the course", never mixed with the prof questions). Its 22 "Past exam" items are
  already in the prof bank and are left out. 5-option items lose one wrong option (written under the answer).
- neuroanat-ent.html: every 4-option question is already in data/anat3.js except one (ossicle joints, Hajjij midterm 2024).
  The Yes/No question cannot be made into 4 options without inventing some: left out.
- renal-bio/index.html: all 37 questions are already in data/phy2.js."""
import json, os, re

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
L = 'ABCD'


OLD = '20468e7'  # the old pages are redirects now: read them from this commit


def arr(path, name):
    import subprocess
    s = subprocess.run(['git', 'show', f'{OLD}:{path}'], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    j = s.index('[', s.index(name))
    return json.JSONDecoder().raw_decode(s[j:])[0]


def load(mod):
    p = os.path.join(ROOT, 'efm2', 'data', mod + '.js')
    s = open(p).read()
    return p, json.loads(s[s.index('(') + 1:s.rindex(')')])


def save(p, d):
    open(p, 'w').write('EFM2.add(' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ');\n')


# ---- Vital Functions practice bank
LEC = {'Neural Function': 'A', 'Cardio-vascular Function': 'B', 'Respiratory Function': 'C'}
p, vf = load('vf')
vf['q'] = [q for q in vf['q'] if not q['id'].startswith('vg')]
slides = set(os.listdir(os.path.join(ROOT, 'vital-functions', 'sl')))
n = 0
for k, x in enumerate(arr('vital-functions/index.html', 'const Q =')):
    if x.get('t') == 'Past exam': continue
    o, a, w = list(x['o']), list(x['a']), list(x.get('w') or [''] * len(x['o']))
    ad = ''
    if len(o) == 5:  # leave out one wrong option: the last one
        drop = max(i for i in range(5) if i not in a)
        o.pop(drop); w.pop(drop)
        a = [i - (i > drop) for i in a]
        ad = 'Written with 5 options; one wrong option is left out here.'
    if len(o) != 4 or not a: continue
    notes = ' '.join(f'{{{{{L[i]}}}}}: {t}' for i, t in enumerate(w) if t and i not in a)
    e = x.get('e', '')
    if notes: e += ' Why the others are wrong: ' + notes
    if x.get('tr'): e += ' Trap: ' + x['tr']
    if x.get('m'): e += ' Remember: ' + x['m']
    q = dict(id=f'vg{k:03d}', sub='vf', ch=LEC[x['lec']], src=[f"Practice · {x['s'].split('·')[-1].strip()} · {x.get('t', '')}".strip(' ·')],
             cat='gen', q=x['q'], o=o, a=a, e=e.strip(), ks='gen')
    if ad: q['ad'] = ad
    sl = x.get('sl')
    if sl and sl + '.jpg' in slides:
        q['img'] = {'sls': [{'p': f'vital-functions/sl/{sl}.jpg', 'cap': f"{x['lec']} · slide {re.sub(r'^[A-Z]+', '', sl)}"}]}
    vf['q'].append(q); n += 1
save(p, vf)
print('vf practice', n)

# ---- Neuroanatomy & ENT: the one question the EFM2 bank lacks
p, an = load('anat3')
an['q'] = [q for q in an['q'] if q['id'] != 'a3old1']
for x in arr('neuroanat-ent.html', 'const Q ='):
    if x['q'].startswith('Joints of the ossicles'):
        an['q'].append(dict(id='a3old1', sub='ent', ch='E3', src=['Midterm 2024'], cat='exam', q=x['q'], o=x['o'], a=x['a'],
                            e=x['e'] + ' (checked on the ENT handbook)', ks='sl'))
save(p, an)
print('anat3', len(an['q']))
