import json
F = json.load(open('norm/bioc_final.json'))
REPO = '/home/user/qcm-medecine-midterm/efm2'
CH = [('C1', 'Pre-analytical phase'), ('C2', 'Thyroid hormones'), ('C3', 'Adrenal medulla hormones'), ('C4', 'Insulin'), ('C5a', 'Steroids I: adrenal cortex'),
      ('C5b', 'Steroids II: gonads, pregnancy'), ('C6', 'Lipid anomaly'), ('C7', 'Liver'), ('C8', 'Kidney'), ('C9', 'Serum protein electrophoresis'),
      ('C10', 'Cardiac markers'), ('C11', 'Calcium–phosphate'), ('C12', 'Iron'), ('C13', 'Water and electrolytes'), ('C14', 'Acid–base balance')]
mod = dict(id='bioc', title='Clinical Biochemistry', fr='Biochimie clinique', date='2027-01-15T11:00:00+01:00',
           subs=[dict(id='bc', title='Clinical Biochemistry', prof='Pr N. Kamal', color='#7b2d8e')],
           chapters=[dict(id=c, sub='bc', t=t) for c, t in CH])
order = {c['id']: k for k, c in enumerate(mod['chapters'])}
for r in F:
    assert r['ch'] in order
    for k in [k for k, v in r.items() if v in (None, '', [])]: del r[k]
F.sort(key=lambda r: (order[r['ch']], r['id']))
mod['q'] = F
open(REPO + '/data/bioc.js', 'w').write('EFM2.add(' + json.dumps(mod, ensure_ascii=False, separators=(',', ':')) + ');\n')
print('written', len(F))
