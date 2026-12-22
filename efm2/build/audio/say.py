"""Written English -> spoken English, for the audio summaries. say(text, mod, sub) returns what the voice reads."""
import re

SUPDIG = str.maketrans('₀₁₂₃₄₅₆₇₈₉²³⁴', '0123456789234')
# ions and molecules, longest first
IONS = [
    ('cmH₂O', 'cmH2O'), ('Na⁺/K⁺/2Cl⁻', 'sodium potassium two chloride'), ('Na⁺/K⁺-ATPase', 'sodium potassium ATPase'), ('Na⁺–K⁺', 'sodium potassium'), ('Na⁺/K⁺', 'sodium potassium'),
    ('Na⁺/Ca²⁺', 'sodium calcium'), ('Ca²⁺/Na⁺', 'calcium sodium'), ('Na⁺–H⁺', 'sodium hydrogen'), ('Na⁺/H⁺', 'sodium hydrogen'), ('Na⁺/Cl⁻', 'sodium chloride'),
    ('H⁺/HCO₃⁻', 'hydrogen bicarbonate'), ('H⁺-ATPase', 'hydrogen ATPase'), ('NAD⁺/NADH', 'NAD plus and NADH'),
    ('NH₄⁺', 'ammonium'), ('HCO₃⁻', 'bicarbonate'), ('H₂PO₄⁻', 'dihydrogen phosphate'), ('H₂CO₃', 'carbonic acid'), ('Fe²⁺', 'ferrous iron'), ('Fe³⁺', 'ferric iron'),
    ('Ca²⁺', 'calcium'), ('Mg²⁺', 'magnesium'), ('Na⁺', 'sodium'), ('K⁺', 'potassium'), ('Cl⁻', 'chloride'), ('OH⁻', 'hydroxide'), ('H⁺', 'hydrogen ions'),
    ('NAD⁺', 'NAD plus'), ('NADP⁺', 'NADP plus'), ('A⁻', 'A minus'), ('C₆H₁₂O₆', 'glucose, C 6 H 12 O 6,'), ('C₁₀H₁₆N₅O₁₃P₃', 'C 10 H 16 N 5 O 13 P 3'), ('NaCl', 'salt'),
    ('H₂O', 'water'), ('PO₄', 'phosphate'), ('NH₂', 'N H 2'), ('CH₂O', 'C H 2 O'),
    ('PaCO₂', 'arterial CO2'), ('PACO₂', 'alveolar CO2'), ('PaO₂', 'arterial O2'), ('PAO₂', 'alveolar O2'), ('SpO₂', 'saturation'), ('SaO₂', 'arterial saturation'),
    ('SvO₂', 'venous saturation'), ('ETCO₂', 'end-tidal CO2'), ('FiO₂', 'inspired oxygen fraction'), ('CaO₂', 'arterial oxygen content'), ('CvO₂', 'venous oxygen content'),
    ('DO₂', 'oxygen delivery'), ('VO₂', 'oxygen consumption'), ('PCO₂', 'P CO2'), ('PO₂', 'P O2'), ('CO₂', 'CO2'), ('O₂–Hb', 'oxygen hemoglobin'), ('O₂', 'oxygen'), ('N₂', 'nitrogen'),
]
ABBR = {   # read in full: the letters alone would not help the ear
    'BP': 'blood pressure', 'HR': 'heart rate', 'RR': 'respiratory rate', 'SV': 'stroke volume', 'CNS': 'central nervous system', 'PNS': 'peripheral nervous system',
    'ANS': 'autonomic nervous system', 'ICA': 'internal carotid artery', 'ECA': 'external carotid artery', 'IJV': 'internal jugular vein', 'EJV': 'external jugular vein',
    'MCA': 'middle cerebral artery', 'ACA': 'anterior cerebral artery', 'PCA': 'posterior cerebral artery', 'ACAs': 'anterior cerebral arteries', 'PCAs': 'posterior cerebral arteries',
    'SVC': 'superior vena cava', 'IVC': 'inferior vena cava', 'UMN': 'upper motor neuron', 'LMN': 'lower motor neuron', 'SMA': 'superior mesenteric artery', 'IMA': 'inferior mesenteric artery',
    'AF': 'atrial fibrillation', 'HF': 'heart failure', 'HPT': 'hyperparathyroidism', 'PHPT': 'primary hyperparathyroidism', 'SVR': 'systemic vascular resistance', 'CVP': 'central venous pressure',
    'NMJ': 'neuromuscular junction', 'BBB': 'blood brain barrier', 'JVD': 'jugular distension', 'SR': 'sarcoplasmic reticulum', 'TC': 'total cholesterol', 'TG': 'triglycerides',
    'IOP': 'intraocular pressure', 'EF': 'ejection fraction', 'RV': 'residual volume', 'LES': 'lower esophageal sphincter', 'CBF': 'cerebral blood flow', 'NE': 'noradrenaline',
    'IOF': 'inferior orbital fissure', 'SOF': 'superior orbital fissure', 'PCT': 'proximal tubule', 'DCT': 'distal tubule', 'RAP': 'right atrial pressure', 'RBF': 'renal blood flow',
    'ABG': 'arterial blood gas', 'ALF': 'acute liver failure', 'AMI': 'acute mesenteric ischemia', 'DBP': 'diastolic pressure', 'SBP': 'systolic pressure', 'RUQ': 'right upper quadrant',
    'GI': 'G I', 'CN': 'cranial nerve', 'UTIs': 'urinary infections', 'ECF': 'extracellular fluid', 'PE': 'pulmonary embolism', 'MI': 'myocardial infarction', 'NVC': 'nausea and vomiting centre',
    'MCQ': 'M C Q', 'MCQs': 'M C Qs', 'CKD': 'chronic kidney disease', 'TB': 'tuberculosis', 'UC': 'ulcerative colitis', 'MG': 'myasthenia gravis', 'V/Q': 'V Q', 'HA': 'H A',
    'proBNP': 'pro BNP', 'IgA': 'I G A', 'IgG': 'I G G', 'IgM': 'I G M', 'IgE': 'I G E', 'NT-proBNP': 'N T pro BNP', 'HbA1c': 'H B A 1 C', 'hCG': 'H C G', 'βhCG': 'beta H C G', 'eGFR': 'estimated GFR', 'cAMP': 'cyclic A M P', 'cGMP': 'cyclic G M P',
    'nNOS': 'neuronal N O S', 'sTfR': 'soluble transferrin receptor', 'usTSH': 'ultrasensitive TSH', 'usCRP': 'ultrasensitive CRP', 'mMRC': 'modified M R C', 'nAChR': 'nicotinic receptor',
    'FEV₁/FVC': 'F E V 1 over F V C', 'FEV₁': 'F E V 1', 'PComm': 'posterior communicating artery', 'AComm': 'anterior communicating artery', 'AChE': 'acetylcholinesterase', 'ACh': 'acetylcholine',
    'ChAT': 'choline acetyltransferase', 'RyR': 'ryanodine receptor', 'AgRP': 'A G R P', 'EK': 'E K', 'ENa': 'E N A', 'Vm': 'membrane potential', 'HFrEF': 'heart failure with reduced ejection fraction',
    'HFpEF': 'heart failure with preserved ejection fraction', 'Hb': 'hemoglobin', 'EMS': 'emergency service', 'HIFs': 'H I Fs', 'QT': 'Q T', 'BCE': 'B C E', 'GnRH': 'G N R H', 'GHRH': 'G H R H', 'GH-RH': 'G H R H',
    'CO': 'C O', 'NO': 'nitric oxide', 'AP': 'action potential', 'APs': 'action potentials', 'ENT': 'E N T', 'LR6': 'lateral rectus 6', 'SO4': 'superior oblique 4', 'GERD': 'reflux disease', 'SERCA': 'sirka',
    'EW': 'Edinger Westphal', 'OH': 'O H', '17-OH': '17 O H', '21-OH': '21 O H', 'SARS-CoV-2': 'sars cov 2',  'ALP': 'A L P', 'MIT': 'M I T', 'DIT': 'D I T', 'ALT': 'A L T', 'MAO': 'M A O', 'PEP': 'P E P', 'FAD': 'F A D', 'ADP': 'A D P', 'AMP': 'A M P', 'WHO': 'W H O',
    'MAP': 'mean arterial pressure', 'PEA': 'P E A', 'PAD': 'peripheral artery disease', 'SAAG': 'S A A G', 'LEMS': 'Lambert Eaton syndrome', 'ARC': 'arcuate nucleus', 'BUN': 'B U N', 'AGEs': 'A G Es', 'XV': '15', 'CPAP': 'C pap',
    'P_GC': 'P G C', 'Psf': 'the mean systemic filling pressure', 'Pmc': 'P M C', 'Pnet': 'net pressure', 'anti-Tg': 'anti thyroglobulin', '99mTc': 'technetium 99', 'St': 'Saint', 'IIa': '2 A', 'IIb': '2 B', 'Ib': '1 B', 'MC3/4R': 'M C 3 and 4 receptors', 'MC3/MC4': 'M C 3 and M C 4',
    'mmHg': 'millimetres of mercury', 'mmol': 'millimoles', 'mOsm': 'milliosmoles', 'mEq': 'milliequivalents', 'kHz': 'kilohertz', 'cmH2O': 'centimetres of water', 'bpm': 'beats per minute', 'nmol': 'nanomoles', 'µmol': 'micromoles', 'kg': 'kilos',
    'IU': 'units', 'Pr': 'Professor', 'vs': 'versus', 'vs.': 'versus', 'approx.': 'about', 'incl.': 'including', 'eq.': 'equivalent', 'DOPA': 'dopa', 'FT4': 'free T4', 'FT3': 'free T3', 'FT₄': 'free T4',
}
UNITS = {
    'µg/l': 'micrograms per litre', 'µg/dl': 'micrograms per decilitre', 'µg/dL': 'micrograms per decilitre', 'mg/dl': 'milligrams per decilitre', 'g/dl': 'grams per decilitre', 'bpm': 'beats per minute', 'mmol': 'millimoles', 'nmol': 'nanomoles', 'µmol': 'micromoles', 'mEq': 'milliequivalents', 'mmHg': 'millimetres of mercury', 'cmH2O': 'centimetres of water', 'mL/min/1.73 m2': 'millilitres per minute per 1.73 square metres', 'mL/kg/h': 'millilitres per kilo per hour',
    'mL/min': 'millilitres per minute', 'ml/min': 'millilitres per minute', 'L/min': 'litres per minute', 'L/day': 'litres per day', 'mL/day': 'millilitres per day', 'mL/24 h': 'millilitres per 24 hours',
    'mg/24 h': 'milligrams per 24 hours', 'g/24 h': 'grams per 24 hours', 'L/24 h': 'litres per 24 hours', 'mL/h': 'millilitres per hour', 'mL/L': 'millilitres per litre', 'mL/cmH2O': 'millilitres per centimetre of water', 'mL/dL': 'millilitres per decilitre',
    'mmol/L': 'millimoles per litre', 'mmol/l': 'millimoles per litre', 'mEq/L': 'milliequivalents per litre', 'µmol/L': 'micromoles per litre', 'nmol/L': 'nanomoles per litre', 'pmol/L': 'picomoles per litre',
    'mOsm/L': 'milliosmoles per litre', 'mOsm/kg': 'milliosmoles per kilo', 'mOsm': 'milliosmoles', 'mg/dL': 'milligrams per decilitre', 'mg/L': 'milligrams per litre', 'mg/l': 'milligrams per litre', 'g/dL': 'grams per decilitre', 'g/L': 'grams per litre', 'g/l': 'grams per litre',
    'ng/mL': 'nanograms per millilitre', 'ng/ml': 'nanograms per millilitre', 'ng/L': 'nanograms per litre', 'pg/mL': 'picograms per millilitre', 'pg/ml': 'picograms per millilitre', 'µg/L': 'micrograms per litre', 'mIU/ml': 'milli units per millilitre', 'IU/L': 'units per litre',
    'mg/kg': 'milligrams per kilo', 'g/kg': 'grams per kilo', 'kcal/kg': 'kilocalories per kilo', 'mg/day': 'milligrams per day', 'g/day': 'grams per day', 'kcal/g': 'kilocalories per gram', 'kcal/day': 'kilocalories per day', 'kcal': 'kilocalories', 'kJ': 'kilojoules', 'm/s': 'metres per second',
    'kg/m2': 'kilos per square metre', '/min': 'per minute', '/mm3': 'per cubic millimetre', 'cm2': 'square centimetres', 'm2': 'square metres', 'mm3': 'cubic millimetres', 'cm3': 'cubic centimetres',
    'mV': 'millivolts', 'ms': 'milliseconds', 'mM': 'millimolar', 'µm': 'micrometres', 'nm': 'nanometres', 'mm': 'millimetres', 'cm': 'centimetres', 'km': 'kilometres', 'mL': 'millilitres', 'ml': 'millilitres', 'cL': 'centilitres',
    'L': 'litres', 'mg': 'milligrams', 'µg': 'micrograms', 'ng': 'nanograms', 'kg': 'kilos', 'kPa': 'kilopascals', 'Hz': 'hertz', 'kHz': 'kilohertz', 'dB': 'decibels', 'kDa': 'kilodaltons', 'g': 'grams', 'h': 'hours', 's': 'seconds', 'min': 'minutes', 'm': 'metres', 'd': 'days',
    'years': 'years', 'mol': 'moles', 'µL': 'microlitres', 'J': 'joules', 'W': 'watts',
}
SING = {'hours': 'hour', 'seconds': 'second', 'minutes': 'minute', 'litres': 'litre', 'millilitres': 'millilitre', 'milligrams': 'milligram', 'grams': 'gram', 'kilos': 'kilo', 'centimetres': 'centimetre', 'millimetres': 'millimetre', 'metres': 'metre', 'milliseconds': 'millisecond', 'days': 'day'}
SING1 = {**{k.replace('tre', 'ter'): v.replace('tre', 'ter') for k, v in SING.items()}, 'kilocalories': 'kilocalorie', 'degrees': 'degree', 'fibers': 'fiber', 'milliequivalents': 'milliequivalent', 'micromoles': 'micromole', 'millimoles': 'millimole', 'millivolts': 'millivolt'}
TENS = ['hundreds', 'tens', 'twenties', 'thirties', 'forties', 'fifties', 'sixties', 'seventies', 'eighties', 'nineties']
GREEK = {'α': 'alpha', 'β': 'beta', 'γ': 'gamma', 'δ': 'delta', 'η': 'eta', 'π': 'pi', 'Δ': 'delta '}
ROMAN = {'II': 2, 'III': 3, 'IV': 4, 'VI': 6, 'VII': 7, 'VIII': 8, 'IX': 9, 'XI': 11, 'XII': 12}
FRAC = {'½': 'a half', '¾': 'three quarters', '⅓': 'one third', '⅔': 'two thirds', '1/3': 'one third', '2/3': 'two thirds', '1/2': 'one half', '1/4': 'one quarter', '3/4': 'three quarters', '1/5': 'one fifth', '4/5': 'four fifths', '1/10': 'one tenth', '1/8': 'one eighth'}
# British spelling -> the spelling the American voice knows (only for the voice, never shown)
US = [(r'\b([Oo])edema', lambda m: ('E' if m[1] == 'O' else 'e') + 'dema'), (r'edemat', 'edemat'), (r'oedema', 'edema'), (r'\bOe(?=s|st)', 'E'), (r'\boe(?=s|st)', 'e'), (r'oe(?=soph|strogen|strus)', 'e'), (r'rrhoea', 'rrhea'), (r'rrhoe', 'rrhe'), (r'pnoe', 'pne'), (r'([Cc])oeliac', r'\1eliac'), (r'foet', 'fet'),
      (r'aemi', 'emi'), (r'([Hh])aem', r'\1em'), (r'([Aa])naes', r'\1nes'), (r'([Pp])aed', r'\1ed'), (r'([Ff])aec', r'\1ec'), (r'([Cc])aec', r'\1ec'), (r'([Gg])ynaec', r'\1ynec'), (r'phaeo', 'pheo'), (r'Phaeo', 'Pheo'), (r'([Uu])raem', r'\1rem'),
      (r'([Tt])umour', r'\1umor'), (r'([Cc])olour', r'\1olor'), (r'([Hh])umour', r'\1umor'), (r'([Vv])apour', r'\1apor'), (r'([Oo])dour', r'\1dor'), (r'([Ff])ibre', r'\1iber'), (r'([Cc])entre', r'\1enter'), (r'([Ll])itre', r'\1iter'), (r'metre', 'meter'), (r'([Ll])eucocyt', r'\1eukocyt'),
      (r'behaviour', 'behavior'), (r'favour', 'favor'), (r'labour', 'labor'), (r'neighbour', 'neighbor'), (r'Neighbour', 'Neighbor'), (r'sulph', 'sulf'), (r'gonadotroph', 'gonadotroph'), (r'([Oo])rthopaed', r'\1rthoped'), (r'lyse\b', 'lyze'), (r'lysed\b', 'lyzed'), (r'([Mm])anoeuvr(?:e|(?=ing))', r'\1aneuver'), (r'([Hh])ippocampus-', r'\1ippocampus ')]


