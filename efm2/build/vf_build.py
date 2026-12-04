"""Vital Functions (Pr Haoudar): EM Jan 2023 (official red key), Midterm Oct 2023, Midterm 2025-26 → 4 options."""
import json, re, sys
sys.path.insert(0, 'tools')
from common import *

def parse(path):
    qs, cur = [], None
    for line in open(path):
        line = line.rstrip()
        m = re.match(r'^\s*(\d+)[-.]\s*(.*)$', line)
        o = re.match(r'^\s*(⟦R⟧)?([A-E])[.\-]\s*(.*)$', line)
        if o and cur:
            red = bool(o.group(1)) or '⟦R⟧' in o.group(3)
            cur['o'].append(o.group(3).replace('⟦R⟧', '').strip()); cur['red'].append(red); continue
        if m and (not cur or cur['o']):
            cur = dict(n=int(m.group(1)), q=m.group(2).replace('⟦R⟧', '').strip(), o=[], red=[]); qs.append(cur); continue
        if cur and line.strip() and not line.strip().startswith('⟦R⟧ '):
            t = line.replace('⟦R⟧', '').strip()
            if not t: continue
            if cur['o']: cur['o'][-1] += ' ' + t
            elif not re.search(r'Experimental Medicine|Module|Semester|2nd Year', t): cur['q'] += ' ' + t
    return qs

em = [q for q in parse('dl/em23.txt') if q['o']]
assert len(em) == 30, len(em)
mid = [q for q in parse('dl/mid23.txt') if q['o']]
assert len(mid) == 12, len(mid)

EM_CH = {**{n: 'A' for n in range(1, 6)}, **{n: 'G' for n in range(6, 11)}, **{n: 'E' for n in range(11, 19)}, **{n: 'X' for n in range(19, 26)}, 26: 'B', 27: 'C', 28: 'X', 29: 'X', 30: 'X'}
EM_DROP = {1: 1, 2: 4, 3: 3, 4: 4, 5: 4, 6: 4, 7: 4, 8: 3, 9: 2, 10: 4, 11: 0, 12: 2, 13: 1, 14: 0, 15: 2, 16: 4, 17: 4, 18: 3, 19: 4, 20: 2,
           21: 4, 22: 3, 23: 4, 24: 4, 25: 0, 26: 4, 27: 4, 28: 3, 29: 4, 30: 4}
