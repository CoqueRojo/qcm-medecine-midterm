"""Semiology 1: respiratory (Pr Zaghba) + cardiovascular (Pr Dinh-Xuan) from the Cardio-Respiratory guide v3,
endocrine from the Endocrine guide (papers by the previous professor), digestive from the v3 workbook capture (norm/dig.json).
Each question is copied from the paper; options above 4 are cut (one wrong option dropped when possible)."""
import json, collections
L = 'ABCDEFG'
OUT = []
SRC = {'MT22': 'Midterm Dec 2022', 'RT23': 'Resit 2023', 'MT25': 'Midterm 2025', 'JAN23': 'Exam Jan 2023', 'MT23': 'Midterm 2023',
       'PHY23': 'Physiology exam Jan 2023', 'CLASS': 'Class 2026', 'PRAC': "Students' training sheet"}
def src(s):
    out = []
    for p in s.split(';'):
        p = p.strip(); a, _, b = p.partition(' ')
        out.append(SRC.get(a, a) + (' · ' + b if b else ''))
    return out
def Q(id, sub, ch, s, stem, opts, key, drop='', ks='sl', why='', cat='exam', case=None, n=None, note='', add=None):
    a0 = [L.index(k) for k in key.replace(' ', '')]
    dk = [L.index(k) for k in drop.replace(' ', '')]
    keep = [k for k in range(len(opts)) if k not in dk]
    o = [opts[k] for k in keep]; a = [keep.index(k) for k in a0 if k in keep]
    ad = []
    if add:
        o.append(add); ad.append(f'The paper had {len(opts)} options; D was added here to make 4.')
    elif len(opts) > 4:
        m = len(opts) - 4
        ad.append(f"The paper had {len(opts)} options; {'one is' if m == 1 else str(m) + ' are'} left out here.")
    if note: ad.append(note)
    assert len(o) == 4 and a, (id, o, a)
    r = dict(id=id, sub=sub, ch=ch, src=src(s), cat=cat, q=stem, o=o, a=a, e=why, ks=ks, ad=' '.join(ad))
    if case: r['case'] = case
    if n: r['n'] = n
    OUT.append(r)

# ======================= RESPIRATORY (Pr N. Zaghba) =======================
R = 'res'
Q('sr01', R, 'R1a', 'RT23 Q16', 'You can conclude to the existence of an acute cough when the patient has been coughing for:',
  ['Less than 1 week', 'Less than 10 days', 'Less than 2 weeks', 'Less than 3 weeks', 'At least 4 weeks'], 'D', 'B',
  why='Acute cough lasts less than 3 weeks; 3–8 weeks = subacute; more than 8 weeks = chronic.')
Q('sr02', R, 'R1a', 'RT23 Q17', 'You can conclude to the existence of a chronic cough when the patient has been coughing for the last:',
  ['2 weeks', '3 weeks', '1 month', '2 months', '3 months'], 'E', 'D',
  why='Chronic cough = more than 8 weeks, so 3 months is sure.', note='"2 months" (the 8-week limit, debatable) is the option left out.')
Q('sr03', R, 'R1a', 'RT23 Q18', 'Indicate the most common causes of acute cough.',
  ['Upper respiratory infection', 'Chronic obstructive pulmonary disease (COPD)', 'Post-viral cough', 'Idiopathic pulmonary fibrosis', 'Acute bronchitis'], 'ACE', 'C',
  why='Acute cough = infections first (upper respiratory infection, acute bronchitis). COPD and pulmonary fibrosis give a chronic cough.')
Q('sr04', R, 'R1a', 'RT23 Q19', 'Indicate the most common causes of chronic cough.',
  ['Chronic obstructive pulmonary disease (COPD)', 'Cough-variant asthma', 'Acute bronchitis', 'Treatment with angiotensin-converting enzyme (ACE) inhibitors',
   'Gastro-oesophageal reflux disease (GERD)'], 'ABDE', 'D', why='COPD, asthma and GERD (and ACE inhibitors) cause chronic cough; acute bronchitis is acute.')
Q('sr05', R, 'R1a', 'RT23 Q13', 'Indicate extra-pulmonary medical conditions which are most likely associated with chronic cough in adult patients:',
  ['Post-viral cough', 'Treatment with ACE inhibitors', 'Gastro-oesophageal reflux disease (GERD)', 'Heart failure', 'Allergic rhinitis'], 'BCE', 'A', ks='warn',
  why='ACE inhibitors, GERD and allergic rhinitis (ENT). ⚠ On the slides heart failure is listed for acute cough: check with the prof.')
Q('sr06', R, 'R1a', 'RT23 Q14', 'Indicate the lung diseases which can be associated with acute cough in young patients (less than 12 years old):',
  ['Asthma', 'Acute bronchitis', 'Idiopathic pulmonary fibrosis', 'Chronic obstructive pulmonary disease', 'Post-viral cough'], 'ABE', 'D', ks='warn',
  why='Asthma, acute bronchitis and post-viral cough. Pulmonary fibrosis and COPD are adult diseases. ⚠ Post-viral cough is beyond the slides.')
Q('sr07', R, 'R1b', 'MT22 Q7; RT23 Q20', 'Dyspnoea (shortness of breath) is a common feature of:',
  ['Asthma', 'Chronic obstructive pulmonary disease (COPD)', 'Pulmonary fibrosis', 'Pulmonary oedema', 'None of the above'], 'ABCD', 'E', n=2,
  why='Asthma, COPD, fibrosis and pulmonary oedema all cause dyspnoea.')
Q('sr08', R, 'R1b', 'MT22 Q8; RT23 Q21', 'Dyspnoea (shortness of breath) can also be seen in patients with:',
  ['Hypoxia', 'Fever', 'Moderate pain', 'Panic attack', 'None of the above'], 'ABCD', 'E', ks='warn', n=2,
  why='Hypoxia is the gas-exchange cause on the slides; fever, pain and panic raise ventilation. ⚠ The last three are beyond the slides.')
