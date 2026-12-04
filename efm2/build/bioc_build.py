"""Clinical Biochemistry (Pr N. Kamal + module profs) from the Clinical Biochemistry guide v10.
JUN23 = June 2023 exam (no key) -> exam; MT-K = 2025 midterm recalled by a student -> exam with note;
MOCK = mock exam of unknown author -> other (off by default). Keys = the guide's answers built from the slides."""
import json, re, collections
B = json.load(open('norm/bc.json'))
L = 'ABCDEFG'
OUT = []
JUNK = r'\s*(ANSWERS —.*|RECALL WITHOUT LOOKING.*|MY N OT E S.*|y sheet.*|K E Y M E T H O D.*|\d+\. FT4:.*)$'
def cl(s): return re.sub(JUNK, '', s or '').strip()
SRCN = {'JUN23': 'Exam Jun 2023', 'MOCK': 'Mock exam', 'MT-K': 'Midterm 2025 (recalled)'}
MTK = 'Recalled by a student after the 2025 midterm; key checked on the slides.'
def add(id, ch, src, stem, opts, key, drop='', why='', ks=None, case=None, note=''):
    kind = src.split()[0]
    cat = {'JUN23': 'exam', 'MT-K': 'exam', 'MOCK': 'other'}[kind]
    a0 = [L.index(k) for k in key]; dk = [L.index(k) for k in drop]
    keep = [k for k in range(len(opts)) if k not in dk]
    o = [cl(opts[k]) for k in keep]; a = [keep.index(k) for k in a0 if k in keep]
    assert len(o) == 4 and a, (id, o, a)
    ad = []
    if len(opts) > 4: ad.append(f"The paper had {len(opts)} options; {'one is' if len(opts) == 5 else str(len(opts) - 4) + ' are'} left out here.")
    if kind == 'MT-K': ad.append(MTK)
    if kind == 'MOCK': ad.append('Mock exam (author unknown), not a prof\'s paper.')
    if note: ad.append(note)
    r = dict(id=id, sub='bc', ch=ch, src=[SRCN[kind] + ' · ' + src.split()[1]], cat=cat, q=cl(stem), o=o, a=a, e=why, ks=ks or 'sl', ad=' '.join(ad))
    if case: r['case'] = case
    OUT.append(r)
def fromB(i, drop='', why=None, ks=None, case=None, note='', stem=None):
    d = B[i]
    w = why if why is not None else cl(d['why'])
    add(f"bc{i:02d}", d['ch'], d['src'][0], stem or d['stem'], d['opts'], ''.join(d['key']), drop, w, ks, case, note)

CASE1 = '55-year-old woman, newly menopausal, diabetic on insulin since childhood; fatigue, insomnia, tachycardia, finger tremor for 4 months; brisk reflexes, slight proptosis. FT4 66 pg/mL (6.5–20), TSH 0.03 mU/L (0.4–4).'
CASE2 = '16-year-old girl, primary amenorrhoea, android hairiness; her mother lost two male infants "from an infection"; ultrasound: retroperitoneal tumoral process.'
# C1 pre-analytical
fromB(0, 'E', why='Tubes travel upright, analysed within 2 h, away from light (bilirubin); if delayed, store at 4–8 °C; mix gently, never shake.')
fromB(1, 'D'); fromB(2, 'B'); fromB(3, 'B')
fromB(4, why='Required by the Moroccan GBEA (a law) and ISO 15189, so it IS a legal obligation; the lab (biologist) sets acceptance and rejection criteria.')
fromB(5); fromB(6, why='IVD devices: CE (or FDA) marking, standard ISO 14820 on SINGLE-use equipment, respect the conditions and limits of use (expiry).')
fromB(7); fromB(9)
# C2 thyroid
fromB(11, 'E', case=CASE1, stem='This biological result points towards:')
fromB(12, 'B', case=CASE1); fromB(13, 'C', case=CASE1); fromB(14, 'C', case=CASE1)
fromB(15, why='Peripheral (and thyrocyte) deiodinase removes one iodine: T4 → T3. TPO works inside the thyroid.')
fromB(16); fromB(17); fromB(19, why='T4 = 90 % of secretion; most T3 is made in tissues; T3 is 10× more active; receptors in cytoplasm + nucleus.')
fromB(20, why='Only T3, T4 (and inactive rT3) leave the cell; MIT/DIT iodine is recycled.')
# C3 adrenal medulla
fromB(21, 'E'); fromB(22, 'E', why='Also made by nerve cells (splanchnic, CNS), so not only the adrenal medulla; adrenaline = 80 % of blood catecholamines, not dopamine.')
fromB(23, 'D')
fromB(24, why='Methylation of noradrenaline (PNMT) gives adrenaline; noradrenaline is mostly made in noradrenergic neurons, not only the adrenal medulla.')
add('bc25', 'C3', 'MOCK Q24', 'Catecholamines:', ['Are hormones secreted by the adrenal medulla', 'Noradrenaline is the most abundant hormone circulating in the blood',
    'Their precursor is cholesterol', 'Have an important role in the immediate response to aggression, such as stress'], 'AD',
    why='Adrenaline (80 %) is the most abundant; the precursor is phenylalanine (cholesterol → steroids).')
