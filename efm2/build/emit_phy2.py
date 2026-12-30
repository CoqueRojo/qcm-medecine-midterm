import json
F = json.load(open('norm/phy2_final.json'))
REPO = '/home/user/qcm-medecine-midterm/efm2'
CH = {'bio': [('B1', 'Introduction: metabolism, ATP, nutrients'), ('B2a', 'Carbohydrates and glycolysis'), ('B2b', 'Mitochondria: Krebs, ETC, ATP yield'),
              ('B3', 'Lipids and lipoproteins'), ('B4', 'ATP as energy source'), ('B5a', 'Uncouplers and energy balance'), ('B5b', 'Appetite: hormones, hypothalamus, obesity')],
      'ren': [('R1', 'Functions of the kidney'), ('R2', 'Physiology of the nephron'), ('R3', 'Glomerular filtration'), ('R4a', 'Regulation of GFR: autoregulation, TGF'),
              ('R4b', 'Regulation of GFR: RAAS, ANP, ADH'), ('R5a', 'Tubular reabsorption: the PCT'), ('R5b', 'Loop of Henle, countercurrent, ADH'),
              ('R6', 'Acid–base balance'), ('RX', 'The urinary tract in the clinic')],
      'neu': [('N1a', 'Organisation, CSF and the ANS'), ('N1b', 'Motor tracts, dermatomes, receptors'), ('N2a', 'Neuron, channels, resting potential'),
              ('N2b', 'The action potential and conduction'), ('N3a', 'Synapses and neurotransmitters'), ('N3b', 'Sensory receptors and reflexes'),
              ('N4', 'Pain'), ('N5', 'Vision'), ('N6', 'Hearing'), ('N7', 'Vestibular system'), ('N8', 'Taste and smell'), ('N9', 'Stress'),
              ('X0', 'June 2023 paper (other professor)')],
      'mus': [('M1', 'Muscle types and sarcomere'), ('M2', 'Sliding filaments, cross-bridges'), ('M3', 'NMJ and excitation–contraction'),
              ('M4', 'Twitch, summation, motor units'), ('M5', 'Energy, fibre types, fatigue'), ('M6', 'Diseases of muscle'), ('M7', 'Myotatic reflex and muscle spindle')]}
mod = dict(id='phy2', title='Physiology 2', fr='Physiologie 2', date='2027-01-08T11:00:00+01:00',
           subs=[dict(id='ren', title='Renal', prof='Pr A.T. Dinh-Xuan', color='#1f6f78'),
                 dict(id='bio', title='Bioenergetics', prof='Pr A.T. Dinh-Xuan', color='#b0631a'),
                 dict(id='neu', title='Neurophysiology', prof='Pr M. Covasa', color='#6e4a2e'),
                 dict(id='mus', title='Muscle', prof='Pr M. Covasa', color='#8c3b52')],
           chapters=[dict(id=c, sub=s, t=t) for s in ('ren', 'bio', 'neu', 'mus') for c, t in CH[s]])
order = {c['id']: k for k, c in enumerate(mod['chapters'])}
for r in F:
    assert r['ch'] in order, r['ch']
    for k in [k for k, v in r.items() if v in (None, '', [])]: del r[k]
F.sort(key=lambda r: (order[r['ch']], r['id']))
mod['q'] = F
open(REPO + '/data/phy2.js', 'w').write('EFM2.add(' + json.dumps(mod, ensure_ascii=False, separators=(',', ':')) + ');\n')
print('written', len(F))