Q('sr09', R, 'R1b', 'MT22 Q9', 'Indicate the most likely respiratory diseases diagnosed in a teenager:',
  ['Chronic obstructive pulmonary disease (COPD)', 'Pulmonary fibrosis', 'Asthma', 'Lung cancer', 'Cystic fibrosis'], 'CE', 'B',
  why='Teenager: asthma and cystic fibrosis. COPD and lung cancer are diseases of older adults.')
Q('sr10', R, 'R1b', 'MT22 Q10', 'Indicate the most likely respiratory diseases diagnosed in an adult over 40 years old:',
  ['Chronic obstructive pulmonary disease (COPD)', 'Pulmonary fibrosis', 'Occupational asthma', 'Lung cancer', 'None of the above'], 'ABCD', 'E',
  why='Over 40: COPD, fibrosis, occupational asthma and lung cancer.')
Q('sr11', R, 'R2a', 'MT22 Q11', 'Indicate the clinical symptoms related to severe dyspnoea:',
  ['Nasal flaring', 'Respiratory rate between 12 and 15 per minute', 'Pursed lips', 'Intercostal muscle recession', 'Tripod position'], 'ACDE', 'C',
  why='Nasal flaring, intercostal recession and the tripod position are signs of respiratory distress. 12–15/min is a normal rate.')
Q('sr12', R, 'R2a', 'MT22 Q12', 'Indicate the correct propositions regarding the tripod position:',
  ['It restores the natural shape of the diaphragm', 'It improves diaphragm function', 'It helps the diaphragm moving downward',
   'It increases the volume in the chest cavity', 'None of the above'], 'ABCD', 'E', ks='warn',
  why='Leaning forward pushes the abdomen up and restores the dome of a flat diaphragm, so it works better. ⚠ The slides only say "accessory muscles": check with the prof.')
Q('sr13', R, 'R2a', 'RT23 Q15', 'Indicate the symptoms that must prompt you to hospitalise patients with acute dyspnoea:',
  ['Cyanosis', 'Impaired consciousness', 'Pursed lips breathing', 'Intercostal retractions (use of intercostal muscles when breathing)', 'Tripod position breathing'],
  'ABCDE', 'C', ks='warn', why='Cyanosis, confusion, intercostal retractions and the tripod position are all signs of severity. ⚠ No official key.')
Q('sr14', R, 'R2b', 'RT23 Q25', 'Indicate the clinical symptoms or radiological characteristics which can only be found in patients with asthma and not in patients with pulmonary fibrosis:',
  ['Dyspnoea', 'Chronic cough', 'Wheezing', 'Production of sputum', 'Lung hyperinflation seen on chest X-ray'], 'CE', 'D',
  why='Wheezing and hyperinflation = asthma (obstruction). Fibrosis gives fine crackles and small lungs; both diseases give dyspnoea and cough.')
Q('sr15', R, 'R3a', 'RT23 Q22', 'Indicate the correct propositions regarding the frontal view of a chest X-ray with acceptable quality and normal lung image:',
  ['No excess rotation of the patient', 'Fine markings of the pulmonary vessels visible at the lung periphery',
   'Right hemidiaphragm being in a higher position than the left hemidiaphragm', 'Absence of air in the pleura (no pneumothorax)', 'A cardiothoracic ratio < 50%'],
  'ABCDE', 'D', ks='warn', why='All are criteria of a good-quality, normal film (the right dome is higher, CTR < 50 %). ⚠ Beyond the slides.')
Q('sr16', R, 'R3a', 'RT23 Q23', 'Indicate the correct propositions regarding the frontal view of a chest X-ray with acceptable quality and abnormal lung image:',
  ['Presence of air in the pleura (pneumothorax)', 'Presence of air in the mediastinum (pneumomediastinum)', 'A cardiothoracic ratio = 65%',
   'Presence of liquid in the pleura (pleural effusion)', 'None of the above'], 'ABCD', 'E',
  why='Pneumothorax, pneumomediastinum, cardiomegaly (CTR 65 %) and effusion are all abnormal.')
Q('sr17', R, 'R3b', 'RT23 Q24', 'Indicate the clinical symptoms or radiological characteristics which can be found in patients with chronic obstructive pulmonary disease (COPD):',
  ['Dyspnoea', 'Chronic cough', 'Wheezing', 'Production of sputum', 'Lung hyperinflation seen on chest X-ray'], 'ABCDE', 'C',
  why='All can be found in COPD.')

# ======================= CARDIOVASCULAR (Pr A.T. Dinh-Xuan) =======================
C = 'car'
Q('sc01', C, 'C1', 'MT22 Q1', 'Indicate the requirements for blood pressure to be correctly measured:',
  ['The patient should be resting comfortably', 'The patient can have a blood draw before', 'The patient can drink coffee before',
   'Blood pressure can be measured through clothing (bare arm is not mandatory)', 'Blood pressure must be measured using the arm on the opposite side as a mastectomy'],
  'AE', 'C', why='The patient rests comfortably, and the arm opposite a mastectomy is used. No blood draw, no clothing, no coffee before.')
Q('sc02', C, 'C1', 'MT22 Q2', 'Indicate the clinical signs that must be sought in a patient at risk for cardiovascular diseases:',
  ['Dyspnoea', 'Tachycardia', 'Jugular venous distention', 'Osler nodes', 'None of the above'], 'CD', 'E', ks='warn',
  why='Jugular venous distention and Osler nodes are signs looked for at observation; dyspnoea and tachycardia are symptoms or vital signs. ⚠ Check with the prof.')
Q('sc03', C, 'C1', 'RT23 Q1', 'Indicate the clinical signs that must be sought in a patient at risk for cardiovascular diseases:',
  ["Xanthelasmas", "Roth's spots", 'Osler nodes', 'Jugular venous distention', 'None of the above'], 'ABCD', 'E',
  why='All four are observation signs on the C1 slides.')
Q('sc04', C, 'C1', 'MT22 Q3', 'Xanthelasmas (yellow plaques around the eyes and eyelids) can be found in patients with:',
  ['Essential hypertension', 'Hypercholesterolaemia', 'Infective endocarditis', 'Aortic stenosis', 'No cardiovascular diseases'], 'BE', 'C',
  why='Hypercholesterolaemia; the slide adds "sometimes seen in patients without hyperlipidaemia".')