add('bc25b', 'C3', 'MT-K Q9', 'β2 adrenergic receptor actions are:', ['Mydriasis', 'Bronchodilation', 'Relaxation of the uterus', 'Inhibition of renin release by the kidney'], 'ABC', ks='warn',
    why='Bronchodilation and uterine relaxation are β2 effects; β2 STIMULATES renin release. ⚠ Mydriasis is classically an α1 effect: check with the prof.')
fromB(26); fromB(27, ks='warn', why='The slides list 3 catecholamines, dopamine included. ⚠ The student key gives only noradrenaline and adrenaline.')
# C4 insulin
fromB(29, 'D', why='Absence is fatal in months; the only hypoglycaemic hormone; made by β (not α) cells; released with C-peptide.')
fromB(30, 'E', why='Insulin = storage: fatty acids and glucose INTO the adipocyte, triglyceride synthesis, no lipolysis.')
fromB(31, 'C', why='Insulin stores energy and blocks gluconeogenesis; it blocks hepatic glucose output.')
fromB(32, 'E', why='Glucose → ATP → K⁺ channels close → depolarisation → Ca²⁺ → exocytosis; released insulin binds its own receptor (autocrine) → gene transcription.')
fromB(33, why='Mature insulin = A + B chains with 3 disulfide bridges (2 between chains, 1 inside A). C-peptide is cut off.')
fromB(34); fromB(35, why='Pro-insulin is cleaved: insulin and C-peptide are secreted together.'); fromB(37, why='β cells (not α); the only hypoglycaemic hormone; long-term effect on growth; energy substrates.')
# C5a adrenal cortex
fromB(38, 'E'); fromB(39, 'C', why='From cholesterol (not triglycerides); 1st trimester = OVARY (corpus luteum + hCG); 3 cortex zones; no estrogen without androgen.')
fromB(40, 'C', case=CASE2); fromB(41, 'D', case=CASE2)
fromB(42, why='1st trimester = ovary; the three layers are the adrenal CORTEX (not medulla); steroids come from cholesterol.')
fromB(43); fromB(44); fromB(45, why='Salt, sugar, sex: glomerular → aldosterone, fascicular → cortisol, reticular → androgens.')
# C5b gonads
add('bc46', 'C5b', 'MOCK Q5', 'In women in genital activity (with menstrual cycles):', ['Estrogens are mainly of the estrone type', 'Increased LH secretion is responsible for estrogen secretion',
    'Estrogens are predominant during the second part of the cycle', 'Estrogens are synthesised primarily by the ovary'], 'D',
    why='Genitally active = estradiol (E2) from the ovary; FSH drives estrogen, LH drives progesterone; estrogen alone in the 1st half.')
add('bc47', 'C5b', 'MOCK Q7', 'Certain cells primarily secrete certain steroid hormones, such as:', ['Adrenal medulla cells secrete progesterone', 'Theca cells secrete estrogen',
    'Leydig cells secrete estrogens', 'Granulosa cells secrete progesterone'], 'D',
    why='Theca makes ANDROGENS, granulosa converts them to estradiol; luteal (theca + granulosa) cells secrete progesterone; Leydig → testosterone.')
add('bc48', 'C5b', 'MT-K Q12', 'Most abundant estrogen in genitally active women:', ['Estradiol (E2)', 'Estrone (E1)', 'Progesterone', 'Estriol (E3)'], 'A',
    why='E2 = 50–70 % before menopause; E1 = 99 % after; E3 = pregnancy.')
