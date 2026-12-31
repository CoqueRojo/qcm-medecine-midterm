"""Semiology 1, December 2026 update (SAM's midterm of Monday 14 Dec: respiratory = all 3 lectures of Pr Zaghba, cardio = C1-C3).

Patches ../data/sem1.js in place (run it again: it starts from the questions it does not manage).
1. Pr Zaghba's own questions (13 questions, 2 with two versions), from 3 papers SAM sent on WhatsApp:
   'Zaghba final' (10 Q, title 'Semiology pneumo (Zaghba) 10q', typed by a student, Dec 2024),
   'SEMIOLOGY - Final 2025' (students' copy; respiratory = Q1-6, Q8-10), 'Semiology mock test correction' (Q1-10).
   No official key: the keys are the students' highlights, checked on her slides (lecture 1 = Clinical symptoms 2026,
   lecture 2 = Clinical examination 2026-27, lecture 3 = Thoracic syndromes 2025; slide = page of the PDF).
2. The older respiratory questions (Midterm Dec 2022, Resit 2023, Exam Jan 2023) are Pr Dinh-Xuan's: the papers say
   'Respiratory Semiology : Pr. DINH XUAN'. They move to a chapter of their own, RX, like OLD for the digestive part.
3. Exam Jan 2023 (cardio-respi, 1st session): cardio Q14-24 = Resit 2023 Q1-11 (added as a source, asked N+1),
   respiratory Q1-13 merged or added in RX. Mock exam cardio Q11-16 added as sources (two new versions, category other).
"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
PATH = os.path.join(HERE, '..', 'data', 'sem1.js')
L = 'ABCD'

s = open(PATH).read()
mod = json.loads(s[s.index('(') + 1:s.rindex(')')])
MANAGED = lambda q: q['id'].startswith('sz') or q['id'].startswith('sj') or q['id'].startswith('sm')
orig_q = [q for q in mod['q'] if not MANAGED(q)]
# keep the untouched originals to re-apply the merges from scratch
BASE = os.path.join(HERE, 'sem1_base.json')
if not os.path.exists(BASE):
    json.dump(orig_q, open(BASE, 'w'), ensure_ascii=False, indent=0)
Q = {q['id']: q for q in json.load(open(BASE))}
NEW = []


def add(id, ch, src, stem, opts, key, why, ks='sl', cat='exam', n=None, note='', case=None):
    assert len(opts) == 4, id
    r = dict(id=id, sub='res' if ch.startswith('R') else 'car', ch=ch, src=src, cat=cat, q=stem, o=opts,
             a=[L.index(k) for k in key], e=why, ks=ks, ad=note)
    if n: r['n'] = n
    if case: r['case'] = case
    NEW.append(r)


def merge(id, src, note='', count=True):
    q = Q[id]
    new = [x for x in src if x not in q['src']]
    before = q.get('n') or len([x for x in q['src'] if 'Mock' not in x])
    q['src'] = q['src'] + new
    if count and new: q['n'] = before + len(new)
    if note: q['ad'] = (q['ad'] + ' ' + note).strip()


ZF, F25, MK = 'Zaghba final', 'Final 2025', 'Mock exam'
JAN = 'Exam Jan 2023 cardio-respi'

# ---------------------------------------------------------------- 1. Pr Zaghba
add('sz01', 'R1a', [f'{F25} · Q10'], 'Tussigenic zones or cough receptors are:',
    ['External auditory canal (ear)', 'Pleural serosa', 'Bones', 'Trachea'], 'ABD',
    'Lecture 1, slide 5: cough receptors = ear canal, pharynx, larynx, trachea, carina, large bronchi, and also pleura, mediastinum, '
    'pericardium, diaphragm, oesophagus. Bones are not on the list.')
add('sz02', 'R1a', [f'{ZF} · Q7', f'{MK} · Q7'], 'The etiologies of acute cough are:',
    ['Chronic bronchitis', 'Bronchiectasis', 'Pneumonia', 'Exacerbation of asthma'], 'CD',
    'Lecture 1, slide 14: acute cough (< 3 weeks) = infections (pneumonia, bronchitis…), asthma exacerbation, pleural (pneumothorax, pleurisy), '
    'left heart failure, pulmonary embolism. Chronic bronchitis and bronchiectasis give a chronic cough (> 8 weeks).',
    note='Asked twice in this form; the Final 2025 asked it with pneumothorax.')
add('sz03', 'R1a', [f'{F25} · Q1'], 'The etiologies of an acute cough are:',
    ['Exacerbation of asthma', 'Pneumothorax', 'Bronchiectasis', 'Chronic bronchitis'], 'AB',
    'Lecture 1, slide 14: asthma exacerbation and pneumothorax (pleural cause) give an acute cough. '
    'Bronchiectasis and chronic bronchitis give a chronic cough.')
add('sz04', 'R1a', [f'{ZF} · Q9', f'{F25} · Q2', 'Evalbox Dec 2026 · Q14'],
    'A 44-year-old patient consults for the sudden evacuation through the mouth during a cough of an abundant purulent collection. '
    'What semiological sign is this?', ['Gingivorrhagia', 'Vomica', 'Haemoptysis', 'Haematemesis'], 'B',
    'Lecture 1, slide 30: vomica = sudden evacuation through the mouth, during a cough, of an abundant purulent collection.', n=2)
add('sz05', 'R1b', [f'{ZF} · Q2', f'{MK} · Q2', f'{F25} · Q4'], 'The bronchopulmonary etiologies of haemoptysis are:',
    ['Valvulopathies', 'Bronchial cancer', 'Rhinosinusitis', 'Pulmonary tuberculosis'], 'BD',
    'Lecture 1, slide 44: bronchopulmonary causes = bronchial cancer, tuberculosis, bronchiectasis, hydatid cyst, pneumonia, foreign body. '
    'A valvulopathy is a cardiovascular cause; rhinosinusitis is not a haemoptysis (blood from above the glottis).', n=2)
add('sz06', 'R1b', [f'{ZF} · Q4', f'{MK} · Q4'], 'The bronchial causes of acute dyspnoea are:',
    ['Foreign body inhalation', 'Asthma', 'Pulmonary embolism', 'Acute pulmonary oedema'], 'AB',
    'Lecture 1, slide 79: bronchial = asthma, tumour, foreign body. Pulmonary embolism and acute pulmonary oedema are cardiovascular causes.')
add('sz07', 'R2a', [f'{ZF} · Q3', f'{MK} · Q3'], 'Signs of Horner syndrome are:',
    ['Pleurisy', 'Digital clubbing', 'Ptosis', 'Miosis'], 'CD',
    'Lecture 2, slide 29: Horner = miosis, ptosis, enophthalmos (same side).')
add('sz08', 'R2a', [f'{F25} · Q8', f'{MK} · Q10'], 'Clinical signs of hypertrophic osteoarthropathy (Pierre Marie) are:',
    ['Painful nail clubbing', 'Fever', 'Hypertrophy of the extremities', 'Chest pain'], 'AC',
    'Lecture 2, slide 24: painful clubbing, hypertrophy of the extremities with synovial effusions, vasomotor disorders, arthralgia; '
    'X-ray: periostitis of long bones.')
add('sz09', 'R2b', [f'{ZF} · Q5', f'{MK} · Q5'], 'On chest percussion, what are the causes of dullness?',
    ['Pleurisy', 'Pneumothorax', 'Pulmonary emphysema', 'Condensation syndrome'], 'AD',
    'Lecture 2, slide 35: frank dullness = pleurisy, pachypleuritis, pneumonia (condensation). Pneumothorax and emphysema give hyperresonance.')
add('sz10', 'R2b', [f'{F25} · Q9'], 'On chest percussion, what are the causes of hyperresonance?',
    ['Pulmonary emphysema', 'Pneumothorax', 'Condensation syndrome', 'Pleurisy'], 'AB',
    'Lecture 2, slide 35: hyperresonance = pneumothorax, pulmonary emphysema. Pleurisy and condensation are dull.')
add('sz11', 'R3a', [f'{ZF} · Q6', f'{MK} · Q6', f'{F25} · Q3'], 'The roles of thoracentesis are:',
    ['Confirm the etiology of pleurisy', 'Show pleural opacity', 'Obtain samples for pleural fluid analysis', 'Confirm the pleural effusion'], 'CD',
    'Lecture 3, slide 13: roles of thoracentesis = 1. confirm the pleural effusion, 2. gross appearance of the fluid, 3. samples for '
    'pleural fluid analysis. Showing an opacity is the chest X-ray. Confirming the ETIOLOGY is the role of pleural biopsy (slide 17) '
    'and thoracoscopy (slide 18), not of thoracentesis. ⚠ The Final 2025 student copy also ticked "etiology": her slides say no.', ks='warn', n=2)
add('sz12', 'R3a', [f'{ZF} · Q10', f'{F25} · Q5'], 'Physical signs of air effusion syndrome are:',
    ['Dullness on percussion', 'Hyperresonance', 'Increased tactile fremitus', 'Absence of breath sounds over the area of air effusion'], 'BD',
    'Lecture 3, slide 27 (pneumothorax): hyperresonance, decreased tactile fremitus, reduced or absent breath sounds.', n=2)
add('sz13', 'R3a', [f'{MK} · Q9'], 'Physical signs of air effusion syndrome are:',
    ['Absent breath sounds over the area of effusion', 'Vomica', 'Dullness on percussion', 'Reduced tactile fremitus (vocal fremitus)'], 'AD',
    'Lecture 3, slide 27: absent breath sounds and reduced fremitus; the percussion is hyperresonant, not dull. A vomica is a symptom (lecture 1).',
    cat='other')
add('sz14', 'R3b', [f'{ZF} · Q8', f'{MK} · Q8', f'{F25} · Q6'], 'Physical signs of consolidation syndrome are:',
    ['Hyperresonance', 'Dullness', 'Increase of tactile fremitus', 'Increase of bronchial breath sounds'], 'BCD',
    'Lecture 3, slide 37: increased tactile fremitus, dullness, crackles. Bronchial breath sounds: the table of lecture 2 (slide 42) '
    'gives "bronchial breathing" for a consolidation, and every chest-exam reference agrees (the solid lung carries the bronchial '
    'sound to the wall: "souffle tubaire"). Slide 37 writes "decrease", most likely a slip. 2 student keys tick it (the mock key does not). '
    'Check with the prof.', ks='warn', n=2)
add('sz15', 'R3c', [f'{ZF} · Q1', f'{MK} · Q1'], 'The signs of the early stage of superior vena cava syndrome (SVCS) are:',
    ['Tinnitus', 'Dizziness', 'Sputum', 'Fever'], 'AB',
    'Lecture 3, slide 66: early stage = dizziness, tinnitus, headaches; discreet eyelid oedema, jugular turgor.')

# ---------------------------------------------------------------- 2. older respiratory questions = Pr Dinh-Xuan
OLDNOTE = "Pr Dinh-Xuan's paper (he taught respiratory semiology in 2022-23), not Pr Zaghba's."
for q in Q.values():
    if q['sub'] == 'res':
        q['ch'] = 'RX'
        if OLDNOTE not in q['ad']: q['ad'] = (q['ad'] + ' ' + OLDNOTE).strip()

# Exam Jan 2023, respiratory part (Pr Dinh-Xuan)
merge('sr01', [f'{JAN} · Q4'], 'Jan 2023 options: 1, 2, 3, 4, 8 weeks.')
merge('sr02', [f'{JAN} · Q5'], 'Jan 2023 options: 2, 3, 4, 8, 12 weeks (chronic = more than 8 weeks).')
merge('sr03', [f'{JAN} · Q6'], 'Jan 2023 options: upper respiratory infection, post-viral cough, acute bronchitis, COPD, cough-variant asthma.')
merge('sr04', [f'{JAN} · Q7'], 'Jan 2023 options: chronic sinusitis, allergic rhinitis, acute bronchitis, COPD, cough-variant asthma (all but acute bronchitis).')
merge('sr07', [f'{JAN} · Q8'])
merge('sr08', [f'{JAN} · Q9'], 'Jan 2023 had hypercapnia instead of "none of the above".')
for id in ('sr01', 'sr02', 'sr03', 'sr04', 'sr07', 'sr08'):
    Q[id]['ad'] = Q[id]['ad'].replace(' ' + OLDNOTE, '') + ' ' + OLDNOTE
X = 'RX'
add('sj01', X, [f'{JAN} · Q1'], 'Indicate the lung diseases which are most likely associated with chronic cough in elderly patients (over 60 years old):',
    ['Asthma', 'COPD', 'Idiopathic pulmonary fibrosis', 'Tobacco-related lung cancer'], 'BCD',
    'Over 60: COPD, pulmonary fibrosis and smoking-related lung cancer. ⚠ No key; asthma can exist at any age but is not the "most likely".',
    ks='warn', note='The paper had 5 options; cystic fibrosis is left out here. ' + OLDNOTE)
add('sj02', X, [f'{JAN} · Q2'], 'Indicate the lung diseases which can be associated with chronic cough in young patients (less than 12 years old):',
    ['Asthma', 'COPD', 'Idiopathic pulmonary fibrosis', 'Cystic fibrosis'], 'AD',
    'Children: asthma and cystic fibrosis. COPD and pulmonary fibrosis are adult diseases.',
    note='The paper had 5 options; tobacco-related lung cancer is left out here. ' + OLDNOTE)
add('sj03', X, [f'{JAN} · Q3'], 'Indicate the symptoms that must prompt you to hospitalise patients with acute dyspnoea:',
    ['Cyanosis', 'Pursed lips breathing', 'Intercostal retractions (use of intercostal muscles when breathing)', 'Tripod position breathing'], 'ACD',
    'Cyanosis, intercostal retractions and the tripod position are signs of severity. ⚠ No key; pursed lips is a COPD habit, not a sign of severity by itself.',
    ks='warn', note='The paper had 5 options; "none of the above" is left out here. Resit 2023 asked it with impaired consciousness. ' + OLDNOTE)
add('sj04', X, [f'{JAN} · Q10'], 'Indicate the correct propositions regarding the frontal view of a chest X-ray with acceptable quality and normal lung image:',
    ['No excess rotation of the patient', 'Fine markings of the pulmonary vessels visible at the lung periphery',
     'Right hemidiaphragm being in a higher position than the left hemidiaphragm', 'Presence of air in the pleura (pneumothorax)'], 'ABC',
    'Good film: no rotation, vessels seen to the periphery, right dome higher than the left. A pneumothorax is abnormal.',
    note='The paper had 5 options; "cardiothoracic ratio > 50 %" (abnormal) is left out here. ' + OLDNOTE)
add('sj05', X, [f'{JAN} · Q11'], 'Indicate the correct propositions regarding the frontal view of a chest X-ray with acceptable quality and abnormal lung image:',
    ['Presence of air in the pleura (pneumothorax)', 'Left hemidiaphragm being in a higher position than the right hemidiaphragm',
     'A cardiothoracic ratio = 45%', 'Presence of liquid in the pleura (pleural effusion)'], 'ABD',
    'Pneumothorax, effusion and a left dome higher than the right are abnormal. A ratio of 45 % is normal (< 50 %).',
    ks='warn', note='The paper had 5 options; pneumomediastinum (abnormal) is left out here. ⚠ No key. ' + OLDNOTE)
add('sj06', X, [f'{JAN} · Q12'], 'Indicate the clinical symptoms or radiological characteristics which can be found in patients with either asthma OR COPD OR pulmonary fibrosis:',
    ['Dyspnoea', 'Chronic cough', 'Wheezing', 'Lung hyperinflation seen on chest X-ray'], 'ABCD',
    'Each one is found in at least one of the three diseases.', note='The paper had 5 options; production of sputum (also true) is left out here. ' + OLDNOTE)
add('sj07', X, [f'{JAN} · Q13'], 'Indicate the clinical symptoms or radiological characteristics which can only be found in patients with COPD and not in patients with pulmonary fibrosis:',
    ['Dyspnoea', 'Chronic cough', 'Wheezing', 'Lung hyperinflation seen on chest X-ray'], 'CD',
    'Wheezing and hyperinflation = obstruction (COPD). Fibrosis also gives dyspnoea and a (dry) cough, with small lungs.',
    ks='warn', note='The paper had 5 options; production of sputum is left out here (⚠ sputum also points to COPD). ' + OLDNOTE)

# ---------------------------------------------------------------- 3. cardio: Jan 2023 = Resit 2023 Q1-11, mock exam
RT = {1: 'sc03', 2: 'sc17', 3: 'sc11', 4: 'sc18', 5: 'sc13', 6: 'sc19', 7: 'sc15', 8: 'sc16', 9: 'sc20', 10: 'sc21', 11: 'sc22'}
for k, id in RT.items():
    assert any(x.endswith(f'Resit 2023 · Q{k}') for x in Q[id]['src']), (k, id)
    merge(id, [f'{JAN} · Q{k + 13}'])
for k, id in {11: 'sc10', 12: 'sc17', 15: 'sc11', 16: 'sc08'}.items():
    merge(id, [f'{MK} · Q{k}'], count=False)
for k, id in {3: 'sc08', 6: 'sc12'}.items():   # the mock exam of 31 Dec 2026 (build/mock26.py, S)
    merge(id, [f'Evalbox Dec 2026 · Q{k}'])
add('sm01', 'C3', [f'{MK} · Q13'], 'Indicate the clinical signs that can be found in a patient with biventricular (right and left) heart failure:',
    ['Wheezing', 'Dependent oedema', 'Crackling lung sounds', 'Enlarged liver and spleen'], 'BCD',
    'Both pictures: crackles (left) + dependent oedema and big liver and spleen (right). Wheezing is not on the list.', cat='other')
add('sm02', 'C3', [f'{MK} · Q14'], 'Indicate the possible direct causes of right heart failure:',
    ['Chronic hypoxic lung disease', 'Salt-heavy diet', 'Severe left heart failure', 'Severe pulmonary hypertension'], 'ACD',
    'Slides C3 and Midterm 2025 Q10: pulmonary hypertension, chronic hypoxic lung disease and severe left heart failure. '
    '⚠ The mock key ticks only the lung disease and pulmonary hypertension ("direct").', ks='warn', cat='other')

out = list(Q.values()) + NEW
# chapters: RX after R3c
chs = [c for c in mod['chapters'] if c['id'] != 'RX']
i = max(k for k, c in enumerate(chs) if c['sub'] == 'res') + 1
chs.insert(i, dict(id='RX', sub='res', t='Old prof (Pr Dinh-Xuan, 2022-23)'))
mod['chapters'] = chs
order = {c['id']: k for k, c in enumerate(chs)}
for r in out:
    assert r['ch'] in order, r
    assert len(r['o']) == 4 and r['a'] and all(0 <= a < 4 for a in r['a']), r['id']
    for k in [k for k, v in r.items() if v in (None, '', [])]: del r[k]
out.sort(key=lambda r: (order[r['ch']], r['id']))
mod['q'] = out
assert len({r['id'] for r in out}) == len(out)
open(PATH, 'w').write('EFM2.add(' + json.dumps(mod, ensure_ascii=False, separators=(',', ':')) + ');\n')
import collections
print(len(out), collections.Counter(r['ch'] for r in out if r['sub'] in ('res',) or r['ch'] in ('C1', 'C2', 'C3')))