EM_WHY = {1: 'CSF and venous blood are the first to compensate; the pressure–volume curve is not linear (it turns steep); CPP falls; papilloedema is a sign of high ICP (slides 24, 37).',
  2: 'Interstitial = CSF across the ependyma; osmotic = osmolarity mismatch; vasogenic = broken tight junctions. "Permanent damage" describes cytotoxic oedema (slides 29–33).',
  3: 'Invasive: ventriculostomy / external ventricular drain. Non-invasive: optic nerve sheath ultrasound, transcranial Doppler (slide 22). Carotid MAP does not measure ICP.',
  4: 'Movement, position, pain, fever, coughing, straining raise ICP for a while (slide 16). A fall in cerebral blood flow does not.',
  5: 'Mannitol and induced coma lower ICP. Hypotonic fluids worsen oedema, hypoventilation raises CO₂ and ICP, the head goes up > 30° (slides 39–42).',
  6: 'KDIGO stage 1 = creatinine × 1.5–1.9 or +0.3 mg/dL (or urine < 0.5 mL/kg/h for 6–12 h). Urine < 0.5 for > 12 h is stage 2.',
  7: 'Prerenal = low perfusion: over-diuresis, low albumin, diarrhoea, haemorrhage. Free haemoglobin is an intrinsic (tubular) cause.',
  8: 'Obstruction can be inside OR outside the ureter; bladder-neck obstruction is the most common cause; relief brings the function back quickly.',
  9: 'AKI hits the heart (failure, arrhythmia), the liver and the brain (uraemic encephalopathy). Obstructive lung disease is not a consequence.',
  10: 'The official key ticks all five: oedema and weight gain, low urine output, confusion, anasarca, tachycardia. In this 4-option version all four are right.',
  11: 'Children: 10–15 mg/kg every 4–6 h; a toxic dose gives severe liver injury if untreated. The adult maximum is 4 g/day, not 10 g; alcoholics need a LOWER dose.',
  12: 'At toxic doses glucuronidation and sulfation are saturated and more goes through cytochrome P450 (more NAPQI). The official key counts the glutathione option as false: check with the prof, it is the classic mechanism.',
  13: 'Astrocyte swelling from glutamine accumulation. In acute liver failure cerebral blood flow and cell calcium go UP, with vasodilation.',
  14: 'Stage II (24–72 h): right upper quadrant pain, hepatomegaly, oliguria; the labs become abnormal.',
  15: 'Stage III: jaundice, confusion, lactic acidosis, bleeding; the prothrombin time is LONG.',
  16: 'N-acetylcysteine lowers NAPQI, refills glutathione, prevents liver damage, exists oral and IV. Give it early, not at stage III.',
  17: 'Viral hepatitis, shock, autoimmune hepatitis, herbal supplements. Brain injury is not a cause of acute liver failure.',
  18: 'Heavy acetaminophen use and limited literacy (dosing errors).',
  19: 'Shell = skin, muscles (surface). Heart, spleen, ovaries are core.',
  20: 'Core = deep organs: uterus, lungs, kidneys, liver. Subcutaneous tissue is shell.',
  21: 'Official key: 35.6–37.8 °C.',
  22: 'Heat is lost by sweating, breathing and a cold environment. Vasoconstriction keeps heat.',
  23: 'Heat is gained by shivering and metabolism.',
  24: 'The official key ticks "decreased metabolic rate", sweating and vasodilation.',
  25: 'Radiation is the main route of heat exchange at rest.',
  26: 'Low O₂ delivery → anaerobic metabolism → lactic acid (slide 20).',
  27: 'Respiratory compensation answers a metabolic change; the brainstem orders hyperventilation; high PaCO₂ stimulates central, low pH peripheral chemoreceptors (slides 43–44). Hyperventilation LOWERS CO₂.',
  28: 'Loss of H⁺ from the upper GI tract (vomiting, nasogastric suction) and hypokalaemia cause metabolic alkalosis.',
  29: 'PT is long with low tissue factor or factor VII and in acute liver failure.',
  30: 'aPTT is long in haemophilia A and B and von Willebrand disease.'}
MID_CH = {**{n: 'A' for n in range(1, 7)}, **{n: 'G' for n in range(7, 13)}}
MID_KEY = {1: 'ACE', 2: 'CD', 3: 'ADE', 4: 'DE', 5: 'ABC', 6: 'BCD', 7: 'BE', 8: 'BCDE', 9: 'ABC', 10: 'ACE', 11: 'ABC', 12: 'ABCD'}
MID_KS = {1: 'warn', 2: 'off', 3: 'off', 4: 'warn', 5: 'off', 6: 'off', 7: 'sl', 8: 'sl', 9: 'sl', 10: 'warn', 11: 'sl', 12: 'sl'}
MID_DROP = {1: 3, 2: 4, 3: 2, 4: 1, 5: 4, 6: 0, 7: 3, 8: 3, 9: 4, 10: 1, 11: 4, 12: 2}
MID_WHY = {1: '⚠ The key of this midterm ticks both "the volume is variable" and "the volume of all components is fixed", plus "any rise in CSF raises ICP". Learn the key, but ask the prof which wording is expected (Monro–Kellie: the total volume is fixed, slides 17, 24).',
  2: 'CPP = MAP − ICP (slide 19).', 3: 'Below 60 mmHg → ischaemia; above 160 → hypertensive encephalopathy; outside the zone CBF follows CPP in a straight line (slide 20).',
  4: '⚠ The key keeps only brain abscess and encephalitis. Slide 34 also lists intracranial bleeding and subdural haematoma: ask the prof.',
  5: 'Seizures, altered mental status, irregular breathing; BP goes UP (Cushing) (slides 37–38).',
  6: 'Mannitol, acetazolamide, head of bed > 30°. Hypoventilation raises ICP; saline must be HYPERtonic (slides 40–42).',
  7: 'Hypovolaemia and cardiac failure are prerenal. Renal artery occlusion, lupus nephritis and post-infectious GN are intrinsic.',
  8: 'Bladder outlet obstruction, retroperitoneal fibrosis, tumours, stones. Hepatic failure acts through low perfusion (prerenal).',
  9: 'Lung injury, pulmonary oedema, arrhythmia (slides 38–40). A cerebral haematoma is not listed.',
  10: '⚠ Slide 42: nephrotoxic drugs and chemotherapy, trauma, blood loss. Diabetes is a risk factor for progression (slide 51): ask if it counts.',
  11: 'Reduced urine output, confusion, oedema. Weight GAIN, not loss.', 12: 'Severe electrolyte problems, uraemic pericarditis, acid–base disorders, refractory fluid overload. Oliguria alone is not an indication.'}