add('bc49', 'C5b', 'MT-K Q13', 'Estrogen actions are:', ['Differentiation of female secondary characteristics in the fetus', 'Osteoblast activity', 'Stimulates prolactin secretion', 'Water retention by the kidneys'],
    'BCD', why='In the fetus it is PRIMARY characteristics; estrogens help bone mineralisation, prolactin and renal water retention.')
# C6 lipids
add('bc50', 'C6', 'JUN23 Q32', 'The structure of circulating lipoproteins in the blood is made up of:', ['Apoproteins', 'Albumin', 'Triglycerides', 'Free cholesterol', 'Cholesterol esters'], 'ACDE', 'E',
    why='Core: triglycerides + cholesterol esters; shell: phospholipids + free cholesterol + apoproteins. Albumin carries free fatty acids, it is not part of a lipoprotein.')
add('bc51', 'C6', 'JUN23 Q33', 'The hydrophobic layer of lipoproteins is made up of:', ['Triglycerides', 'Free cholesterol', 'Cholesterol esters', 'Phospholipids', 'Apoproteins'], 'AC', 'E',
    why='The apolar (hydrophobic) core = triglycerides + cholesterol esters.')
add('bc52', 'C6', 'JUN23 Q34', 'The parameters measured for the exploration of a lipid abnormality (EAL) are:', ['Triglycerides', 'Total cholesterol', 'HDL-cholesterol', 'LDL-cholesterol', 'VLDL-cholesterol'], 'ABCD', 'A',
    why='EAL = serum aspect + triglycerides + total cholesterol + HDL-C + LDL-C (calculated or measured). VLDL-C is not measured.')
add('bc53', 'C6', 'JUN23 Q35', 'Cholesterol in the body is:', ['Mainly of hepatic origin', 'Mainly of food origin', 'A structural element of cell membranes', 'At the origin of the synthesis of steroid hormones', 'A component of bile'],
    'ACDE', 'E', why='2/3 endogenous (liver), 1/3 food; membranes, steroids, bile acids; eliminated in bile.')
# C7 liver
fromB(54, 'E', why='Made from PROTEIN catabolism by most cells (+ gut bacteria), not from carbohydrates; toxic to the brain; the urea cycle is only in the liver.')
fromB(55, 'D'); fromB(56, 'A', why='ALT is more liver-specific than AST; drugs and alcohol raise it; the level follows the degree of necrosis; much higher in ACUTE hepatitis.')
fromB(57, 'A', why='Four functions: intermediate metabolism, synthesis, detoxification, bile. Insulin = pancreas.')
fromB(58, why='AST is also in heart and muscle, so the two are not both liver-specific.'); fromB(59); fromB(60); fromB(61)
# C8 kidney
fromB(62, 'C', why='Water-electrolyte balance, acid-base balance, phospho-calcic balance (vitamin D), toxins. Not heart rate.')
fromB(63, 'B', why='The liver makes urea from ammonia; blood urea depends on GFR, protein intake, catabolism and fluid intake. Not the juxtaglomerular apparatus.')
fromB(64, 'E', why='Less influenced by age, sex and muscle mass; useful when muscle mass is LOW; early marker of renal failure.')
fromB(65, 'A', why='Acidosis, calcium-phosphate disorders (Ca ↓, P ↑, PTH ↑) and fluid-electrolyte disorders (hyperkalaemia).')
fromB(66); fromB(67, why='Normal adult 0.75–2 L; oliguria < 0.6 L, ANURIA < 0.1 L per 24 h.')
# C9 electrophoresis
add('bc68', 'C9', 'JUN23 Q36', 'The albumin fraction can be, at the proteinogram level:', ['Increased in various pathological situations', 'Increased in renal glomerular involvement',
    'Decreased during hepatocellular insufficiency', 'Decreased during malnutrition', 'Physiologically increased in the elderly'], 'CD', 'E',
    why='Albumin only falls (intake, synthesis, loss, catabolism): liver failure, malnutrition, nephrotic loss.')
add('bc69', 'C9', 'JUN23 Q37', 'The protein fraction that points to immunosuppression is:', ['Albumin', 'Alpha1 globulins', 'Alpha2 globulins', 'Beta-globulins', 'Gamma-globulins'], 'E', 'B',
    why='Immunoglobulins migrate in γ: hypogammaglobulinaemia points to immunosuppression.')