Q('sc05', C, 'C1', 'MT22 Q4', 'Indicate the clinical signs that must prompt you to look for possible infective endocarditis:',
  ['Xanthelasmas', 'Osler nodes', 'Finger clubbing', 'Janeway lesions', 'Splinter haemorrhages'], 'BDE', 'C',
  why='Osler nodes, Janeway lesions and splinter haemorrhages. Xanthelasma = cholesterol.', note='Finger clubbing (linked to lung disease on the slides) is the option left out.')
Q('sc06', C, 'C1', 'MT22 Q5', 'Indicate the correct propositions regarding jugular venous distention (JVD). JVD:',
  ['Can be searched with both right and left internal jugular veins', 'Is caused by increased pressure in jugular veins', 'Helps evaluate right heart function',
   'Helps evaluate central venous pressure', 'Is a sign of dehydration'], 'BCD', 'E',
  why='JVD reflects a high central venous pressure and right heart function. It is always looked for on the RIGHT internal jugular vein.')
Q('sc07', C, 'C1', 'MT22 Q6', 'Indicate the correct propositions regarding dependent oedema. Dependent oedema:',
  ['Occurs when fluid accumulates underneath the skin', 'Causes abnormal swelling', 'Causes dry cough', 'Occurs in areas of the body that are lower than the heart',
   'Occurs mostly in legs and ankles'], 'ABDE', 'D', why='Fluid under the skin, swelling, in the legs and ankles (parts lower than the heart). Not a cough.')
Q('sc08', C, 'C1', 'MT25 Q3', 'Painful signs:', ['Janeway lesions', "Roth's spots", 'Osler nodes', 'Xanthelasma'], 'C',
  why='Osler nodes are painful; Janeway lesions are painless; Roth spots and xanthelasma do not hurt.')
Q('sc09', C, 'C1', 'MT25 Q6', 'Clinical signs that must be sought in a patient with possible cardiovascular disease:',
  ['Chronic cough', 'Jugular vein distention', 'Xanthelasma', 'Dyspnoea'], 'BC', ks='warn',
  why='JVD and xanthelasma are observation signs (C1); dyspnoea is a symptom and chronic cough is respiratory. ⚠ Check with the prof (same doubt as Midterm 2022 Q2).')
Q('sc10', C, 'C1', 'MT25 Q8', "Roth's spots are:",
  ['A classic sign of infective endocarditis', 'A red ring surrounding a white centre', 'Frequently seen, especially in young children with dark skin', 'A dermatologic sign'],
  'AB', why='Seen in only ~2 % of cases, and they are in the retina, not the skin.')
Q('sc11', C, 'C2', 'MT25 Q9; RT23 Q3', 'Indicate the clinical signs that can be found in isolated left heart failure (without associated right heart failure):',
  ['Crackling lung sounds', 'Enlarged liver and spleen', 'Pulmonary oedema', 'Ascites'], 'AC', n=3,
  why='A failing left ventricle congests the lungs: crackles and pulmonary oedema. Liver, spleen and ascites = right heart failure.')
Q('sc12', C, 'C2', 'MT25 Q4', 'Indicate the clinical signs that can be found in isolated left heart failure (without associated right heart failure):',
  ['Enlarged liver and spleen', 'Crackling sounds in lungs', 'Dependent oedema', 'Ascites'], 'B', why='Isolated left heart failure = lungs only.')
Q('sc13', C, 'C2', 'RT23 Q5', 'Indicate the clinical signs that can be found in a patient with acute pulmonary oedema related to severe left heart failure:',
  ['Orthopnoea', 'Paroxysmal nocturnal dyspnoea', 'Cough with frothy sputum', 'Anxiety or restlessness', 'None of the above'], 'ABCD', 'E',
  why='Slide "symptoms of pulmonary oedema": orthopnoea, paroxysmal nocturnal dyspnoea, frothy sputum, anxiety.')
Q('sc14', C, 'C2', 'MT25 Q1', 'Indicate the clinical signs that can be found in a patient with acute pulmonary oedema:',
  ['Paroxysmal nocturnal dyspnoea', 'Orthopnoea', 'Abdominal pain', 'Cough with bloody sputum'], 'ABD', ks='warn',
  why='Pink frothy (blood-tinged) sputum; abdominal pain is a right heart failure sign (congested liver). ⚠ No official key.')
Q('sc15', C, 'C2', 'RT23 Q7', 'Indicate the possible causes of left heart failure:',
  ['Long-standing systemic hypertension', 'Aortic stenosis', 'Chronic hypoxic lung disease', 'Insufficiency of mitral valve', 'Pulmonary hypertension'], 'ABD', 'E',
  why='Hypertension, aortic stenosis and mitral insufficiency load the left ventricle. Chronic hypoxic lung disease causes RIGHT heart failure.')
Q('sc16', C, 'C2', 'RT23 Q8', 'Indicate the possible causes of pulmonary oedema due to cardiovascular diseases:',
  ['Left heart failure', 'Severe aortic stenosis', 'Drug toxicity', 'Insufficiency of mitral valve', 'Long-standing systemic hypertension'], 'ABDE', 'B',
  why='Cardiac causes only; drug toxicity gives a non-cardiogenic oedema.')
Q('sc17', C, 'C3', 'MT25 Q2; RT23 Q2', 'Indicate the clinical signs that can be found in isolated right heart failure (without associated left heart failure):',
  ['Pulmonary oedema', 'Ascites', 'Dependent oedema', 'Enlarged liver and spleen'], 'BCD', n=2,
  why='Isolated right heart failure = congestion of the body (liver, spleen, ascites, legs). No pulmonary oedema.')
Q('sc18', C, 'C3', 'RT23 Q4', 'Indicate the clinical signs that can be found in a patient with biventricular (right and left) heart failure:',
  ['Dependent oedema', 'Enlarged liver and spleen', 'Jugular venous distention', 'Crackling lung sounds', 'None of the above'], 'ABCD', 'E',
  why='Biventricular failure = both pictures.')