MT25 = [  # Midterm 2025-26, Vital functions part: already 4 options, no key → answers from the course
 ('C', 'Concerning spirometry in obstructive and restrictive disorders:', ['In obstructive diseases, the FEV1/FVC ratio is usually normal', 'Obstructive disease typically shows a reduced FEV1 and a normal or reduced FVC', 'Restrictive disease typically shows a preserved or high FEV1/FVC ratio', 'Restrictive disease is characterised by a high TLC'], [1, 2], 'sl', 'Obstructive: FEV1 falls more than FVC, so FEV1/FVC is LOW. Restrictive: both fall, ratio normal or high, TLC LOW.'),
 ('B', 'Determinants of CO:', ['Heart rate', 'Stroke volume', 'Urine output', 'Respiratory rate'], [0, 1], 'sl', 'CO = HR × SV (slide 10).'),
 ('B', 'Which statements about septic shock are correct?', ['It is primarily due to acute blood loss causing a sudden fall in preload', 'It is typically associated with low SVR', 'Bacterial infection is the leading cause of septic shock', 'It is caused by a severe allergic reaction'], [1, 2], 'sl', 'Septic shock = distributive: vasodilation, low SVR, mostly bacterial. Blood loss = hypovolaemic; allergy = anaphylactic.'),
 ('A', 'CPP depends on:', ['MAP', 'ICP', 'SV', 'CO'], [0, 1], 'sl', 'CPP = MAP − ICP (slide 19).'),
 ('B', 'Physiological compensation following a haemorrhagic shock includes:', ['Baroreceptor stimulation', 'Renin release', 'Peripheral vasoconstriction', 'Polyuria'], [0, 1, 2], 'warn', '⚠ The baroreflex is activated (strictly, the baroreceptors fire LESS when pressure falls, which switches on the sympathetic system), renin is released, vessels constrict. The kidneys keep water: oliguria, not polyuria (slide 21).'),
 ('A', 'Physical signs of increased ICP:', ['Lower limb oedema', 'Altered mental status', 'Seizures', 'Low blood pressure'], [1, 2], 'sl', 'Altered mental status and seizures; BP rises (Cushing), it does not fall (slides 37–38).'),
 ('A', 'What are the etiologies of increased ICP?', ['Septic shock', 'Bleeding in the scalp', 'Subdural haematoma', 'Brain abscess'], [2, 3], 'warn', '⚠ Slide 34 lists subdural haematoma and brain abscess. The Oct 2023 key kept only abscess and encephalitis: ask the prof about the haematoma.'),
 ('A', 'What is the Monro–Kellie doctrine?', ['The volumes of all cranial components are fixed', 'Any increase in CSF volume increases ICP', 'The brain volume never changes', 'An increase in blood volume increases CSF volume'], [0, 1], 'warn', '⚠ Same idea as the Oct 2023 question (its key ticked "fixed" and "any rise in CSF raises ICP"). Strictly, a rise is first buffered by CSF and venous blood (slide 24).'),
 ('B', 'CO decreases in haemorrhagic shock because of:', ['Cardiac failure', 'Low venous return', 'Blood loss', 'Decreased HR'], [1, 2], 'sl', 'Blood loss → low venous return → low preload → low SV → low CO; the heart rate goes UP (slide 33).'),
 ('B', 'Which clinical findings are typical markers of global hypoperfusion in a patient in shock?', ['Mottled, cool, cyanotic extremities', 'Polyuria with increased urine output', 'Capillary refill time less than 1 s', 'New confusion or agitation (altered mental status)'], [0, 3], 'sl', 'Skin (mottled, cold), brain (confusion) and kidney (LOW urine output); capillary refill is LONG (> 2–3 s).'),
 ('C', 'Which statements about compliance are correct?', ['Low compliance means that a low pressure is needed to inflate the lungs', 'In emphysema, destruction of alveolar walls leads to high compliance', 'Increased compliance means that elastic recoil is high', 'In pulmonary fibrosis, stiffening of the lung decreases compliance'], [1, 3], 'sl', 'Low compliance = stiff lung = HIGH pressure needed. Emphysema: high compliance, LOW recoil. Fibrosis: low compliance.'),
 ('B', 'Causes of cardiogenic shock:', ['Pulmonary embolism', 'Cardiac tamponade', 'Acute mitral insufficiency', 'Myocardial dysfunction'], [2, 3], 'warn', '⚠ Slide 34: pump failure (myocardium), rhythm, and mechanical causes such as acute mitral regurgitation. Pulmonary embolism and tamponade are OBSTRUCTIVE shock in the slides; some books put them under cardiogenic.'),
 ('C', 'Lung compliance:', ['Is the change in lung volume per change in transpulmonary pressure', 'Is completely independent of surfactant', 'Is high when the lungs are stiffer', 'Is high when elastic tissue in the lungs is lost'], [0, 3], 'sl', 'C = ΔV/ΔP. Surfactant raises compliance; stiff lung = low compliance; loss of elastic tissue (emphysema) = high.'),
 ('C', 'Airway resistance:', ['Decreases as lung volume increases', 'Is completely dependent on airway length', 'Is independent of airway radius', 'Is lower during forced expiration than during quiet breathing'], [0], 'sl', 'Bigger lung volume pulls the airways open → lower resistance. Resistance depends mostly on the radius (Poiseuille, r⁴); in forced expiration the airways are squeezed → HIGHER resistance.'),
 ('A', 'Consequences when CPP is out of the autoregulation zone:', ['CPP > 160 mmHg leads to cerebral hyperperfusion and hypertension-related brain injury', 'CPP < 60 mmHg results in cerebral ischaemia', 'CPP between 60 and 160 mmHg causes loss of autoregulation', 'Cerebral blood flow remains constant whatever the CPP'], [0, 1], 'sl', 'Autoregulation works between 60 and 160 mmHg; outside it, flow follows pressure: ischaemia below, hyperperfusion above (slide 20).'),
]