add('bc70', 'C9', 'JUN23 Q38', 'Alcoholic liver cirrhosis is manifested on an electrophoretic profile by:', ['Hyperproduction of IgM', 'Hyperproduction of IgG', 'Hyperproduction of IgA',
    'A beta-gamma block', 'A narrow peak in the gamma globulin region'], 'CD', 'A', why='Polyclonal IgA fills the gap between β and γ: the β-γ block.')
add('bc71', 'C9', 'JUN23 Q39', 'The nephrotic syndrome is characterised on the proteinogram by a significant increase mainly in the following fraction:',
    ['Albumin', 'Alpha1 globulins', 'Alpha2 globulins', 'Beta-globulins', 'Gamma-globulins'], 'C', 'E', why='Small proteins leak into the urine; the big α2-macroglobulin stays and rises.')
add('bc72', 'C9', 'MOCK Q4', 'The gamma globulin fraction:', ['Is composed of complement proteins', 'Is quantitatively the most important fraction', 'May reveal the presence of malignant disease',
    'Is composed of proteins of the inflammatory reaction'], 'C', why='A monoclonal peak = myeloma; complement = β; inflammation = α1/α2; albumin is the biggest fraction.')
add('bc73', 'C9', 'MOCK Q12', 'Blood sampling for protein electrophoresis:', ['Must be fresh, otherwise kept refrigerated for less than a week', 'Must not contain fibrin', 'Should not be haemolysed',
    'Can be carried out on a tube with anticoagulant'], 'ABC', why='Serum (dry tube): no fibrinogen, no haemoglobin; 4 °C up to 1 week.')
# C10 cardiac
add('bc74', 'C10', 'JUN23 Q20', 'The most sensitive and specific marker for the biological diagnosis of myocardial infarction is:', ['Aspartate aminotransferase (AST)', 'Troponin',
    'B-type natriuretic peptide (BNP)', 'NT-proBNP', 'Ultrasensitive C-reactive protein (usCRP)'], 'B', 'D', why='Troponins replaced the 5 old non-specific markers.')
add('bc75', 'C10', 'JUN23 Q21', 'The markers of chronic heart failure are:', ['Troponin', 'Myoglobin', 'Creatine kinase MB (CK-MB)', 'B-type natriuretic peptide (BNP)', 'NT-proBNP'], 'DE', 'B',
    why='Chronic failure = natriuretic peptides; acute coronary syndrome = troponin.')
add('bc76', 'C10', 'JUN23 Q22', 'Regarding natriuretic peptides:', ['They are mainly secreted by the kidney', 'They increase during heart failure', 'NT-proBNP assay is affected in patients with renal impairment',
    'There are more constraints for the BNP assay than for the NT-proBNP assay', 'BNP assay results are comparable across labs'], 'BCD', 'E',
    why='Secreted by cardiomyocytes, not the kidney; NT-proBNP is more practical but disturbed in renal failure.')
add('bc77', 'C10', 'JUN23 Q23', 'The risk factor for coronary pathology can be assessed by measuring:', ['Ultrasensitive C-reactive protein (usCRP)', 'C-reactive protein (CRP)', 'Troponins',
    'Creatine kinase MB (CK-MB)', 'B-type natriuretic peptide (BNP)'], 'A', 'D', why='Only the ultrasensitive assay measures the low persistent CRP (< 10 mg/L) that marks cardiovascular risk.')
add('bc78', 'C10', 'MOCK Q18', 'Troponins:', ['Are markers of chronic heart failure', 'May increase in the blood outside of acute coronary syndrome', 'Are structural proteins of the contractile system of myocytes',
    'Can be detected in the blood within two hours of infarction pain, by a hypersensitive assay'], 'BCD', why='Myocarditis, chemotherapy, pericarditis can raise them; the hs test is positive at 2 h.')
# C11 calcium-phosphate
add('bc79', 'C11', 'JUN23 Q47', 'Parathyroid hormone:', ['Is synthesised by parafollicular thyroid cells', 'Has an action on the digestive tract', 'Exerts an action on the bone', 'Is a hypercalcaemic hormone',
    'Is a hyperphosphataemic hormone'], 'BCD', 'E', why='Made by parathyroid cells (parafollicular cells make calcitonin); gut absorption ↑, bone decalcification, renal Ca reabsorption → hypercalcaemia, HYPOphosphataemia.')
