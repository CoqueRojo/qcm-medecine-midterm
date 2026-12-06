# Adds the 50 questions of "Biochem mcqs .pdf" (photos of a Word file, sent by SAM on 6 Dec 2026) to data/bioc.js.
# Read page by page from 200 dpi renders. Each question already had 4 options.
# Key = the options circled in blue on the photos (a student's marks), checked against the course summaries:
#   ks 'sl'   the course (slides → summary) agrees with the marks
#   ks 'warn' the course does not settle it, or a handwritten note on the photo disagrees
# Run from efm2/: python3 build/bioc_pdf.py   (idempotent: replaces the bp* questions)
import json, re
P = 'data/bioc.js'
SRC = 'Biochem MCQs set'
Q = [
 # id, ch, stem, [A,B,C,D], key, ks, explanation, note
 (1, 'C1', 'Regarding the pre-analytical phase:', ['It is simple to manage', 'It is recommended to include clinical information on the analysis request form', 'The patient must be informed of the precautions to take before the sample is taken', 'The sampling equipment is not used during this phase'], 'BC', 'sl',
  'The pre-analytical phase is the hardest to control (most errors happen there). The request form must carry the clinical facts that change a value (fasting, pregnancy, drugs, infusion), and the patient must be prepared before the sample.'),
 (2, 'C1', 'The participants in the pre-analytical phase are:', ['The report of the analysis results', 'The sample collector', 'The patient', 'The reagents for the biological analysis'], 'BC', 'sl',
  'Before the analyser: prescriber, patient, sample collector, courier. Reagents belong to the analytical phase, the report to the post-analytical phase.'),
 (3, 'C1', 'When transporting blood samples to the laboratory, it is recommended to:', ['Keep collection tubes upright', 'Shake samples hard', 'Store tubes at room temperature for as long as possible', 'Avoid exposing biological samples to light'], 'AD', 'sl',
  'Upright, within 2 h, away from light (bilirubin). If delayed, fridge at 4–8 °C. Mix gently, never shake (haemolysis).'),
 (4, 'C1', 'Hemolysis of the blood sample can affect the analysis of the following parameters:', ['Potassium', 'Intracellular enzymes', 'Glucose', 'Proteins'], 'AB', 'sl',
  'Lysed red cells release what they hold: potassium and intracellular enzymes (LDH, AST) rise falsely.'),
 (5, 'C1', 'Good blood collection practices include:', ['Identify the collection tubes', 'Transfer blood from one tube to another if necessary', 'Respect the fill volume', 'Apply the tourniquet as close as possible to the collection site'], 'AC', 'sl',
  'Name every tube and fill it to the mark (additive ratio). Never pour blood from one tube into another (additive carry-over). A tourniquet too close to the puncture causes haemolysis: 7–10 cm above, under 1 min.'),
 (6, 'C2', 'The biosynthesis of thyroid hormones involves the following steps:', ['Absorption of blood iodides by the thyroid cell via passive transport', 'Oxidation of iodides by the enzyme deiodinase', 'Synthesis and storage of thyroglobulin', 'Iodization of thyroglobulin by the enzyme thyroperoxidase (TPO)'], 'CD', 'sl',
  'Iodide enters by ACTIVE transport and is oxidised by TPO, not by deiodinase. Thyroglobulin is made and stored in the colloid, then iodinated by TPO.'),
 (7, 'C2', 'Regarding tetraiodothyronine or thyroxine (T4):', ['It is converted to T3 by the enzyme thyroperoxidase (TPO)', 'Its free fraction is the biologically active fraction', 'It is the main circulating thyroid hormone in the blood', 'It is the thyroid hormone to which target tissues are most sensitive'], 'BC', 'sl',
  'T4 is the main hormone secreted and circulating; only the free fraction acts. Deiodinase (not TPO) turns it into T3, the form tissues respond to most.'),
 (8, 'C2', 'Thyroid hormones exert the following biological actions:', ['In growth', 'Heat production', 'Decrease in the number of vascular adrenergic receptors', 'Inhibition of basal metabolism'], 'AB', 'warn',
  'Thyroid hormones drive growth and raise basal metabolism and heat production. The summary does not cover adrenergic receptors: the marks say the number is not decreased.'),
 (9, 'C2', 'Regarding thyroid-stimulating hormone (TSH):', ['It is secreted by the pituitary gland', 'Its structure includes an alpha chain common to other hormones', 'Its secretion increases in cases of peripheral hyperthyroidism', 'It binds to membrane receptors on parathyroid cells'], 'AB', 'sl',
  'TSH is an anterior-pituitary glycoprotein with an α chain shared with LH, FSH and hCG. In peripheral hyperthyroidism high T4 brakes it (TSH low). Its receptors are on thyrocytes.'),
 (10, 'C2', 'The causes of cretinism include:', ['Hypothyroidism during fetal development', 'Cortisol deficiency', 'Agenesis of the thyroid gland', 'Hypothyroidism occurring at menopause'], 'AC', 'sl',
  'Cretinism is congenital hypothyroidism (fetal life, absent gland). Hypothyroidism in adulthood does not cause it.'),
 (11, 'C5a', 'The following hormones are steroid hormones:', ['Pregnenolone', 'Cortisol', 'Testosterone', 'Adrenaline'], 'BC', 'warn',
  'Cortisol and testosterone are steroid hormones; adrenaline is a catecholamine. Pregnenolone is the first step made from cholesterol, a precursor rather than a hormone in the course: the marks leave it out.'),
 (12, 'C5a', 'Regarding steroid hormones:', ['Their precursor is pregnenolone', 'They are all derived from cholesterol', 'They are all secreted by the adrenal cortex', 'The key enzyme in their synthesis is 21-hydroxylase'], 'AB', 'sl',
  'All steroids come from cholesterol through pregnenolone. They are also made by the gonads and placenta. The key, regulated step is 20-22 desmolase in the mitochondria.'),
 (13, 'C5a', 'The pituitary gland secretes the following hormones:', ['Adrenocorticotropic hormone (ACTH)', 'Thyrotropin-releasing hormone (TRH)', 'Gonadotropin-releasing hormone (GnRH)', 'Follicle-stimulating hormone (FSH)'], 'AD', 'sl',
  'ACTH and FSH come from the anterior pituitary. TRH and GnRH are hypothalamic releasing hormones.', 'The photo cuts the start of option A; only “… hormone (ACTH)” is visible.'),
 (14, 'C5a', '21-hydroxylase deficiency is responsible for:', ['Gonadal tumor', 'ACTH hypersecretion', 'Cortisol hypersecretion', 'Testicular androgen hypersecretion'], 'B', 'sl',
  'No cortisol, so no brake: ACTH rises. 17-OH-progesterone piles up and spills into ADRENAL androgens, not testicular ones.'),
 (15, 'C5b', 'In women of childbearing age (with menstrual cycles):', ['Progesterone levels increase during the second half of the cycle', 'The LH surge is responsible for progesterone secretion', 'Progesterone exerts negative feedback on FSH', 'Estrogen exerts negative feedback on LH'], 'AB', 'sl',
  'After the LH surge the corpus luteum secretes progesterone (second half). Estrogens first brake FSH; progesterone brakes GnRH and LH.'),
 (16, 'C5b', 'Regarding the hormone estradiol (E2):', ['It is produced from testosterone', 'It protects bones against osteoporosis', 'It is the predominant estrogen during menopause', 'It is the estrogen secreted by the placenta'], 'AB', 'warn',
  'Aromatase turns testosterone into E2. After menopause estrone (E1) dominates; the placenta makes estriol (E3). The bone effect is not in the summary: kept as marked.'),
 (17, 'C3', 'The following hormones are catecholamines:', ['Adrenaline', 'Dopamine', 'Phenylalanine', 'Insulin'], 'AB', 'sl',
  'Chain: phenylalanine → tyrosine → DOPA → dopamine → noradrenaline → adrenaline. Phenylalanine is the amino-acid precursor.'),
 (18, 'C3', 'Regarding noradrenaline:', ['It is a hormone secreted by the adrenal medulla', 'It can be metabolized into epinephrine (adrenaline)', 'Its precursor is cholesterol', 'It is a mineralocorticoid'], 'AB', 'sl',
  'The medulla secretes it; PNMT methylates noradrenaline into adrenaline. It comes from tyrosine, not cholesterol.'),
 (19, 'C3', 'The following factors stimulate catecholamine secretion:', ['Hypoxia', 'Hyperglycemia', 'Hyperthermia', 'Pain'], 'AD', 'sl',
  'Reflex: low blood pressure, hypoxia. Central: hypoglycaemia and hypothermia (not hyper-). Pain, emotion, stress, exercise.'),
 (20, 'C3', 'The most abundant catecholamine metabolite excreted in urine, where it is measured for the diagnosis of neuroblastoma, is:', ['Adrenaline', 'Noradrenaline', 'Vanylmandelic acid (VMA)', 'Cortisol'], 'C', 'sl',
  'Neuroblastoma (child) lacks PNMT and makes dopamine: urine dopamine and VMA are measured.'),
 (21, 'C4', 'The structure of insulin includes:', ['Peptide A', 'Peptide B', 'Peptide C', 'An enzyme'], 'AB', 'sl',
  'Insulin = A chain (21 aa) + B chain (30 aa) joined by disulphide bridges. C-peptide is cut off from proinsulin.'),
 (22, 'C4', 'Regarding insulin secreted by pancreatic cells:', ['It remains bound to C-peptide when circulating in the blood', 'It binds to the insulin receptor on pancreatic cells', 'It inhibits the transcription of its own gene in pancreatic cells', 'It stimulates the rapid replenishment of insulin stores in pancreatic cells'], 'BD', 'sl',
  'C-peptide is cleaved and circulates separately. Released insulin binds the β cell itself and switches ON its own gene, so stores are refilled quickly.'),
 (23, 'C4', 'In the periphery, insulin stimulates the following actions:', ['Release of glucose from the liver into the bloodstream', 'Gluconeogenesis', 'Lipogenesis', 'Glycogenesis in the liver and muscles'], 'CD', 'sl',
  'Insulin stores: glycogen synthesis, lipogenesis. It blocks hepatic glucose output and gluconeogenesis.'),
 (24, 'C4', "Insulin's actions on protein metabolism include:", ['It stimulates the uptake of amino acids by muscles', 'It has an anabolic effect', 'It stimulates protein catabolism', 'It stimulates the conversion of amino acids into glucose'], 'AB', 'sl',
  'In muscle insulin brings in amino acids and builds protein; catabolism and gluconeogenesis from amino acids stop.'),
 (25, 'C10', 'The biological parameters disrupted during a myocardial infarction are:', ['Brain natriuretic peptide (BNP)', 'Creatine kinase MB (CK-MB)', 'Gamma-glutamyltransferase (GGT)', 'Troponins'], 'BD', 'warn',
  'Troponin is the reference MI marker; CK-MB rises too. GGT is a liver enzyme. BNP is the heart-failure marker.', 'A handwritten note on the photo, “pay attention, it’s the disruption not diagnosis”, points at BNP: the key may include it.'),
 (26, 'C10', 'Regarding C-reactive protein (CRP):', ['It is produced by the liver', 'It is secreted primarily by myocardial cells', 'Measuring its very low concentration using the ultrasensitive CRP test is a prognostic marker for coronary artery disease', 'Its concentration, which remains elevated in the blood (but below 10 mg/L) after stabilization of the inflammatory response, is interpreted as an absence of cardiovascular risk'], 'AC', 'sl',
  'CRP is made by the liver under IL-6. A low but lasting CRP (< 10 mg/L, ultrasensitive assay) means vascular inflammation, so cardiovascular RISK.'),
 (27, 'C10', 'In cases of hypervolemia, cardiac cells secrete the following markers:', ['B-type natriuretic peptide (BNP)', 'N-terminal pro-B-type natriuretic peptide (NT-proBNP)', 'Aspartate aminotransferase (AST)', 'Troponins'], 'AB', 'sl',
  'Stretched cardiomyocytes cut proBNP into BNP and NT-proBNP. Troponin and AST leak from dying cells, they are not secreted.'),
 (28, 'C10', 'Natriuretic peptides (BNP and NT-proBNP) exert the following effects:', ['Diuretic', 'Vasoconstrictor', 'Aldosterone agonist (same action)', 'Anabolic agent on proteins'], 'A', 'sl',
  'They make the kidney lose water and salt and open the vessels: diuretic, natriuretic, vasodilator, the opposite of aldosterone.'),
 (29, 'C7', 'Among the characteristics of bile:', ['Its pH is acidic', 'It contains a pigment', 'It allows the formation of micelles with protein molecules', 'It neutralizes gastric chyme'], 'BD', 'warn',
  'Bile carries bilirubin (a pigment) and bile acids that make micelles with LIPIDS. It is alkaline and neutralises the acid chyme. pH is not written in the summary: kept as marked.'),
 (30, 'C7', 'Blood transaminase levels increase significantly in the following cases:', ['Extensive liver necrosis', 'Acute hepatitis', 'Chronic hepatitis', 'Hepatocellular insufficiency'], 'AB', 'sl',
  'The rise is proportional to the number of dead cells: very high in acute hepatitis and necrosis, moderate in chronic disease.'),
 (31, 'C7', 'Liver functions include:', ['Protein synthesis', 'Increased concentration of drugs in the blood', 'Bile secretion', 'Insulin synthesis'], 'AC', 'sl',
  'Metabolism, synthesis (albumin, clotting factors), detoxification of drugs (it lowers them) and bile. Insulin is made by the pancreas.'),
 (32, 'C7', 'The following circumstances can lead to an increase in the level of alkaline phosphatase (ALP) in the blood:', ['Hepatic cholestasis', 'Severe hepatocellular insufficiency', 'Acute coronary syndrome', 'Bone fracture in consolidation'], 'AD', 'sl',
  'ALP rises when bile is blocked (cholestasis) and when bone is being built (growth, healing fracture).'),
 (33, 'C7', 'Regarding ammonium (NH4+) circulating in the blood:', ['It is produced exclusively by the liver', 'It comes from carbohydrate metabolism', 'It can be toxic to the brain', 'It is metabolized by liver cells during the urea cycle'], 'CD', 'sl',
  'Ammonium comes from protein (amino-acid) breakdown, is toxic for the brain and is removed only by the liver, as urea.'),
 (34, 'C7', 'The enzymes released into the blood during hepatic cytolysis syndrome are:', ['Aspartate aminotransferase (AST)', 'Alanine aminotransferase (ALT)', 'Alkaline phosphatases (ALP)', 'Gamma-glutamyl transferase (GGT)'], 'AB', 'sl',
  'Cytolysis = transaminases (ALT more liver-specific). ALP and GGT are the cholestasis enzymes.'),
 (35, 'C8', 'Regarding the determination of creatinine clearance:', ['It is useful for assessing the severity of acute kidney injury', 'It corresponds to the volume of blood cleared of creatinine by the kidneys per unit of time', 'It allows for the estimation of tubular function', 'It can be calculated using various formulas'], 'BD', 'warn',
  'Clearance = volume cleaned per unit of time (U × V / P); it estimates glomerular filtration, not tubular function, and formulas estimate it. The summary does not discuss acute kidney injury: kept as marked.'),
 (36, 'C8', 'Regarding protein concentration in the urine (proteinuria):', ['An increase in proteinuria can be a sign of kidney damage', 'It can be detected using reagent strips', 'An increase is considered physiological when it is permanent', 'It is considered pathological when its value is less than 150 mg per 24 hours'], 'AB', 'sl',
  'More than 150 mg of protein per 24 h is abnormal; a permanent increase is pathological.'),
 (37, 'C8', 'The following biological parameters may be disrupted in cases of chronic kidney disease:', ['Thyroid hormones', 'Calcium', 'Cortisol', 'Uric acid'], 'BD', 'warn',
  'Kidney failure disturbs ions, uric acid and calcium–phosphate (no renal 1-hydroxylation). Thyroid hormones and cortisol are not discussed in the course: kept as marked.'),
 (38, 'C8', 'Regarding urea:', ['It is synthesized by the kidneys', 'It is synthesized from ammonium', 'Its measurement does not require fasting', 'Its blood concentration varies depending on dietary protein intake'], 'BD', 'warn',
  'The liver makes urea from ammonium; its level depends on diet, liver and hydration. The fasting rule for urea is not in the summary: kept as marked.'),
 (39, 'C8', 'Regarding 24-hour urine output:', ['It varies between 0.75 and 2 liters in a healthy adult', 'Oliguria is defined as a 24-hour diuresis of less than 0.1 liters', 'It physiologically increases with a decrease in fluid intake', 'It can be very low in cases of acute renal failure'], 'AD', 'sl',
  'Normal 0.75–2 L/24 h. Below 0.6 L = oliguria, below 0.1 L = anuria (acute failure). Low intake lowers it.'),
 (40, 'C11', 'The organs where vitamin D3 is activated are:', ['The liver', 'The digestive tract', 'The kidneys', 'The bone marrow'], 'AC', 'sl',
  'Calcitriol is made in two steps: 25-hydroxylation in the liver, then 1α-hydroxylation in the kidney.'),
 (41, 'C11', 'Regarding the concentration of calcium in the blood:', ['It is not affected by chronic kidney disease', 'It is often interpreted in conjunction with the measurement of phosphorus (serum phosphate)', 'It contributes to the assessment of bone health', 'It decreases in cases of hyperparathyroidism'], 'BC', 'sl',
  'Calcium is read with phosphate and PTH. CKD lowers it; primary hyperparathyroidism raises it (Ca ↑, P ↓).'),
 (42, 'C11', 'Regarding the hormone calcitriol:', ['Its role is to increase blood calcium levels', 'Its role is to decrease blood phosphorus levels', 'It has an effect on bones', 'It decreases renal reabsorption of calcium'], 'AC', 'sl',
  'Calcitriol raises BOTH calcium and phosphate (gut, kidney, bone).'),
 (43, 'C11', 'Regarding calcitonin:', ['It is a hormone synthesized by the parafollicular cells of the thyroid gland', 'Its role is to increase blood calcium levels', 'Its role is to increase blood phosphorus levels', 'Its action is primarily located in the digestive tract'], 'A', 'sl',
  'Calcitonin comes from the thyroid C (parafollicular) cells and lowers both calcium and phosphate, mainly through bone.'),
 (44, 'C11', 'Regarding calcium:', ['Daily requirements decrease during pregnancy', 'Some mineral waters can be a source of calcium for the body', 'It is primarily absorbed in the jejunum', 'It is found mainly in bones'], 'BD', 'sl',
  'Needs rise in pregnancy and lactation; milk, cheese and mineral water bring it. It is absorbed mainly in the DUODENUM, and 99 % of it is in bone.'),
 (45, 'C11', 'Among the actions of parathyroid hormone:', ['Increased blood calcium levels', 'Decreased renal reabsorption of calcium', 'Decreased blood phosphate levels', 'Increased intestinal absorption of phosphate'], 'AC', 'sl',
  'PTH is hypercalcaemic (bone, kidney reabsorption ↑) and hypophosphataemic (it makes the kidney lose phosphate).'),
 (46, 'C13', 'Regarding body water:', ['It represents approximately 20% of body weight in a 70 kg adult', 'Its percentage, relative to weight, is higher in infants than in adults', 'Its percentage, relative to weight, is higher in the elderly than in adults', 'Dehydration can lead to weight change'], 'BD', 'sl',
  'Water ≈ 60 % of body weight (42 L at 70 kg), 75 % in infants, less than 60 % in the elderly.'),
 (47, 'C13', 'Regarding the movement of water between intracellular and extracellular fluids:', ['Plasma membranes are semi-permeable', 'This depends on the oncotic pressure gradient', 'Water moves from the area of high concentration to the area of low concentration', 'This phenomenon obeys the law of osmosis'], 'AD', 'sl',
  'Membranes are semi-permeable; water follows osmosis, from the less concentrated to the more concentrated side, driven by the OSMOTIC gradient.'),
 (48, 'C13', 'Regarding plasma osmolarity:', ['It corresponds to the number of oncotically active particles per unit volume of plasma', 'Its unit in the International System of Units (SI) is expressed in milliosmoles per liter (mOsm/L)', 'Serum sodium level is a good indicator of osmolarity', 'A hypertonic solution has a lower concentration than plasma'], 'BC', 'sl',
  'Osmolarity counts osmotically active particles (≈ 2 × Na + urea + glucose), so sodium reflects it. A hypertonic solution is MORE concentrated than plasma.'),
 (49, 'C13', 'Regarding potassium:', ['It plays a role in the excitability of muscle cells', 'An abnormally high concentration in the blood can be fatal', 'Blood potassium test results may be falsely low if the blood sample underwent hemolysis during collection', 'It plays an extracellular osmotic role'], 'AB', 'sl',
  'K⁺ is the main intracellular cation and sets excitability; hyperkalaemia can stop the heart. Haemolysis makes it falsely HIGH.'),
 (50, 'C13', 'Regarding sodium:', ['It plays a role in fluid and electrolyte balance', 'It helps maintain intracellular osmotic pressure', 'It contributes to maintaining extracellular fluid oncotic pressure', "Its blood concentration depends on the body's hydration status"], 'AD', 'sl',
  'Na⁺ is the main EXTRACELLULAR cation and sets its osmotic (not oncotic) pressure; natraemia reflects hydration.'),
]
txt = open(P).read()
mod = json.loads(re.match(r'EFM2\.add\((.*)\);\s*$', txt, re.S).group(1))
order = {c['id']: k for k, c in enumerate(mod['chapters'])}
keep = [q for q in mod['q'] if not q['id'].startswith('bp')]
new = []
for row in Q:
    n, ch, stem, opts, key, ks, e = row[:7]
    assert len(opts) == 4 and ch in order and ks in ('sl', 'warn')
    r = dict(id=f'bp{n:02d}', sub='bc', ch=ch, src=[f'{SRC} · Q{n}'], cat='set', q=stem, o=opts, a=['ABCD'.index(c) for c in key], e=e, ks=ks)
    if len(row) > 7: r['ad'] = row[7]
    new.append(r)
assert len(new) == 50
allq = keep + new
allq.sort(key=lambda r: (order[r['ch']], 0 if not r['id'].startswith('bp') else 1, r['id']))
mod['q'] = allq
open(P, 'w').write('EFM2.add(' + json.dumps(mod, ensure_ascii=False, separators=(',', ':')) + ');\n')
print('bioc questions:', len(allq), '· from the PDF:', len(new), '· warn:', sum(r['ks'] == 'warn' for r in new))