Q('sc19', C, 'C3', 'MT25 Q10; RT23 Q6', 'Causes of right heart failure:',
  ['Severe pulmonary hypertension', 'Chronic hypoxic lung disease', 'Severe left heart failure', 'Mild systemic hypertension'], 'ABC', n=2,
  why='Mild systemic hypertension does not cause right heart failure.', note='The Resit 2023 version had a 5th true option: left-to-right shunt.')
Q('sc20', C, 'C5', 'RT23 Q9', 'Indicate the correct propositions regarding the semiology of arrhythmias:',
  ['Arrhythmias are the uncoordinated atrial and ventricular contractions caused by a defect in the conduction system',
   'A fibrillation is a rapid and irregular (usually out of phase) contraction where the SA node is no longer controlling heart rate',
   'An atrial fibrillation never causes clotting of the blood in the atrium', 'A ventricular fibrillation is a life-threatening condition',
   'Damage to the AV node results in a heart block'], 'ABDE', 'E',
  why='Atrial fibrillation does cause clots (left atrial appendage → stroke).')
Q('sc21', C, 'C6', 'RT23 Q10', 'Indicate the correct propositions regarding the semiology of heart sounds and heart valvular diseases:',
  ['Blood flow should be silent if it is smoothly flowing through the heart chambers and valves',
   'If the blood hits anything that obstructs it, it will become turbulent and generate sound that can be heard with a stethoscope',
   'Most causes of heart murmurs result from valve problems in both adults and paediatric patients',
   'An incompetent (insufficient, leaky) valve is a valve that is narrowed and does not fully open, impeding blood moving forward',
   'A stenotic valve is a valve that does not close completely, letting blood move backward'], 'ABC', 'B',
  why='The last two swap the definitions: a stenotic valve does not open fully; an incompetent valve does not close and leaks backward.')
Q('sc22', C, 'C6', 'MT25 Q5; RT23 Q11', 'Indicate the correct propositions regarding the abnormal heart sounds due to valvular diseases:',
  ['Mitral valve insufficiency (regurgitation of blood from the left ventricle to the left atrium) gives a murmur during the systolic phase',
   'Mitral stenosis is characterised by a heart murmur during the diastolic phase', 'Aortic stenosis is characterised by a heart murmur during the systolic phase',
   'Aortic insufficiency is characterised by a heart murmur during the diastolic phase'], 'ABCD', n=2,
  why='Mitral regurgitation and aortic stenosis = systolic; mitral stenosis and aortic regurgitation = diastolic.')
# same prof, physiology exam (old programme)
P = 'Same prof, physiology exam (old programme).'
Q('sc30', C, 'CX', 'PHY23 Q1', 'Indicate the principal components of the cardiovascular system:',
  ['The heart (the pump)', 'The blood vessels (the pipes)', 'The airways', 'The blood components (the fluid to be moved)', 'The endocrine glands'], 'ABD', 'E',
  why='Slide "system overview": pump, pipes, fluid.', note=P)
Q('sc31', C, 'CX', 'PHY23 Q3', 'Indicate the characteristics of the pulmonary circulation:',
  ['It provides oxygen-poor arterial blood to alveolar regions of the lungs', 'It provides carbon-dioxide-rich arterial blood to alveolar regions of the lungs',
   'The pressure in the pulmonary circulation is higher than in the systemic circulation', 'The pulmonary blood flow is equal to the cardiac output',
   'It reacts to regional alveolar hypoxia by inducing local pulmonary vasoconstriction'], 'ABDE', 'D', ks='warn',
  why='The pulmonary circuit is low-pressure; it carries O₂-poor, CO₂-rich blood and constricts locally in hypoxia. ⚠ No official key.', note=P)
Q('sc32', C, 'CX', 'PHY23 Q4', 'Indicate the correct propositions regarding high blood pressure:',
  ['Can result from increased vascular resistance to maintain blood flow', 'Can result from decreased vascular resistance when blood flow is unchanged',
   'Can increase blood flow when vascular resistance is unchanged', 'Increases when the diameter of the vessels increases (vasodilation)',
   'Increases when the diameter of the vessels decreases (vasoconstriction)'], 'ACE', 'D',
  why='ΔP = Q × R: a higher resistance or a higher flow raises pressure; vasoconstriction raises resistance.', note=P)
Q('sc33', C, 'CX', 'PHY23 Q5', 'Indicate the correct propositions regarding the vascular tone:',
  ['Higher in the systemic arteries than in the systemic veins', 'Higher in the pulmonary circulation than in the systemic circulation',
   'Modulated by vascular endothelium', 'Hypoxia increases vascular tone in the pulmonary circulation', 'Hypoxia decreases vascular tone in the systemic circulation'],
  'ACDE', 'E', ks='warn', why='The pulmonary circuit is a low-tone, low-pressure circuit. Hypoxia constricts lung vessels and dilates body vessels. ⚠ No official key.', note=P)
Q('sc34', C, 'CX', 'PHY23 Q6', 'Indicate the correct propositions regarding the cardiac node cells:',
  ['Made by specialised cells capable of automaticity, called pacemaker cells', 'Can be found in the sinoatrial (SA) node and the atrioventricular (AV) node',
   'Are not present in the Purkinje fibres', 'In a healthy heart the AV node is the pacemaker and controls the electrical impulses',
   'The pace of the SA node, being higher than the one of the AV node, controls the physiological heart rate'], 'ABCE', 'C',
  why='The SA node is the pacemaker because it is the fastest; the AV node is not.', note=P)
Q('sc35', C, 'CX', 'PHY23 Q8', 'Indicate the correct propositions regarding innervation of the heart:',
  ['The heart is innervated by the autonomic nervous system', 'The parasympathetic system slows down the heart rate', 'The sympathetic nervous system speeds up the heart rate',
   'The parasympathetic system is mediated by noradrenaline and adrenaline', 'The sympathetic system is mediated by acetylcholine'], 'ABC', 'A',
  why='The last two swap the mediators: parasympathetic = acetylcholine, sympathetic = noradrenaline.', note=P)
