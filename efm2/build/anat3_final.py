import json, re, sys
sys.path.insert(0, 'tools')
from common import *
site = json.load(open('src/site_ent.json'))
A = json.load(open('norm/anat3.json'))

# 5+ options -> 4: indexes (0-based) of options to remove
DROP = {0: [4], 1: [4], 2: [3], 3: [2], 4: [3], 7: [4], 8: [4], 27: [2], 40: [4], 41: [4], 42: [1], 43: [4], 44: [3], 45: [4], 46: [4],
        47: [4], 70: [4], 71: [4], 72: [3], 73: [1], 74: [1], 75: [1], 76: [1], 77: [0], 78: [1], 79: [3], 113: [4], 114: [2], 115: [0],
        116: [3], 117: [4], 156: [4], 161: [1], 162: [2], 163: [2], 164: [3], 165: [4], 166: [2], 167: [4], 168: [4], 174: [3],
        193: [3], 218: [4], 198: [3], 225: [2], 230: [0], 231: [1], 232: [0], 253: [4], 254: [4], 256: [4], 257: [4], 266: [3], 273: [4],
        283: [0], 286: [1], 287: [1], 288: [4], 300: [4, 5], 301: [2], 329: [4, 5, 6]}
KEYFIX = {225: ['B', 'E']}   # in ORIGINAL letters
EOVR = {193: 'Red key: {{A}} and {{C}}. The wax glands and the cartilage are in the OUTER 1/3 (not 2/3). The red key did not tick "from the depth of the tragus to the eardrum": check with the prof (slide 17).',
        225: 'Printed key: inter-arytenoid and inferior thyro-arytenoid (it also ticked "superior thyro-hyoid", an extrinsic muscle, probably a typo for thyro-arytenoid: that option is not kept here). The posterior crico-arytenoid is the only DILATOR (slide 31).',
        286: '⚠ No key. Layer B is the middle, watery (aqueous) layer, made by the lacrimal gland (slide 23).',
        287: 'Layer A is the deepest, mucin layer, made by the goblet cells of the conjunctiva (slide 23). Answer recalled by students (MT25).'}
NOTE = {225: 'The printed key also ticked "superior thyro-hyoid", an extrinsic muscle (probably a typo for thyro-arytenoid); that option is not kept here.'}
BOOK_ONLY = {193, 198, 218, 225}           # use book version even though the site has a 4-option version
REWRITE = {25: dict(q='Most fibres of the corticospinal tract:', o=['Cross the midline in the medulla (pyramidal decussation)', 'Stay on the same side all the way down',
                                                                       'Cross the midline in the midbrain', 'Cross the midline in the internal capsule'], a=[0],
                    ad='Pr Fliyou asked this as a yes / no question ("Do most fibres of the corticospinal tract decussate?"); rewritten with 4 options.')}
EXCLUDE_CH = {'OLD'}
EXCLUDE = {278}
EXTRA_SITE = {6: 'N2a', 7: 'N2a'}

def src_info(s):
    s = s.strip()
    m = re.match(r'(JAN23|MT25|CC|Test|CLASS|MOCK|EX23|EX22|EX21|EX19|RT21|MT24|BANK23|FMA|QUIZ|BANK|ANAT3)\b\s*(.*)', s)
    t, rest = (m.group(1), m.group(2)) if m else (s, '')
    L = {'JAN23': ('Exam Jan 2023', 'exam'), 'MT25': ('Midterm 2025-26', 'exam'), 'CC': ('CC 2025-26', 'exam'),
         'Test': ('Neuro test, author not confirmed', 'class'), 'CLASS': ('Class quiz', 'class'), 'QUIZ': ('Class quiz', 'class'),
         'MOCK': ('Mock exam', 'other'), 'EX23': ('Exam 2023', 'exam'), 'EX22': ('Exam 2022', 'exam'), 'EX21': ('Exam 2021', 'exam'),
         'EX19': ('Exam 2019', 'exam'), 'RT21': ('Resit 2021', 'exam'), 'MT24': ('Midterm 2024', 'exam'), 'BANK23': ('Students\' bank S4 2023', 'other'),
         'FMA': ('FMA Anatomie IV', 'other'), 'BANK': ('Prof\'s training bank', 'bank'), 'ANAT3': ('Exam 2022-23', 'exam')}
    lab, cat = L.get(t, (s, 'other'))
    if t == 'CC': rest = re.sub(r'^2025-26\s*', '', rest)
    if t == 'ANAT3': rest = re.sub(r'^22-23\s*', '', rest)
    if t == 'BANK' and rest: rest = re.sub(r'^(ORB|EYE|EOM)\s*', lambda m: {'ORB': 'orbit ', 'EYE': 'eyeball ', 'EOM': 'eye muscles '}[m.group(1)], rest)
    if t in ('CLASS', 'QUIZ'): rest = re.sub(r'^s(\d+)', r'slide \1', rest)
    return (lab + (' · ' + rest if rest else '')).strip(), cat

CATRANK = {'exam': 0, 'class': 1, 'bank': 2, 'other': 3}
SUB = {'neuro': 'neuro', 'ent': 'ent', 'mx': 'mx'}
out, warns = [], []
def chap(q):
    ch = q['ch']
    if ch == 'MORE':
        m = re.search(r'\[(E\d)\]', q['keytxt']); ch = m.group(1)
    return ch