def four(q, drop, key):
    opts = [o for j, o in enumerate(q['o']) if j != drop]
    mp = drop_map(5, [drop])
    return opts, [LET.index(mp[k]) for k in key if mp[k]]

out = []
for q in em:
    key = [LET[j] for j, r in enumerate(q['red']) if r]
    opts, a = four(q, EM_DROP[q['n']], key)
    ks = 'warn' if q['n'] in (12,) else 'off'
    rec = dict(id=f"vfem{q['n']:02d}", sub='vf', ch=EM_CH[q['n']], src=[f"Exam Jan 2023 · Q{q['n']}"], cat='exam', q=q['q'].rstrip(), o=opts, a=a, e=EM_WHY[q['n']], ks=ks,
               ad='The paper had 5 options; one is left out here.')
    out.append(rec)
for q in mid:
    key = list(MID_KEY[q['n']])
    opts, a = four(q, MID_DROP[q['n']], key)
    out.append(dict(id=f"vfmid{q['n']:02d}", sub='vf', ch=MID_CH[q['n']], src=[f"Midterm Oct 2023 · Q{q['n']}"], cat='exam', q=q['q'], o=opts, a=a, e=MID_WHY[q['n']], ks=MID_KS[q['n']],
                    ad='The paper had 5 options; one is left out here.' + (' Answer from the course (no official key for this question).' if MID_KS[q['n']] == 'sl' else '')))