Q('sc36', C, 'CX', 'PHY23 Q9', 'Indicate the correct propositions regarding stroke volume:',
  ['The stroke volume is the volume of blood pumped from the left or the right ventricle per heartbeat',
   'The stroke volume is calculated by subtracting the end-systolic volume from the end-diastolic volume',
   'The end-systolic volume is the highest volume of blood in the ventricle at any point in the cardiac cycle',
   'The end-diastolic volume is the lowest volume of blood in the ventricle at any point in the cardiac cycle',
   'The stroke volume can be modified by changing either end-diastolic volume or end-systolic volume or both'], 'ABE', 'A',
  why='SV = EDV − ESV. EDV is the HIGHEST volume and ESV the LOWEST (the two middle statements are swapped).', note=P)
Q('sc37', C, 'CX', 'PHY23 Q10', 'Stroke volume:',
  ['Can be increased by increasing end-diastolic volume with end-systolic volume kept unchanged', 'Can be increased by increasing end-systolic volume with end-diastolic volume kept unchanged',
   'Can be increased by increasing end-diastolic volume and decreasing end-systolic volume', 'Can be increased by decreasing end-diastolic volume and decreasing end-systolic volume',
   'Can be increased by keeping both end-diastolic volume and end-systolic volume unchanged'], 'AC', 'D',
  why='SV = EDV − ESV: a higher EDV (Frank-Starling) and/or a lower ESV raise it.', note=P + ' The ambiguous option (both volumes decreased) is the one left out.')
Q('sc38', C, 'CX', 'PHY23 Q11', 'Indicate the correct propositions regarding cardiac output:',
  ['Can be calculated by adding stroke volume to the heart rate', 'Can be calculated by dividing stroke volume to the heart rate', 'Can be calculated by multiplying stroke volume to the heart rate',
   'To maintain cardiac output in a failing heart with reduced stroke volume, one can decrease the heart rate',
   'To maintain cardiac output in a failing heart with reduced stroke volume, one can increase the heart rate'], 'CE', 'B',
  why='CO = HR × SV; if SV falls, a faster heart rate keeps CO.', note=P)
Q('sc39', C, 'CX', 'PHY23 Q12', 'Indicate the correct propositions regarding the mechanisms of increase in cardiac output:',
  ['Increased heart rate whilst keeping stroke volume unchanged', 'Increased stroke volume whilst keeping heart rate unchanged', 'Keeping stroke volume unchanged whilst lowering heart rate',
   'Reducing both stroke volume and heart rate', 'Increasing both stroke volume and heart rate'], 'ABE', 'C',
  why='CO = HR × SV: any rise of one factor (the other unchanged) or of both raises CO.', note=P)
Q('sc40', C, 'CX', 'PHY23 Q22', 'Indicate the correct propositions regarding hypoxic pulmonary vasoconstriction (HPV):',
  ['HPV spontaneously occurs in human lungs when the level of alveolar oxygen is very low',
   'HPV is a protective effect allowing optimisation of pulmonary gas exchange when alveolar ventilation is insufficient',
   'Its protective effect is related to the fact that blood is diverted from normal alveolar regions to poorly oxygenated alveolar areas',
   'HPV is never seen in the fetal lungs', 'HPV is often seen in people living at high altitude'], 'ABE', 'D',
  why='Blood is diverted FROM hypoxic TO well-ventilated alveoli (the 3rd statement is reversed).', note=P)
Q('sc41', C, 'CX', 'PHY23 Q25', 'Indicate the correct propositions regarding pulmonary function test results in chronic respiratory failure due to obstructive pulmonary disease:',
  ['The ratio FEV1/FVC is increased', 'Residual volume and functional residual capacity are increased', 'Hypoxaemia', 'Hypercapnia', 'None of the above'], 'BCD', 'E', ks='warn',
  why='Obstruction lowers FEV1/FVC; air trapping raises RV and FRC; chronic respiratory failure gives hypoxaemia and hypercapnia. ⚠ No official key.', note=P)

# ======================= ENDOCRINE (papers by the previous professor) =======================
E = 'end'
PREV = 'Previous professor (2022–23).'
CASE1 = ('A 52-year-old man complains of retro-orbital headache with diplopia. History: asthenia, low libido, constipation and hypoglycaemia, without weight gain. '
         'Examination: pale face, depigmented areolas, cold dry skin, loss of axillary and pubic hair. Weight 75 kg, BMI 24 kg/m², BP 110/70 mmHg, pulse 49 bpm. Normal thyroid examination.')
CASE2 = ('A 34-year-old man with a history of neck irradiation has a thyroid swelling and dysphagia. Solitary thyroid nodule, fixed to adjacent tissues, 2 × 2 cm. '
         'TSH 0.02 mUI/l (normal 0.2–5), FT4 40 pmol/l (normal 8–12). Ultrasound: hypoechoic nodule, oval, irregular borders, macrocalcifications, 21 × 22 mm.')
CASE3 = ('A 54-year-old patient has a fasting blood glucose of 2.11 g/l on a routine check-up. Family history of diabetes, personal history of hypertension. '
         'No polyuria or polydipsia. Capillary glucose 1.30 g/l; urine strip: ketones −, glucose −, protein −. BMI 31 kg/m², waist 120 cm. '
         'Lab: fasting glucose 1.54 g/l, HbA1c 7 %. Feet: hot, toe deformity, dry skin with hyperkeratosis.')
Q('se01', E, 'E1a', 'MT22 Q24', 'How do you confirm the diagnosis of acromegaly?',
  ['By finding high levels of GH after measuring serum GH', 'By finding high levels of IGF-1 after measuring serum IGF-1', 'Absence of GH suppression after an insulin tolerance test',
   'Absence of GH suppression after an OGTT', 'By measuring GHRH'], 'BD', 'E',
  why='IGF-1 is high and GH is not suppressed by an oral glucose load (slide 18). One GH value is not enough.', note=PREV)
Q('se02', E, 'E1a', 'CLASS slide 36', 'A 40-year-old man: enlargement of hands and feet, increasing shoe and ring size, coarse facial features, excessive sweating; frontal bossing, prognathism, macroglossia. Diagnosis?',
  ['Gigantism', 'Acromegaly', 'Hypothyroidism', 'Paget disease'], 'B', cat='class',
  why='GH excess in an adult = acromegaly (gigantism is GH excess before the growth plates close). Confirm with IGF-1 + OGTT.')