for i, q in enumerate(A):
    if i in EXCLUDE or q['ch'] in EXCLUDE_CH: continue
    ch = chap(q)
    srcs = [src_info(s) for s in q['srcs']]
    cat = min((c for _, c in srcs), key=lambda c: CATRANK[c])
    rec = dict(id=f"a3{i:03d}", sub=q['sub'], ch=ch, src=[l for l, _ in srcs], cat=cat)
    m2 = q.get('m2'); s = site[m2[0]] if m2 else None
    sk = [LET[a] for a in s['a']] if s else None
    mode = None
    if s and i not in BOOK_ONLY:
        if len(s['o']) == len(q['opts']) and sk == q['key']: mode = 'same'
        elif len(q['opts']) == 5 and len(s['o']) == 4 and m2[1] >= 0.75: mode = 'site4'
    ks = key_status(q['keytxt'], s['e'] if s and 'Official key' in s['e'] else '')
    if i in REWRITE:
        r = REWRITE[i]; rec.update(q=r['q'], o=r['o'], a=r['a'], e=tokenize(q['reason'], {}), ad=r['ad'])
    elif mode in ('same', 'site4'):
        if mode == 'site4':
            import difflib
            mp = {}
            for j, bo in enumerate(q['opts']):
                best = max(range(4), key=lambda k: difflib.SequenceMatcher(None, bo.lower(), s['o'][k].lower()).ratio())
                mp[LET[j]] = LET[best]
            if len(set(mp.values())) != 4: print('MAP FAIL', i)
            # the dropped one: book option whose best match is shared -> mark None for the lower score
            seen = {}
            for j, bo in enumerate(q['opts']):
                L = mp[LET[j]]; sc = difflib.SequenceMatcher(None, bo.lower(), s['o'][LET.index(L)].lower()).ratio()
                if L in seen:
                    pj, psc = seen[L]
                    if sc > psc: mp[LET[pj]] = None; seen[L] = (j, sc)
                    else: mp[LET[j]] = None
                else: seen[L] = (j, sc)
            # sanity: book key mapped == site key
            exp = sorted(x for x in (mp[k] for k in q['key']) if x)
            if exp != sk: print('KEY CHECK', i, q['srcs'], exp, sk)
            bookreason = tokenize(q['reason'], mp, warns)
            rec['ad'] = 'The paper had 5 options; one wrong option is left out here.'
        else:
            bookreason = tokenize(q['reason'], {})
        e1 = tokenize(s['e'], {})
        rec.update(q=s['q'], o=list(s['o']), a=list(s['a']), e=e1, ref=bookreason if bookreason and bookreason.lower() not in e1.lower() else None, img=dict(og=f"og/q{s['id']}.jpg", sl=f"sl/q{s['id']}.jpg"))
    else:
        opts = q['opts']; key = KEYFIX.get(i, q['key'])
        drops = DROP.get(i, [])
        if len(opts) - len(drops) != 4: print('NOT 4', i, len(opts), drops, q['stem'][:60]); continue
        mp = drop_map(len(opts), drops)
        newkey = [LET.index(mp[k]) for k in key if mp[k]]
        if not newkey: print('NO KEY LEFT', i)
        if any(mp[k] is None for k in key): print('dropped a correct option', i, q['srcs'])
        rec.update(q=q['stem'], o=[o for j, o in enumerate(opts) if j not in drops], a=newkey, e=tokenize(q['reason'], mp, warns))
        if drops: rec['ad'] = f"The paper had {len(opts)} options; {len(drops)} {'is' if len(drops)==1 else 'are'} left out here." 
    if i in EOVR: rec['e'] = EOVR[i]; rec.pop('ref', None)
    if rec.get('e'):
        rec['e'] = re.sub(r'\s*Official key: [^.]*\.\s*', ' ', rec['e']).strip()
        rec['e'] = re.sub(r'\{\{E\}\} is incomplete: the SACCULE is missing\.', 'The saccule is missing from the list of membranous parts.', rec['e'])
    if rec.get('ref'): rec['ref'] = re.sub(r'EX21 paper had 5 options, printed key \{\{B\}\} \{\{D\}\} \{\{E\}\}: one option is missing here, so the letters are remapped\.\s*', '', rec['ref'])
    if q.get('img'): rec['fig'] = 'img/' + q['img'].split('/')[-1]
    for f in ('e', 'ref'):
        if rec.get(f) and '(an option not kept here)' in rec[f]: print('NOTKEPT', i, f, rec[f]); rec[f] = re.sub(r'[^;.]*\(an option not kept here\)[^;.]*[;.]?', '', rec[f]).strip(' ;')
    if i == 287: rec['fig'] = 'img/o6_tearfilm.jpg'
    if i in NOTE: rec['e'] = (rec.get('e') or '') + ' ' + NOTE[i]
    rec['ks'] = ks
    if q.get('asked') and q['asked'] > 1: rec['n'] = q['asked']
    if 'options rebuilt' in q['stem'] or 'options rebuilt' in q['keytxt']:
        rec['q'] = re.sub(r'\s*\(options rebuilt[^)]*\)', '', rec['q']); rec['ad'] = 'Students recalled only the question and the answer; the other options were written from the slides.'
    out.append(rec)
for sid, ch in EXTRA_SITE.items():
    s = site[sid]
    out.append(dict(id=f"a3s{sid}", sub='neuro', ch=ch, src=[src_info(s['s'].replace('Fliyou ', ''))[0]], cat='class', q=s['q'], o=s['o'], a=s['a'],
                    e=tokenize(s['e'], {}), ks='sl', img=dict(og=f"og/q{sid}.jpg", sl=f"sl/q{sid}.jpg")))
for w in warns: print('DROPPED-LETTER REF:', w)
from collections import Counter
print(len(out), Counter(r['sub'] for r in out), Counter(r['ks'] for r in out), Counter(r['cat'] for r in out))
assert all(len(r['o']) == 4 and r['a'] for r in out)
json.dump(out, open('norm/anat3_final.json', 'w'), indent=1, ensure_ascii=False)
