import json, difflib
site = json.load(open('src/site_ent.json'))
def sim(a, b): return difflib.SequenceMatcher(None, a.lower(), b.lower()).ratio()
def score(q, s):
    o = sum(max(sim(bo, so) for so in s['o']) for bo in q['opts']) / len(q['opts'])
    return 0.35 * sim(q['stem'], s['q']) + 0.65 * o
A = []
for b in ['neuro', 'ent']:
    for q in json.load(open(f'norm/{b}.json')): q['sub'] = b; A.append(q)
for q in json.load(open('norm/mx.json')): q['sub'] = 'mx'; A.append(q)
pairs = []
for i, q in enumerate(A):
    if q['sub'] == 'mx': continue
    pref = 'n' if q['sub'] == 'neuro' else 'e'
    for s in site:
        if s['c'].startswith(pref): pairs.append((score(q, s), i, s['id']))
pairs.sort(reverse=True)
FORBID = {(131, 6), (8, 6), (7, 6), (9, 7), (82, 45), (251, 126)}
qi, si = {87: (46, 0.5), 91: (50, 0.5)}, {46, 50}
for sc, i, sid in pairs:
    if sc < 0.5: break
    if i in qi or sid in si or (i, sid) in FORBID: continue
    qi[i] = (sid, round(sc, 2)); si.add(sid)
for i, q in enumerate(A):
    q['m2'] = qi.get(i)
json.dump(A, open('norm/anat3.json', 'w'), indent=1, ensure_ascii=False)
print('matched', len(qi), 'site unmatched', [s['id'] for s in site if s['id'] not in si])
for i, q in enumerate(A):
    if q.get('m2'):
        sid, sc = q['m2']; s = site[sid]
        sk = [chr(65 + a) for a in s['a']]
        flag = '' if (sk == q['key'] and len(s['o']) == len(q['opts'])) else ' <<< DIFF'
        if sc < 0.75 or flag:
            print(i, sc, q['srcs'], q['key'], len(q['opts']), '|', q['stem'][:45], '||', sid, s['s'], sk, len(s['o']), s['q'][:45], flag)