for i, (qq, s, o, k, d, ks, why, note) in enumerate([
    ('Which symptoms of mass effect does your patient present?', 'JAN23 Q14', ['Retro-orbital headache', 'Hypoglycaemia', 'Asthenia', 'Diplopia', 'Low libido'], 'AD', 'C', 'off',
     'Headache and diplopia = the tumour pushes on nearby structures; the others are hormone deficits.', ''),
    ('In your patient, clinical signs suggesting anterior hypopituitarism are:', 'JAN23 Q15', ['Diplopia', 'Pallor', 'Depigmentation', 'Constipation', 'Loss of pubic and axillary hair'], 'BCE', 'D', 'off',
     'Pallor, depigmentation and loss of hair: the triad of anterior hypopituitarism (slide 31).', ''),
    ('In your patient, which signs suggest secondary hypothyroidism?', 'JAN23 Q16', ['No weight gain', 'Constipation', 'Bradycardia', 'Hypoglycaemia', 'Absence of goitre'], 'ABCE', 'A', 'off',
     'Slowing signs (constipation, bradycardia) and no goitre (a low TSH cannot make the gland grow).', '"No weight gain" (keyed true on the paper, doubtful) is the option left out.'),
    ('To confirm secondary hypothyroidism, you perform laboratory tests that show:', 'JAN23 Q17', ['High TSH with low FT4 and FT3', 'Normal TSH with low FT4 and FT3', 'Normal thyroid ultrasonography',
     'Low TSH with low FT4 and FT3', 'Normal TSH with normal thyroglobulin'], 'BD', 'C', 'off', 'Central hypothyroidism: FT4 low with a TSH that is low or normal (inappropriate). A high TSH = primary.', ''),
    ('In your patient, what final diagnosis do you suspect?', 'JAN23 Q18', ['Anterior hypopituitarism', 'Pituitary adenoma', 'Partial hypopituitarism', 'Hypophysitis', 'Pituitary stalk interruption syndrome'],
     'B', 'A', 'off', 'Mass effect + deficits = pituitary adenoma.', '"Anterior hypopituitarism" (also true, but not keyed) is the option left out.'),
    ('Which investigation do you perform to confirm your diagnosis?', 'JAN23 Q19', ['Brain CT scan', 'Pituitary MRI', 'Pituitary hormone measurement', 'Visual field', 'Autoantibody measurement'],
     'B', 'C', 'off', 'Pituitary MRI (slide 33). The key gives only MRI; the visual field is logical too: ask the prof.', '')]):
    Q(f'se{10 + i}', E, 'E1b', s, qq, o, k, d, ks=ks, why=why, case=CASE1, note=(PREV + ' ' + note).strip())
Q('se20', E, 'E2', 'JAN23 Q24', "The classic triad of Graves' disease is:", ['Goitre', 'Exophthalmos', 'Low TSH', 'Thyrotoxicosis symptoms', 'High FT4'], 'ABD', 'E', ks='off',
  why='Goitre + exophthalmos + thyrotoxicosis (slide 31). Low TSH is a lab finding, not part of the clinical triad.', note=PREV)
Q('se21', E, 'E2', 'MT22 Q19', 'What clinical criteria of malignancy does your patient present?', ['Age', 'History of neck irradiation', 'Size of the nodule', 'Solitary nodule', 'Nodule fixed to adjacent tissues'],
  'BE', 'D', ks='warn', case=CASE2, why='Neck irradiation (slide 57) and a fixed nodule. Age 34 and a 2 cm size are not criteria by themselves. ⚠ No official key.', note=PREV)
Q('se22', E, 'E2', 'MT22 Q20', 'What ultrasound criteria of malignancy does your patient present?', ['Size higher than 15 mm', 'Macrocalcifications', 'Hypoechoic nodule', 'Irregular borders', 'Oval shape'],
  'CD', 'B', case=CASE2, why='Hypoechoic nodule and irregular borders. An oval shape is reassuring; size is not a criterion.',
  note=PREV + ' "Macrocalcifications" is left out: the classic sign is MICROcalcifications.')
Q('se23', E, 'E2', 'MT22 Q21', 'How do you interpret the biological investigations of your patient?',
  ['Secondary hyperthyroidism', 'Primary hypothyroidism', 'Primary hyperthyroidism', 'Secondary hypothyroidism', 'Graves disease'], 'C', 'D', case=CASE2,
  why='TSH low + FT4 high = primary hyperthyroidism (here a hot nodule, no eye signs).', note=PREV)
Q('se24', E, 'E2', 'CLASS slide 51', 'A 45-year-old woman: fatigue, weight gain, cold intolerance, constipation, puffy face, hoarse voice, dry skin, bradycardia, delayed ankle jerk, goitre. Most likely diagnosis?',
  ['Hashimoto thyroiditis', 'Graves disease', 'De Quervain thyroiditis', 'Thyroid carcinoma'], 'A', cat='class', why='Slowing signs + goitre + hoarse voice = hypothyroidism with goitre: Hashimoto.')
Q('se30', E, 'E3', 'JAN23 Q25', 'Hyperparathyroidism manifestations are:', ['Hyperparathyroidism is usually asymptomatic', 'Pathologic fractures', 'Recurrent kidney stones', 'Tetanic crisis', 'Seizures'],
  'ABC', 'E', ks='off', why='Usually asymptomatic; otherwise bones (fractures) and stones. Tetany = HYPOparathyroidism.', note=PREV)
Q('se40', E, 'E6a', 'JAN23 Q20', 'On what criteria do you diagnose diabetes in your patient?',
  ['Two fasting blood glucose samples above 1.26 g/l', 'A random plasma glucose ≥ 2 g/l', 'We should perform other tests to confirm diabetes', 'A capillary blood glucose above 1.26 g/l', 'HbA1c ≥ 6.5 %'],
  'AE', 'B', ks='off', case=CASE3, why='Fasting glucose 2.11 then 1.54 g/l (two samples) + HbA1c 7 %. A capillary glucose never makes the diagnosis.', note=PREV)
