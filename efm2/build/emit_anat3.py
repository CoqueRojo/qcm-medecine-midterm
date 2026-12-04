import json, shutil, os
F = json.load(open('norm/anat3_final.json'))
REPO = '/home/user/qcm-medecine-midterm/efm2'
os.makedirs(REPO + '/data', exist_ok=True); os.makedirs(REPO + '/img', exist_ok=True)
CH = {'neuro': [('N1', 'Introduction and embryology'), ('N2a', 'Cerebrum: surface and lobes'), ('N2b', 'Cerebrum: white matter'), ('N2c', 'Cerebrum: basal ganglia'),
                ('N3', 'Diencephalon'), ('N4', 'Brainstem'), ('N5', 'Cerebellum'), ('N6', 'Spinal cord'), ('N7', 'Ventricles, meninges, CSF'), ('N9', 'Blood supply of the CNS'),
                ('N10a', 'Descending tracts: pyramidal'), ('N10b', 'Descending tracts: extrapyramidal'), ('N11', 'Ascending tracts'), ('N12', 'Peripheral nervous system')],
      'ent': [('E1', 'Thyroid gland'), ('E2', 'Ear 1: external ear'), ('E3', 'Ear 2: middle ear'), ('E4', 'Ear 3: inner ear'), ('E5', 'Larynx 1: framework'),
              ('E6', 'Larynx 2: muscles, nerves, voice'), ('E7', 'Pharynx'), ('E8', 'Nasal cavity')],
      'mx': [('F1', 'Osteology of the face'), ('F2a', 'Muscles of facial expression'), ('F2b', 'Mastication and the TMJ'), ('F3a', 'External carotid artery'),
             ('F3b', 'Veins and lymphatics of the face'), ('F4', 'Nose and paranasal sinuses'), ('F5a', 'Oral cavity and tongue'), ('F5b', 'Palate and salivary glands'),
             ('O1', 'Bony orbit'), ('O2', 'Eyelids and tear apparatus'), ('O3', 'Eyeball'), ('O4', 'Eye muscles and visual path'), ('O5', 'Eye nerves and reflexes'), ('O6', 'Eye vessels and diseases')]}
mod = dict(id='anat3', title='Anatomy 3', fr='Anatomie 3', date='2027-01-04T11:00:00+01:00',
           subs=[dict(id='neuro', title='Neuroanatomy', prof='Pr F. Fliyou', color='#5b6a14'),
                 dict(id='ent', title='ENT', prof='Pr A. Hajjij', color='#2c55a0'),
                 dict(id='mx', title='Maxillofacial', prof='Pr Z. Jamil Sohail', color='#455a64')],
           chapters=[dict(id=c, sub=s, t=t) for s, l in CH.items() for c, t in l])
order = {c['id']: k for k, c in enumerate(mod['chapters'])}
for r in F:
    assert r['ch'] in order, r['ch']
    for k in [k for k, v in r.items() if v in (None, '', [])]: del r[k]
    if r.get('fig'):
        src = None
        for b in ('mx/mx', 'ent/build', 'neuro/build'):
            pass
F.sort(key=lambda r: (order[r['ch']], r['id']))
mod['q'] = F
open(REPO + '/data/anat3.js', 'w').write('EFM2.add(' + json.dumps(mod, ensure_ascii=False, separators=(',', ':')) + ');\n')
print('written', len(F), os.path.getsize(REPO + '/data/anat3.js'))
print({c: sum(1 for r in F if r['ch'] == c) for c in order})