for i, (ch, stem, opts, a, ks, why) in enumerate(MT25, 1):
    out.append(dict(id=f"vfmt{i:02d}", sub='vf', ch=ch, src=[f"Midterm 2025-26 · Q{i}"], cat='exam', q=stem, o=opts, a=a, e=why, ks=ks,
                    ad='This midterm had no official key: the answer comes from the course.'))
# first aid
A = json.load(open('norm/fa.json'))
FA_DROP = {0: [4], 1: [4], 3: [2], 4: [2], 5: [3], 6: [0], 7: [4], 8: [3], 9: [0], 11: [4], 12: [3], 15: [4], 16: [3], 17: [4], 18: [1], 19: [4], 22: [4], 23: [4],
           24: [4], 25: [1], 26: [4], 27: [4], 28: [2], 31: [4], 32: [4], 33: [4], 34: [4], 35: [4], 36: [4], 37: [3], 39: [4], 41: [4], 42: [3], 43: [3], 44: [1], 45: [4],
           46: [4], 47: [1], 48: [4], 49: [3]}
STEM_FIX = {4: 'To clear the airway, you can use the following technique(s):', 17: 'To stop bleeding, which technique do you have to try first?'}
AD_FIX = {4: 'Asked again in MT25 Q4 ("to open the airway": chin lift, head tilt, chest compression, removing a foreign object).',
          17: 'Asked again in MT25 Q11 with other options (haemostatic dressing, packing, tourniquet, direct pressure): answer = direct pressure.'}
def fa_src(s):
    m = re.match(r'(JAN23|RT23|MT25)\s*(Q\d+)?', s)
    lab = {'JAN23': 'Exam Jan 2023', 'RT23': 'Resit 2023', 'MT25': 'Midterm 2025-26'}[m.group(1)]
    return lab + (' · ' + m.group(2) if m.group(2) else '')
for i, q in enumerate(A):
    drops = FA_DROP.get(i, [])
    if len(q['opts']) - len(drops) != 4: print('FA not 4', i); continue
    mp = drop_map(len(q['opts']), drops)
    a = [LET.index(mp[k]) for k in q['key'] if mp[k]]
    ks = key_status(q['keytxt'])
    rec = dict(id=f"fa{i:02d}", sub='fa', ch=q['ch'], src=[fa_src(s) for s in q['srcs']], cat='exam', q=STEM_FIX.get(i, q['stem']),
               o=[o for j, o in enumerate(q['opts']) if j not in drops], a=a, e=tokenize(q['reason'], mp), ks=ks)
    ad = []
    if drops: ad.append(f"The paper had {len(q['opts'])} options; one is left out here.")
    if i in AD_FIX: ad.append(AD_FIX[i])
    if any(s.startswith(('RT23', 'MT25')) for s in q['srcs']) and ks != 'off': ad.append('No official key for this paper: answer from the slides.')
    if ad: rec['ad'] = ' '.join(ad)
    if q.get('asked') and q['asked'] > 1: rec['n'] = q['asked']
    out.append(rec)
for r in out:
    assert len(r['o']) == 4 and r['a'], r['id']
    if r.get('e'): r['e'] = re.sub(r'^(official key)', 'Official key', r['e'])
json.dump(out, open('norm/vf_final.json', 'w'), indent=1, ensure_ascii=False)
from collections import Counter
print(len(out), Counter(r['ch'] for r in out), Counter(r['ks'] for r in out))