def strip_refs(t, codes):
    """Slide numbers, chapter codes and exam codes say nothing to the ear."""
    code = r'(?:' + '|'.join(sorted(map(re.escape, codes), key=len, reverse=True)) + r')' if codes else r'zzz'
    ref = r'(?:s ?\d[\d–\-, ]*|slides? \d|p\. ?\d|\+\+\+|Q\d|(?:JAN|JUN|MT|EX|RT|BANK|ANAT)\d|MT-K|MOCK|training sheet|class (?:quiz|case|cases)\b|' + code + r'(?![\w]))'
    # a bracket that is only a reference goes; "(tetany, s5)" keeps its words
    def br(m):
        inner = m[1]
        if re.match(r'\s*(?:see |full course in |asked in )?' + ref, inner): 
            rest = re.split(r': ', inner, maxsplit=1)
            return ' (' + rest[1] + ')' if len(rest) == 2 and len(rest[1].split()) > 2 and not re.search(ref, rest[1]) else ''
        parts = [p for p in re.split(r'[,;] ', inner) if not re.fullmatch(r'\s*(?:s ?|slides? |p\. ?)?\d[\d–\-]*\s*|' + r'\s*' + ref + r'.*', p) or not re.search(ref + r'|^\d', p) or (re.fullmatch(r'\d.*', p) and 's' not in inner)]
        if len(parts) < len(re.split(r'[,;] ', inner)): return ' (' + ', '.join(parts) + ')' if parts else ''
        return ' (' + inner + ')'
    t = re.sub(r'\s*\+{2,}\s*(?=[.,;:)(]|$)|\s*\+{2,}(?!\w)', '', t)
    t = re.sub(r'\s*\(([^()]*)\)', br, t).replace('*', '')
    t = t.replace('⚠', '').replace('…', '...')
    return re.sub(r'\s+([.,;:])', r'\1', t)


