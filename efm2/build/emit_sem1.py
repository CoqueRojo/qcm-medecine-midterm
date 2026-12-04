import json
F = json.load(open('norm/sem1_final.json'))
REPO = '/home/user/qcm-medecine-midterm/efm2'
CH = {'res': [('R1a', 'Cough, sputum and vomica'), ('R1b', 'Haemoptysis, chest pain and dyspnoea'), ('R2a', 'Chest examination I: inspection'),
              ('R2b', 'Chest examination II: palpate, percuss, listen'), ('R3a', 'Pleural syndromes: fluid, air'), ('R3b', 'Lung and bronchial syndromes'), ('R3c', 'Mediastinal syndromes')],
      'car': [('C1', 'Introduction: vital signs and observation'), ('C2', 'Left heart failure'), ('C3', 'Right heart failure'), ('C4', 'Angina pectoris'),
              ('C5', 'Arrhythmia: atrial fibrillation'), ('C6', 'Flow, valves, murmurs'), ('CX', "Same prof's physiology exam (Jan 2023)")],
      'end': [('E1a', 'Pituitary I: too much hormone'), ('E1b', 'Pituitary II: mass effect, hypopituitarism'), ('E2', 'Thyroid'), ('E3', 'Parathyroid'),
              ('E4a', 'Adrenal I: tests, Cushing'), ('E4b', 'Adrenal II: insufficiency, Conn, pheo'), ('E5', 'Gonads'), ('E6a', 'Diabetes I: diagnosis, type 1 vs 2'),
              ('E6b', 'Diabetes II: chronic complications'), ('E7', 'Dyslipidaemia, hyperuricaemia')],
      'dig': [('G1', 'Abdominal examination'), ('G2', 'GERD'), ('G3', 'Dysphagia'), ('G4', 'Nausea and vomiting'), ('G5', 'GI bleeding'), ('G6a', 'Acute diarrhoea'),
              ('G6b', 'Chronic diarrhoea'), ('G7', 'Dysentery'), ('G8', 'Constipation'), ('G9', 'Jaundice'), ('G10', 'Hepatomegaly'), ('G11', 'Ascites'),
              ('OLD', 'Old prof (2022–23): abdominal pain, acute abdomen')]}
mod = dict(id='sem1', title='Semiology 1', fr='Sémiologie 1', date='2027-01-12T11:00:00+01:00',
           subs=[dict(id='res', title='Respiratory', prof='Pr N. Zaghba', color='#9a6208'),
                 dict(id='car', title='Cardiovascular', prof='Pr A.T. Dinh-Xuan', color='#a3245c'),
                 dict(id='end', title='Endocrine', prof='Pr I. Hristov', color='#7b2d8e'),
                 dict(id='dig', title='Digestive', prof='Pr Bahlaoui · Pr Khannoussi · Pr Taymi', color='#a3442a')],
           chapters=[dict(id=c, sub=s, t=t) for s in ('res', 'car', 'end', 'dig') for c, t in CH[s]])
order = {c['id']: k for k, c in enumerate(mod['chapters'])}
for r in F:
    assert r['ch'] in order, r['ch']
    for k in [k for k, v in r.items() if v in (None, '', [])]: del r[k]
F.sort(key=lambda r: (order[r['ch']], r['id']))
mod['q'] = F
open(REPO + '/data/sem1.js', 'w').write('EFM2.add(' + json.dumps(mod, ensure_ascii=False, separators=(',', ':')) + ');\n')
print('written', len(F))