Q('se41', E, 'E6a', 'JAN23 Q21', 'You diagnose type 2 diabetes in your patient on the basis of the following arguments:',
  ['Family history of diabetes', 'Obesity', 'HbA1c ≥ 6.5 %', 'Lack of ketosis', 'Advanced age'], 'ABDE', 'B', ks='off', case=CASE3,
  why='Family history, no ketosis, age (and obesity) point to type 2. HbA1c does not tell the type.', note=PREV)
Q('se42', E, 'E6a', 'MT22 Q22', 'Criteria for the diagnosis of diabetes are:',
  ['Fasting blood glucose higher than 1.26 g/l in one sample', 'Glycaemia 2 hours after OGTT higher than 1.40 g/l', 'HbA1c higher than 7 %',
   'A random glycaemia higher than 2 g/l with symptoms of hyperglycaemia', 'Glycaemia 2 hours after OGTT higher than 2 g/l'], 'DE', 'C',
  why='One fasting value is not enough (two are needed); 1.40 g/l after OGTT = impaired tolerance; the HbA1c threshold is 6.5 %.', note=PREV)
Q('se43', E, 'E6a', 'MT22 Q23', 'The characteristics of type 1 diabetes are:',
  ['Progressive onset', 'Occurs in young subjects', 'Is associated with obesity', 'Is associated with ketoacidosis', 'Is associated with weight loss'], 'BDE', 'C',
  why='Type 1: sudden onset, young, thin, ketosis, weight loss.', note=PREV)
Q('se50', E, 'E6b', 'JAN23 Q22', 'Regarding the foot examination of your patient, you suspect the following diagnosis:',
  ['Diabetic neuropathy because of deformities', 'Peripheral arterial disease because of deformities', "Diabetic neuropathy because the patient's feet are hot",
   'Diabetic neuropathy because of dry skin and hyperkeratosis', 'Peripheral arterial disease because of dry skin and hyperkeratosis'], 'ACD', 'E', ks='off', case=CASE3,
  why='Neuropathic foot = deformed, hot, dry, hyperkeratosis (slide 57). An arterial foot is cold.', note=PREV)
Q('se51', E, 'E6b', 'JAN23 Q23', 'Which other clinical examinations should you perform in your patient to confirm your diagnosis?',
  ['10 g monofilament test', '128-Hz tuning fork', 'Reflex assessment', 'Ankle-brachial index (ABI)', 'Pulse examination'], 'ABC', 'E', ks='off', case=CASE3,
  why='Monofilament, tuning fork and reflexes test the nerves. ABI and pulses test the arteries.', note=PREV)

# ======================= DIGESTIVE (Pr Bahlaoui, Pr Khannoussi, Pr Taymi) =======================
D = json.load(open('norm/dig.json'))
OLDP = 'Old prof (Pr Ghellai, 2022–23), not on the 2026 slides.'
# idx: (drop letters, ks, cat, why or None, note, add)
DM = {
 0: ('B', 'off', 'exam', 'The exposure starts above the costal margin (nipples), not at the xiphisternum. ⚠ This point is not on the slides.', ''),
 1: ('', 'off', 'exam', 'Pyrosis rises from the epigastrium to the throat (slide 7). Umbilicus → right lower quadrant = appendicitis; right scapula = gallbladder.', ''),
 2: ('', 'off', 'exam', 'Dysphagia and weight loss are ALARM signs, not the usual picture (slide 12).', ''),
 3: ('', 'sl', 'exam', 'Typical young patient without red flags = clinical diagnosis; alarm signs → endoscopy. ENT signs are an atypical form; a normal endoscopy does not exclude GERD (slides 10–14).', ''),
 4: ('E', 'sl', 'other', None, ''),
 5: ('', 'sl', 'exam', 'Solids then liquids, getting worse = mechanical obstruction; both from the start = motor disorder (achalasia). Food stuck behind the sternum = oesophageal, not oropharyngeal; a tumour = organic, not functional (slides 6–7, 12).', ''),
 6: ('D', 'off', 'exam', None, ''),
 7: ('', 'warn', 'exam', 'The force comes from the diaphragm and abdominal muscles + LES relaxation (slide 7). ⚠ The Taymi slides do not mention reversed peristalsis.', ''),
 8: ('', 'sl', 'exam', 'Vomiting = active expulsion, usually after nausea; regurgitation = passive, no effort. Nausea is a sensation; retching = effort WITHOUT expulsion (slides 4, 5, 23).', ''),
 9: ('', 'off', 'exam', None, ''),
 10: ('E', 'sl', 'other', None, ''),
 11: ('E', 'off', 'exam', None, ''),
 12: ('', 'off', 'exam', None, ''),
 13: ('C', 'off', 'exam', None, ''),
 14: ('E', 'sl', 'other', None, ''),
 15: ('', 'sl', 'exam', None, ''),
 16: ('', 'sl', 'exam', 'Blood/mucus/pus in the stool + tenesmus define it; vomiting depends on the cause (slides 4, 7–9).', ''),
 17: ('', 'warn', 'exam', 'Infectious and inflammatory colitis (IBD) (slides 18–19). ⚠ "Autoimmune": the slides only say "inflammatory". Check with the prof.', ''),
 18: ('', 'sl', 'exam', 'Outlet constipation = hard evacuation, digital manoeuvre (slide 28). Slow movement and bloating = slow transit (slide 27).', ''),
 19: ('C', 'off', 'exam', None, ''),
 20: ('B', 'off', 'exam', None, ''),
 21: ('', 'sl', 'exam', None, ''),
 22: ('', 'sl', 'exam', None, ''),
 23: ('C', 'warn', 'exam', None, ''),
 24: ('', 'sl', 'class', 'Jaundice = yellow sclera/skin from hyperbilirubinaemia. Hepatitis is one cause; pruritus is a sign of cholestasis.', ''),
 25: ('', 'sl', 'class', None, ''),
 26: ('', 'sl', 'class', None, ''),
 27: ('', 'warn', 'class', None, ''),
 28: ('E', 'off', 'exam', None, ''),
 29: ('', 'sl', 'class', None, ''),
 31: ('D', 'sl', 'class', 'Slide 16: inspection, palpation and percussion (liver span) all contribute.', ''),
 32: ('', 'warn', 'class', None, ''),
 34: ('D', 'sl', 'other', None, ''),
 35: ('E', 'sl', 'other', None, ''),
 36: ('', 'sl', 'exam', 'Fluid thrill and shifting dullness. The umbilicus is everted and the flanks are dull (slides 12–15).', ''),
 37: ('', 'sl', 'class', None, '', 'a collection of blood in the abdominal wall'),
 38: ('', 'sl', 'class', None, '', 'tuberculous peritonitis'),
 39: ('', 'warn', 'class', None, ''),
 40: ('E', 'off', 'exam', None, OLDP),
 41: ('E', 'off', 'exam', None, OLDP),
 42: ('D', 'off', 'exam', None, OLDP),
 43: ('C', 'off', 'exam', None, OLDP),
 44: ('D', 'warn', 'exam', 'Lipase > 3× normal is diagnostic; pancreatic pain goes to the back and is RELIEVED by leaning forward. ⚠ The two papers give different keys (Jan 2023: lipase; Midterm 2023: the pain). Check with the prof.', OLDP),
 45: ('D', 'off', 'exam', None, OLDP),
 48: ('A', 'warn', 'exam', None, OLDP),
 50: ('E', 'sl', 'other', None, ''), 51: ('E', 'sl', 'other', None, ''), 52: ('E', 'sl', 'other', None, ''), 53: ('D', 'sl', 'other', None, ''),
 54: ('D', 'sl', 'other', None, ''), 55: ('E', 'sl', 'other', None, ''), 56: ('E', 'sl', 'other', None, ''),
}
import re
def clean(r):
    r = re.sub(r'^(\[[^\]]*\]\s*)?', '', r)
    r = re.sub(r'^(printed keys?|red key|highlighted key|JAN23 red key[^.]*|printed key \([^)]*\))\.?\s*', '', r, flags=re.I)
    r = re.sub(r'^⚠\s*·?\s*(no key\.|training sheet\.)?\s*', '', r)
    return r.strip(' ·.') + '.' if r.strip(' ·.') else ''