LETTERS = {a for a, b in ABBR.items() if not (a.isupper() and len(a) < 6 and re.search(r'[a-z]{3}', b)) or a in ('SERCA', 'DOPA', 'XV')}


def say(t, mod='', sub='', code='', lesson=False):
    """lesson: the text was written to be heard, so CNS stays "C N S" instead of being read in full."""
    if sub == 'car' or (sub == 'vf' and code[:1] == 'B'): t = re.sub(r'(?<![\w-])CO(?![\w₂])', 'cardiac output', t) if not lesson else t
    t = ' ' + t.replace('*', '') + ' '
    t = t.replace(' ', ' ').replace(' ', ' ').replace('’', "'").replace('“', '"').replace('”', '"').replace('—', ', ')
    t = re.sub(r'✗\s*NOT\b', 'not', t).replace('✗', 'not').replace('✓', '').replace('♂', 'male').replace('♀', 'female')
    t = re.sub(r'\bNOT\b', 'not', t); t = re.sub(r'\b(EXCEPT|FALSE|TRUE|LOW|HIGH|MORE|LESS|LEFT|RIGHT|DO|AND|OR|ONE|TWO|NEVER|ALWAYS|IN|FRONT|BEHIND|ON|OFF|BEYOND|THE|SLIDES|BOTH|ONLY|ALL|NO)\b(?! ?synth)', lambda m: m[1].lower() if m[1] not in ('NO',) else m[1], t)
    t = re.sub(r'V̇', 'V', t).replace('\u0307', '')
    for a, b in IONS: t = re.sub(re.escape(a) + r'(?!\w)', b, t)
    t = t.replace('10⁻', '10 to the minus ').translate(SUPDIG).replace('₋', '-').replace('ₙ', ' n').replace('⁻', ' minus').replace('⁺', ' plus').replace('^', '')
    t = t.replace('[A minus]/[AH]', 'A minus over A H').replace('[A minus]/[HA]', 'A minus over H A').replace('+ any mass', 'plus any mass')
    t = re.sub(r'\b(each|one|per|a|every|1) hydrogen ions\b', r'\1 hydrogen ion', t); t = re.sub(r'\be\.g\.,?', 'for example', t); t = re.sub(r'\bi\.e\.,?', 'that is', t)
    t = re.sub(r'\s*(?:[①②③④⑤⑥⑦])\s*', ', ', t)
    t = re.sub(r'(?<![\w/])\((\d)\)', r'\1,', t)
    for a, b in FRAC.items(): t = re.sub(r'(?<![\w/.])' + re.escape(a) + r'(?![\w/])', b, t)
    t = re.sub(r'(\d) (a half|three quarters|one third)', r'\1 and \2', t)
    # arrows
    def arrows(s):
        s = re.sub(r'\bT4 → T3\b', 'T4 to T3', s)
        s = re.sub(r'\s*[⇄⇌↔]\s*', ' in balance with ', s)
        n = s.count('→')
        return re.sub(r'\s*→\s*', ', then ' if n >= 2 else ': ', s)
    t = ' '.join(arrows(s) for s in re.split(r'(?<=[.!?;])\s+', t))
    t = re.sub(r'(?<=[\w)%"])\s*↑↑', ' very high', t); t = re.sub(r'(?<=[\w)%"])\s*↓↓', ' very low', t)
    t = re.sub(r'([\w)%"])\s*↑(?=\s*(?:[,.;:·+)"]|and |or |$|by |with |but |: ))', r'\1 up', t); t = re.sub(r'([\w)%"])\s*↓(?=\s*(?:[,.;:·+)"]|and |or |$|by |with |but |: ))', r'\1 down', t)
    t = re.sub(r'"?↑+"?\s*', 'increased ', t); t = re.sub(r'"?↓+"?\s*', 'decreased ', t).replace('←', ', from ')
    # numbers
    t = re.sub(r'(?<![A-Za-z\d.,])(\d{1,3}) (?=\d{3}\b)', r'\1', t); t = re.sub(r'(?<!\w)\+ ?(?=\d)', 'plus ', t); t = re.sub(r'\(\+\)', '(the positive pole)', t); t = re.sub(r'\b(\d{1,2}),(\d{1,2})(?=-[a-z])', r'\1 \2', t); t = re.sub(r'(\d)½', r'\1 and a half', t)
    t = re.sub(r'(\d+)/(\d+)(?= ?mmHg|\b(?! ?(?:h|of|days)))', lambda m: f'{m[1]} over {m[2]}' if int(m[1]) >= 60 and int(m[2]) >= 30 else m[0], t)
    t = re.sub(r'(?<!\w)[−-] ?(?=\d)', ' minus ', t)
    t = re.sub(r'(\d%?)\s*[–-]\s*(?=\d)', r'\1 to ', t); t = re.sub(r'\b([A-Z]{1,2}\d+)–(?=[A-Z]{1,2}\d)', r'\1 to ', t); t = re.sub(r'\b([IVX]+)–(?=[IVX]+\b)', r'\1 to ', t)
    t = re.sub(r'(\d+):(\d+)', r'\1 to \2', t)
    t = re.sub(r'(\d) ?× ?(?=10\b)', r'\1 times ', t); t = re.sub(r'(\d)×', r'\1 times', t); t = re.sub(r'×(\d)', r' times \1', t); t = t.replace('×', ' times ').replace('÷', ' divided by ')
    t = re.sub(r'\s*≈\s*', ' about ', t); t = re.sub(r'~\s*(?=\d)', 'about ', t); t = re.sub(r'\s*±\s*', ' plus or minus ', t); t = t.replace('≠', ' is not ').replace('∝', ' is proportional to ').replace('√', 'the square root of ').replace('∞', 'infinity')
    t = re.sub(r'≥\s*', 'at least ', t); t = re.sub(r'≤\s*', 'at most ', t)
    t = re.sub(r'>\s*(?=\d)', 'more than ', t); t = re.sub(r'<\s*(?=\d)', 'less than ', t); t = t.replace(' > ', ' more than ').replace(' < ', ' less than ')
    def eq(s):
        if '=' not in s: return s
        math = re.search(r'=[^=]*[\d−]|[\d]\s*=| [−+] |times|divided|delta', s)
        return re.sub(r'\s*=\s*', ' equals ' if math else ' means ', s)
    t = re.sub(r'[^.;·:]*=[^.;·:]*', lambda m: eq(m[0]), t)
    t = re.sub(r'(?<=\w)\s*−\s*(?=\w)', ' minus ', t); t = re.sub(r'\s\+\s', ' plus ', t)
    t = re.sub(r'°C', ' degrees', t); t = t.replace('°', ' degrees')
    t = re.sub(r'\s*%', ' percent', t); t = t.replace('&', 'and')
    # units, only after a number
    t = re.sub(r'\b(1[4-9])(\d)0s\b', lambda m: {'14': 'fourteen', '15': 'fifteen', '16': 'sixteen', '17': 'seventeen', '18': 'eighteen', '19': 'nineteen'}[m[1]] + ' ' + TENS[int(m[2])], t)   # 1840s
    t = re.sub(r'([\w.]+)/([\w.]+)(?= ratio)', r'\1 to \2', t)
    num = r'(\d[\d.,]*|half|BLANK|minus \d+)'
    keys = '|'.join(sorted(map(re.escape, UNITS), key=len, reverse=True))
    def unit(m):
        u = UNITS[m[2]]
        w = u.split(' ', 1)
        if m[1].strip() == '1' and w[0] in SING: u = ' '.join([SING[w[0]]] + w[1:])
        return f'{m[1]} {u}'
    t = re.sub(num + r'[ \-]?(' + keys + r')(?![\w/])', unit, t)
    t = re.sub(num + r'[ \-]?(' + keys + r')(?![\w])', unit, t)
    t = re.sub(r'(?<![\w/])(' + '|'.join(sorted((re.escape(u) for u in UNITS if '/' in u and len(u) > 3 and u[0] != '/'), key=len, reverse=True)) + r')(?![\w/])', lambda m: UNITS[m[1]], t)
    t = re.sub(r'(\d) (minute|hour|year|day|second)s?-', r'\1 \2 ', t)
    t = re.sub(r'(?<=\w)/min\b', ' per minute', t); t = re.sub(r'(?<=\w)/day\b', ' per day', t); t = re.sub(r'(?<=\w)/h\b', ' per hour', t); t = re.sub(r'(\w)/24 (?:h|hours)\b', r'\1 per 24 hours', t); t = re.sub(r'(?<=\d)/L\b', ' per litre', t)
    t = re.sub(r'\b(\d+)(?:th|st|nd|rd) c\.', lambda m: m[0][:-3] + ' century', t)
    # abbreviations in full
    for a in sorted(ABBR, key=len, reverse=True):
        if a in t and (not lesson or a in LETTERS): t = re.sub(r'(?<![\w-])' + re.escape(a) + r'(?![\w₁]|-[a-z]+-)', ABBR[a], t)
    t = re.sub(r'(?<=[A-Z])(?=[αβγδ])', ' ', t)
    for a, b in GREEK.items(): t = re.sub(a + r'[- ]?(?=\d)', b.strip() + ' ', t); t = re.sub(a + r'-?(?=[A-Za-z])', b.strip() + ' ', t); t = t.replace(a, b)
    t = t.replace('µ', 'micro')
    # roman numerals
    if mod == 'anat3' or sub in ('neu',):
        t = re.sub(r'\bV(?= ?[,.;)]| and | or )', '5', t); t = re.sub(r'(?<=nerve )V\b|(?<=\()V(?=\))', '5', t); t = re.sub(r'(?<=\()X(?=\))|(?<=nerve )X\b|(?<=[,–] )X\b|\bX(?= ?[,.;)]| and )', '10', t); t = re.sub(r'(?<=nerve )I\b|(?<=\()I(?=\))', '1', t)
    t = re.sub(r'(?<![\w-])(IV)(?= (?:fluid|line|access|drug|insulin|antibio|saline|iron|bolus|glucose|contrast|calcium|bicarb|acetyl|steroid|hydrocort|route|N|P))', 'I V', t)
    t = re.sub(r'(?<![\w-])(VIII|VII|III|XII|XI|IX|VI|IV|II)(?![\w])', lambda m: str(ROMAN[m[1]]), t)
    t = re.sub(r'\b(type|class|stage|phase|grade|zone|lead|apo) I\b', r'\1 1', t)
    # slashes and leftovers
    t = re.sub(r'\b(TG|triglycerides)/5', r'\1 divided by 5', t); t = re.sub(r'\band/or\b', 'or', t); t = re.sub(r'(?<=\d)/(?=\d)', ' over ', t)
    t = re.sub(r'\s*/\s*', ' or ' if not re.search(r'\bor\b', t[:0]) else ', ', t)
    t = re.sub(r'\s*·\s*', ', ', t).replace('–', '-').replace('−', ' minus ').replace('[', '').replace(']', '')
    for a, b in US: t = re.sub(a, b, t)
    t = re.sub(r'\(\s*[,;:]?\s*', '(', t); t = re.sub(r'[\s,;:]*\)', ')', t).replace('()', '')   # the voice reads a bracket as an aside
    t = re.sub(r'(?<=\w)-(?=[A-Za-z]{2,})', ' ', t); t = re.sub(r'(?<=\w)-(?=[,. ])', '', t)
    t = re.sub(r'"', '', t); t = re.sub(r'\s+', ' ', t); t = re.sub(r'\s+([.,;:!?])', r'\1', t); t = re.sub(r'([,;:])(?:\s*[,;:])+', r'\1', t); t = re.sub(r',\s*\.', '.', t); t = re.sub(r'(^|[.!?] )[,;:]\s*', r'\1', t)
    t = re.sub(r'\b(\w[\w ]{4,}?)(s?)(?:, \1s?(?=[ .,;:]|$)| \(\1s?\))', r'\1\2', t, flags=re.I)   # "heart rate (HR)" once both are read in full
    t = re.sub(r'(?<![\d.,])(?<!to )(?<!and )\b1 (' + '|'.join(SING1) + r')\b', lambda m: '1 ' + SING1[m[1]], t)
    return t.strip(' ,;')
