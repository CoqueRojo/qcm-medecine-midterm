import json, os
F = json.load(open('norm/vf_final.json'))
REPO = '/home/user/qcm-medecine-midterm/efm2'
CH = {'vf': [('A', 'Neural: intracranial pressure'), ('B', 'Cardiovascular: shock'), ('C', 'Respiratory'),
             ('E', 'Digestive: acute liver failure'), ('F', 'Endocrine'), ('G', 'Renal: acute kidney injury'),
             ('X', 'Old topics (Jan 2023): temperature, acid–base, coagulation')],
      'fa': [('FA1', 'Protect, alert, assess (3 Cs, ABCDE)'), ('FA2', 'Open the airway'), ('FA3', 'Choking'),
             ('FA4', 'Bleeding and tourniquet'), ('FA5', 'Cardiac arrest: compressions'), ('FA6', 'Breaths, AED, children'),
             ('FA7', 'Trauma: primary survey, spine'), ('FA8', 'Limbs, amputation, burns'),
             ('X1', 'Heart attack and stroke (2023 papers, not on the 2026 slides)')]}
mod = dict(id='vf', title='Vital Functions & First Aid', fr='Fonctions vitales & First Aid', date='2027-01-06T11:00:00+01:00',
           subs=[dict(id='vf', title='Vital Functions', prof='Pr A. Haoudar', color='#8a2f2f'),
                 dict(id='fa', title='First Aid', prof='Pr A. Haoudar', color='#2d6a3e')],
           chapters=[dict(id=c, sub=s, t=t) for s, l in CH.items() for c, t in l])
order = {c['id']: k for k, c in enumerate(mod['chapters'])}
for r in F:
    assert r['ch'] in order, r['ch']; assert len(r['o']) == 4 and r['a'], r['id']
    for k in [k for k, v in r.items() if v in (None, '', [])]: del r[k]
F.sort(key=lambda r: (order[r['ch']], r['id']))
mod['q'] = F
open(REPO + '/data/vf.js', 'w').write('EFM2.add(' + json.dumps(mod, ensure_ascii=False, separators=(',', ':')) + ');\n')
print('written', len(F), {c: sum(1 for r in F if r['ch'] == c) for c in order})