def dsrc(s):
    s = s.replace('CLASS 2026 ', 'CLASS ').replace('CLASS s', 'CLASS slide ').replace(' ⚠', '')
    return s
WHYFIX = {
 26: 'Obstruction of the bile ducts, excess production (haemolysis), infection (hepatitis) and genetic conditions (Gilbert) can all cause jaundice (slides 22, 25).',
 28: 'Ascites, jaundice, palmar erythema, spider naevi and splenomegaly suggest chronic liver disease; a large palpable gallbladder points to a bile-duct obstruction (Courvoisier).',
 29: 'Hepatomegaly = an enlarged liver (span > 12 cm) (slide 11).',
 41: 'A differential diagnosis is a SHORT list (2–4 likely diagnoses + "don\'t miss" ones), ranked, used to choose the tests.',
 48: 'Character, severity, location, aggravating and relieving factors all matter. ⚠ No official key (pencil circle on "all of the above").',
 50: 'Periumbilical pain moving to the right lower quadrant + McBurney tenderness = appendicitis.',
 51: 'Sudden pain + enlarged ovary with whirlpool sign = ovarian torsion.',
 52: "Pain to the shoulder after fatty meals + fever + Murphy's sign = acute cholecystitis (gallstones).",
 53: 'Right lower pain with guarding, rebound and high WBC = perforated appendicitis (peritonitis).',
 55: 'Flank pain radiating to the groin + haematuria = kidney stone (renal colic).',
}
for i, d in enumerate(D):
    if i not in DM: continue
    drop, ks, cat, why, note, *add = DM[i]
    add = add[0] if add else None
    ch = 'OLD' if d['ch'] == 'OLD' else d['ch']
    if not why:
        why = WHYFIX.get(i) or clean(d['reason'])
    if cat == 'other': note = (note + " Students' training sheet, not a prof's paper.").strip()
    Q(f'sd{i:02d}', 'dig', ch, ';'.join(dsrc(x) for x in d['srcs']), d['stem'], d['opts'], ''.join(d['key']), drop, ks=ks, why=why, cat=cat, note=note, add=add)
# matching questions split into single questions
Q('sd46a', 'dig', 'OLD', 'MT23 Q5', 'Acute appendicitis: where is the pain?', ['Umbilicus, then right lower quadrant', 'Retrosternal, to the throat', 'To the lower angle of the right scapula', 'To the left shoulder tip'],
  'A', ks='off', why='Dull periumbilical pain that moves to the right lower quadrant.', note=OLDP)
Q('sd46b', 'dig', 'OLD', 'MT23 Q6', 'Acute cholecystitis: where is the pain?', ['Umbilicus, then right lower quadrant', 'Retrosternal, to the throat', 'To the lower angle of the right scapula', 'To the left shoulder tip'],
  'C', ks='off', why='Gallbladder pain radiates to the lower angle of the right scapula.', note=OLDP)
for k, (qq, key, why) in enumerate([('Cholecystitis: where does the pain radiate?', 'B', 'To the lower angle of the right scapula.'),
                                    ('Pancreatitis: where does the pain radiate?', 'A', 'To the back (relieved by leaning forward).'),
                                    ('Ureteric colic: where does the pain radiate?', 'D', 'To the groin or scrotum.')]):
    Q(f'sd47{"abc"[k]}', 'dig', 'OLD', f'MT22 Q{13 + k}', qq, ['To the back', 'To the lower angle of the right scapula', 'To the umbilicus', 'To the groin or scrotum', 'To the left shoulder tip'],
      key, 'C', ks='warn', why=why + ' ⚠ No official key.', note=OLDP)

json.dump(OUT, open('norm/sem1_final.json', 'w'), ensure_ascii=False, indent=1)
print(len(OUT), collections.Counter(r['sub'] for r in OUT), collections.Counter(r['ks'] for r in OUT), collections.Counter(r['cat'] for r in OUT))