add('bc80', 'C11', 'JUN23 Q48', 'Calcitriol (1,25-dihydroxycholecalciferol):', ['Is the most active metabolite of vitamin D', 'Is synthesised by parathyroid cells', 'Increases intestinal absorption of calcium and phosphorus',
    'Is a hypercalcaemic hormone', 'Is a hypophosphataemic hormone'], 'ACD', 'E', why='The kidney makes it (not the parathyroid); it raises BOTH calcium and phosphorus.')
add('bc81', 'C11', 'JUN23 Q49', 'Among calcium roles:', ['The mineral load of the skeleton', 'Enzyme function', 'Membrane transport of molecules', 'Blood clotting', 'Energy storage (ATP)'], 'ABCD', 'B',
    why='ATP energy storage is a PHOSPHORUS role.')
add('bc82', 'C11', 'JUN23 Q50', 'The organs where the hormones regulating the phospho-calcic balance act are:', ['The liver', 'Kidney', 'The digestive tract', 'Bone', 'The thyroid'], 'BCD', 'E',
    why='3 hormones × 3 organs: bone, intestine, kidney.')
# C12 iron
add('bc83', 'C12', 'JUN23 Q44', 'Regarding iron:', ['Its daily requirement in humans is approximately 1 mg per day', 'Its need increases in pregnant women', 'Plant-derived iron is better absorbed than animal-derived iron',
    'Its intestinal absorption is increased in case of anaemia', 'Its intestinal absorption is increased by vitamin C'], 'ABDE', 'B',
    why='Needs ≈ 1 mg (man), more in women and pregnancy; animal (haem) iron is better absorbed; anaemia and vitamin C increase absorption.')
add('bc84', 'C12', 'JUN23 Q45', 'Iron is stored in the body in two forms:', ['Lactoferrin', 'Ferritin', 'Haemosiderin', 'Hepcidin', 'Apoferritin'], 'BC', 'A',
    why='Ferritin (readily available) + haemosiderin (slow). Apoferritin is the empty protein; hepcidin is the regulator.')
add('bc85', 'C12', 'JUN23 Q46', 'Regarding haem iron:', ['Constitutes iron in haemoglobin', 'Constitutes plasma iron', 'Constitutes iron for cellular respiratory enzymes', "Constitutes the body's iron reserves",
    'Represents the majority form of iron in the body'], 'ACE', 'B', why='Haem Fe²⁺: haemoglobin 60 %, myoglobin, enzymes. Reserves and plasma iron are NON-haem Fe³⁺.')
add('bc86', 'C12', 'MOCK Q16', 'Ferritin:', ['Its tissue form is located essentially in the spleen', 'Is a reserve form of iron', 'Represents the form of storage that is difficult to mobilise',
    'Its plasma form is quantitatively very important'], 'B', why='Tissue ferritin: liver, spleen, marrow macrophages; haemosiderin is the hard-to-mobilise form; plasma ferritin is minor but reflects stores.')
add('bc87', 'C12', 'MOCK Q23', 'Transferrin:', ['Is synthesised mainly by liver cells', 'Is capable of fixing two iron atoms', 'A reduction in tissue iron stores is responsible for a reduction in transferrin synthesis',
    'Has receptors mainly in erythroblasts'], 'ABD', why='Low stores → MORE transferrin (TIBC ↑).')
# C13 water and electrolytes
fromB(88, 'B'); fromB(89, 'A', why='Infants ≈ 75 %, elderly < 60 %; muscle 75 %, bone 22 %, fat 10 %; dehydration shows as weight loss.')
fromB(90, 'E', why='SI unit = mmol (mOsm/L), not g/L; natraemia and glucose enter the formula.')
fromB(91, 'E', why='Water goes from the LESS concentrated to the MORE concentrated medium.')
fromB(92, why='Equal to plasma = isotonic, not hypertonic.')
add('bc93', 'C13', 'MOCK Q10', 'Sodium:', ['Plays a role in fluid balance', 'Is the main intracellular cation', 'Plays a role in maintaining intracellular osmotic pressure',
    'Its blood concentration depends on the state of hydration of the body'], 'AD', why='Na⁺ = EXTRAcellular cation (90 %); K⁺ holds the intracellular osmotic pressure.')

for r in OUT:
    assert not re.search(r'RECALL|ANSWERS|y sheet|not sure', r['q'] + ' '.join(r['o'])), r['id']
json.dump(OUT, open('norm/bioc_final.json', 'w'), ensure_ascii=False, indent=1)
print(len(OUT), collections.Counter(r['cat'] for r in OUT), collections.Counter(r['ch'] for r in OUT))
