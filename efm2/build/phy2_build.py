"""Physiology 2: Renal + Bioenergetics (Pr Dinh-Xuan, from the renal-bio site + the two guides)
and Neurophysiology + Muscle (Pr Covasa, from the physio2 guide capture norm/phy.json)."""
import json, re, collections
RB = json.load(open('raw/renalbio.json'))
PH = json.load(open('norm/phy.json'))
ABBR = [('MT25', 'Midterm 2025'), ('JUN23', 'Exam Jun 2023'), ('RTB23', 'Resit 2023'), ('RT23', 'Resit 2023'), ('FIN', 'Final (old paper)'),
        ('CLASS 2026', 'Class 2026'), ('PAIN QUIZ', 'Pain class quiz'), ('STRESS QUIZ', 'Stress class quiz'), ('FINAL-SESSION QUIZ', 'Last-session class quiz'),
        ('CLASS QUIZ 2025-26', 'Muscle class quiz 2025-26'), ('QUIZ', 'Last-session class quiz')]
def srcs(s):
    n = None
    m = re.search(r'—\s*(\d+)×', s)
    if m: n = int(m.group(1)); s = s[:m.start()]
    s = re.sub(r'\(old programme\)|· official key|\d+×', '', s)
    out = []
    for part in [p.strip() for p in s.split('·') if p.strip()]:
        for a, b in ABBR:
            if part.startswith(a):
                part = b + part[len(a):]; break
        part = re.sub(r'\s+Q(\d+)', r' · Q\1', part).replace(', Q', ', Q')
        out.append(part.strip())
    return out, n
LET = 'ABCDEFG'
def build(o, a, drop):
    keep = [k for k in range(len(o)) if k not in drop]
    return [o[k] for k in keep], [keep.index(k) for k in a if k in keep]
def adnote(n, dropped):
    if n <= 4: return ''
    return f"The paper had {n} options; {'one is' if dropped == 1 else str(dropped) + ' are'} left out here."
OUT = []
# ---------- Renal & Bioenergetics (renal-bio site) ----------
# idx: (chapter, drop list, ks, extra note)
RBMAP = {
 0: ('R3', [], 'sl', ''), 1: ('R1', [], 'sl', ''), 2: ('R1', [], 'sl', ''),
 3: ('R1', [], 'warn', ''), 4: ('R5b', [], 'sl', ''), 5: ('R1', [], 'sl', ''), 6: ('R3', [], 'sl', ''), 7: ('R1', [], 'sl', ''),
 8: ('B2a', [], 'sl', ''), 9: ('B1', [], 'sl', ''), 10: ('B2a', [], 'sl', ''), 11: ('B1', [], 'sl', ''), 12: ('B2b', [], 'sl', ''),
 13: ('B2a', [], 'off', ''), 14: ('B3', [], 'sl', ''), 15: ('B2b', [], 'sl', ''), 16: ('B1', [], 'sl', ''),
 17: ('R1', [3], 'sl', ''), 18: ('R1', [4], 'warn', ''), 19: ('R1', [4], 'sl', ''), 20: ('R3', [0], 'sl', ''),
 21: ('R3', [], 'sl', ''), 22: ('R5a', [3], 'sl', ''), 23: ('R5a', [2], 'sl', 'A pencil mark on the Resit 2023 scan ticks urea: that is wrong.'),
 24: ('R3', [4], 'sl', ''), 25: ('R5b', [2], 'sl', ''), 26: ('R5b', [2], 'sl', ''), 27: ('R1', [4], 'sl', ''), 28: ('R3', [2], 'sl', ''),
 29: ('RX', [0, 2, 6], 'sl', ''), 30: ('RX', [4], 'sl', ''), 31: ('RX', [2], 'sl', ''), 32: ('RX', [4], 'sl', ''), 33: ('RX', [2], 'sl', ''),
 34: ('RX', [2], 'sl', ''), 35: ('R4b', [], 'sl', ''), 36: ('R4b', [], 'sl', ''),
}
WHY = {  # rewritten explanations where the dropped option was named, or the site text needed context
 17: 'All three can be filtered out of the plasma; red blood cells are too big to cross the filter.',
 18: '⚠ Osmolarity, blood volume/pressure and electrolytes are "blood homeostasis". On the slides, vitamin D and gluconeogenesis belong to general (whole-body) homeostasis, not blood homeostasis. Check with the prof.',
 19: 'PaCO₂ is regulated by the lungs; the kidney regulates osmolarity, electrolytes and pH.',
 20: 'ADH acts on water reabsorption (collecting duct), not on filtration. Glucose, urea and creatinine are small enough to pass the filter.',
 22: 'Glucose is filtered, then entirely reabsorbed with Na⁺ by SGLT. Glucosuria comes from HIGH blood glucose (above the reabsorption limit), not low.',
 24: 'Inulin is filtered and neither reabsorbed nor secreted, so it is used to measure GFR.',
 25: 'ADH (vasopressin) comes from the posterior pituitary and acts through aquaporins in the collecting duct. It is a vasoconstrictor, and it does not act in the PCT.',
 26: 'The right atrium secretes ANP, not ADH (posterior pituitary). ADH is a vasoconstrictor and acts through aquaporins in the collecting duct, not in the PCT.',
 27: 'Albuminuria, glucosuria and haematuria are abnormal; sodium in the urine (natriuria) is normal.',
 29: 'Stones and prostate cancer can bleed into the urine; central diabetes insipidus and gastric cancer do not.',
 31: 'Hypercalcaemia, high uric acid, repeated infections and dehydration all favour stones.',
 33: 'Tobacco is the first risk factor; chemotherapy (cyclophosphamide) too. Not beer, not young age.',
 34: 'All four are true: incontinence is common (not rare), often taboo, and more frequent with age in both sexes.',
}
for i, d in enumerate(RB):
    ch, drop, ks, note = RBMAP[i]
    o, a = build(d['o'], d['a'], drop)
    assert len(o) == 4 and a, (i, o, a)
    s, n = srcs(d['src'])
    sub = 'bio' if ch.startswith('B') else 'ren'
    ad = ' '.join(x for x in [adnote(len(d['o']), len(drop)), note] if x)
    r = dict(id=f'pb{i:02d}' if sub == 'bio' else f'pr{i:02d}', sub=sub, ch=ch, src=s, cat='class' if all(x.startswith('Class') for x in s) else 'exam',
             q=d['s'], o=o, a=a, e=WHY.get(i, d['w']), ks=ks, ad=ad)
    if n: r['n'] = n
    if d['sl']: r['img'] = dict(sls=[dict(p='renal-bio/' + x['img'], cap=x['cap']) for x in d['sl']])
    OUT.append(r)
# ---------- extras from the Renal and Bioenergetics guides ----------
EX = [
 dict(id='pr40', sub='ren', ch='R4b', src=['Resit 2023 · Q9', 'Final (old paper) · Q28, Q10'], n=3, q='Indicate the ONLY substance that does NOT alter blood pressure:',
      o=['Angiotensin II', 'Inulin', 'Aldosterone', 'ADH'], a=[1], e='Inulin is an inert marker used to measure GFR. Angiotensin II, aldosterone and ADH all raise blood pressure.', drop=1),
 dict(id='pr41', sub='ren', ch='R4b', src=['Final (old paper) · Q10'], q='Substances causing high blood pressure:',
      o=['Renin', 'Inulin', 'Angiotensin II', 'Aldosterone'], a=[0, 2, 3], e='Renin → angiotensin II → aldosterone: all raise blood pressure. Inulin has no effect (GFR marker).', drop=1),
 dict(id='pr42', sub='ren', ch='R5a', src=['Resit 2023 · Q8', 'Final (old paper) · Q6, Q27'], n=3, q='Indicate the only WRONG answer regarding glucose filtration and tubular reabsorption:',
      o=['Filtered glucose is entirely reabsorbed in healthy (non-diabetic) patients', "Glucose is normally filtered at Bowman's capsule (small size and weight)",
         'When blood glucose is low, tubular reabsorption is reduced, leading to glucosuria', 'Glucose is co-transported with Na⁺ by SGLT proteins'], a=[2],
      e='Glucosuria comes from HIGH blood glucose, above the reabsorption limit of the SGLT carriers.', drop=1),
 dict(id='pr43', sub='ren', ch='R6', src=['Resit 2023 · Q2', 'Final (old paper) · Q11, Q21'], n=3, q='Indicate the only WRONG answer. The kidneys maintain acid–base balance by:',
      o=['Using carbonic anhydrase to convert CO₂ + H₂O to HCO₃⁻ and H⁺', 'Secreting bicarbonate (HCO₃⁻) from the blood into the urine',
         'Secreting H⁺ from the blood into the urine', 'Reabsorbing HCO₃⁻ from the urine back to the blood'], a=[1],
      e='The kidney reabsorbs HCO₃⁻ and secretes H⁺; it does not secrete bicarbonate into the urine.', drop=1),
 dict(id='pr44', sub='ren', ch='RX', src=['Resit 2023 · Q13', 'Final (old paper) · Q12'], q='Indicate the only WRONG answer about the prostate. It:',
      o=['Controls urine flow', 'Acts as a filter', 'Inhibits erection', 'Produces PSA'], a=[2], ks='warn',
      e='The prostate does not inhibit erection. ⚠ This question is beyond the slides.', drop=1),
 dict(id='pb40', sub='bio', ch='B4', src=['Exam Jun 2023 · Q15'], q='Which of the following causes rigor in skeletal muscle?',
      o=['Lack of action potentials in motor neurons', 'Increase in intracellular Ca²⁺', 'Increase in ATP level', 'Decrease in ATP level'], a=[3],
      e='Without ATP, myosin cannot detach from actin: the cross-bridges stay locked (rigor mortis).', drop=1),
 dict(id='pb41', sub='bio', ch='B4', src=['Resit 2023 · Q20'], q='When a muscle cell is relaxed and ATP is normal, a cross-bridge remains:',
      o=['Bound to actin, low-energy form', 'Bound to actin, high-energy form', 'In the high-energy form with ADP + Pi bound', 'In the high-energy form with ATP bound'], a=[2],
      e='At rest the myosin head is "cocked" (high energy) with ADP + Pi, and not bound to actin because there is no Ca²⁺.', drop=0, ad='Only part of this question was legible on the paper.'),
]
for x in EX:
    drop = x.pop('drop'); extra = x.pop('ad', '')
    x.setdefault('ks', 'sl'); x['cat'] = 'exam'
    x['ad'] = ' '.join(t for t in [adnote(5, 1) if drop else '', extra] if t)
    OUT.append(x)
# ---------- Covasa (neuro + muscle) ----------
# idx: (drop list, added option, ks, cat, note, chapter override)
PM = {
 0: ([], None, 'sl'), 1: ([], None, 'sl'), 2: ([], None, 'sl'), 3: ([], None, 'sl'), 4: ([], None, 'sl'), 5: ([], None, 'sl'), 6: ([], None, 'sl'),
 7: ([], None, 'sl'), 8: ([], None, 'sl'), 9: ([], None, 'sl'), 10: ([4], None, 'off'), 11: ([], 'No AP at either electrode', 'off'), 12: ([], None, 'off'),
 13: ([4, 5], None, 'off'), 14: ([], None, 'sl'), 15: ([], None, 'sl'), 16: ([], None, 'warn'), 17: ([], None, 'sl'),
 18: ([4], None, 'off'), 19: ([3], None, 'off'), 20: ([1], None, 'off'), 21: ([3], None, 'off'),
 22: ([4], None, 'sl'), 23: ([2], None, 'sl'), 24: ([4], None, 'warn'), 25: ([0], None, 'warn'), 26: ([4], None, 'sl'), 27: ([1], None, 'sl'),
 28: ([3], None, 'off'), 29: ([4], None, 'off'), 30: ([2], None, 'off'), 31: ([], None, 'off'), 32: ([], None, 'off'), 33: ([], None, 'off'),
 34: ([], None, 'off'), 35: ([], None, 'off'), 36: ([4], None, 'sl'), 37: ([0], None, 'warn'), 38: ([2], None, 'warn'), 39: ([4], None, 'warn'),
 40: ([2], None, 'warn'), 41: ([0], None, 'warn'),
}
PWHY = {
 0: 'CSF protects the brain (cushion), gives buoyancy, removes waste and carries hormones (summary sec. 5, slide 29).',
 1: 'Acetylcholine is the neurotransmitter of all autonomic ganglia, sympathetic and parasympathetic (slide 33).',
 2: 'Dendrites contain Nissl granules and neurofibrils; they carry impulses TOWARD the cell body, there are usually many, and they do not fire APs (slide 24).',
 3: 'Nissl granules (rough ER) are absent from the axon and the axon hillock (slide 22).',
 4: 'Golgi type I = long axon leaving the CNS (e.g. motor neuron); Golgi type II = short axon inside the CNS (slide 17).',
 5: 'Mechanically gated channels open with stretch or pressure (slide 34).',
 6: 'The axon hillock is the trigger zone where the action potential starts (slide 89).',
 7: 'The rising phase = voltage-gated Na⁺ channels open and Na⁺ flows in (slide 72).',
 8: 'Depolarisation = Na⁺ channels open, Na⁺ enters, the inside becomes less negative. K⁺ leaving the cell is repolarisation.',
 9: 'A graded potential is proportional to the stimulus, decays with distance and is not all-or-none (slide 89).',
 10: 'Fewer Na⁺ channels → less Na⁺ can enter → smaller AP. The key names the mechanism (prof\'s quiz).',
 11: 'Stimulated in the middle of the axon, the AP spreads in both directions, so both electrodes record it.',
 12: 'The AP is regenerated in each branch, so every branch carries a normal AP.',
 13: 'Depolarisation is a positive feedback loop (Na⁺ in → more channels open); repolarisation is a negative feedback loop.',
 14: 'Ca²⁺ entering the presynaptic terminal triggers exocytosis of the vesicles (slide 19).',
 15: 'Ca²⁺ triggers the fusion of synaptic vesicles with the membrane.',
 16: '⚠ Temporal summation = rapid signals from ONE neuron; spatial summation = simultaneous inputs from SEVERAL neurons. Both statements are true on slides 25–27; the paper gave no key. Check with the prof.',
 17: 'Most neurotransmitters are removed by enzymes or taken back up into the presynaptic terminal (slide 35).',
 18: 'TRPV1 opens at about 45 °C (hot); TRPM8 is the cold receptor (slide 11).',
 19: 'Fast (first) pain travels on myelinated Aδ fibres; slow pain on C fibres.',
 20: 'Enkephalin acts at both sides: less Ca²⁺ entry and less transmitter release presynaptically, and hyperpolarisation of the 2nd-order neuron (slide 53).',
 21: 'Second pain = slow, delayed, diffuse, carried by C fibres.',
 22: 'Near vision: the ciliary muscle contracts, the zonular fibres relax, the lens gets rounder and refracts more (Covasa slide 15). Other professor (June 2023), no printed key.',
 23: 'K⁺ enters the hair cells at the tips of the stereocilia (the endolymph is rich in K⁺). Other professor (June 2023), no printed key.',
 24: 'The auditory radiation leaves the medial geniculate body for the cortex, so it is not between the cochlear nuclei and the MGB. ⚠ Other professor, not in Covasa\'s summary.',
 25: '⚠ Proposed: area 6 is a motor area. The vestibular cortical areas (textbook) are 3a, area 7 and the PIVC. Other professor, beyond Covasa\'s slides.',
 26: 'Sweet, umami and bitter use G-protein-coupled receptors; sour and salty use ion channels. So I (sweet GPCR), IV (bitter GPCR) and V (salty channels) are right.',
 27: 'Olfactory transduction: ATP → cAMP → CNG channels (Na⁺, Ca²⁺ in) → Cl⁻ out (slide 20). K⁺ is not part of it.',
 28: 'Acute stress = "fight or flight": the sympathetic system is activated (slide 14).',
 29: 'Hypothalamus → CRH, anterior pituitary → ACTH, adrenal cortex → cortisol (slide 15).',
 30: 'During acute stress, blood is sent away from the gut to the muscles, so GI blood flow falls (slide 16).',
 31: 'Fasciculus (bundle) → muscle fiber (cell) → myofibril (slides 81–82).',
 32: 'A sarcomere is the unit between two Z lines (slides 83–84).',
 33: 'Key highlighted by the prof (slides 77–78). The textbook way to say it: tropomyosin covers the myosin-binding sites on actin until Ca²⁺ binds troponin.',
 34: 'Key highlighted by the prof (slides 79–80): ACh opens ion channels at the end plate → AP → voltage sensors of the T-tubules → Ca²⁺ release.',
 35: 'Any patch of membrane brought to threshold fires an AP, which spreads in both directions (last-session quiz Q8, key printed).',
 36: 'Reversed: graded potentials are for short distances and APs for long distances (N2b). Other professor (June 2023), no printed key.',
 37: '⚠ Proposed: area 1 also receives rapidly adapting inputs (texture, vibration), not only touch. Other professor, not on Covasa\'s slides.',
 38: '⚠ Proposed: the premotor areas project TO the primary motor cortex, they do not receive from it. Other professor, not on Covasa\'s slides.',
 39: '⚠ Proposed: CSF sodium ≈ plasma; glucose, K⁺ and pH are lower in CSF. Other professor, not on Covasa\'s slides.',
 40: '⚠ Proposed: the hand is on the lateral surface of the postcentral gyrus (sensory homunculus); the medial surface is the leg.',
 41: '⚠ Proposed: X (P, midget) ganglion cells have small fields and carry fine detail. Other professor, no printed key.',
}
def psrc(s):
    s = s.replace('MT25', 'Midterm 2025 (Covasa)')
    for a, b in ABBR:
        if s.startswith(a): s = b + s[len(a):]; break
    return re.sub(r'\s+Q(\d+)', r' · Q\1', s)
for i, d in enumerate(PH):
    drop, add, ks = PM[i]
    a0 = [LET.index(k) for k in d['key']]
    o, a = build(d['opts'], a0, drop)
    note = adnote(len(d['opts']), len(drop))
    if add:
        o = o + [add]; note = f"The quiz had {len(d['opts'])} options; D was added here to make 4."
    assert len(o) == 4 and a, (i, o, a)
    ch = d['ch']; sub = 'mus' if ch.startswith('M') else 'neu'
    s = [psrc(x) for x in d['srcs']]
    cat = 'class' if 'quiz' in ' '.join(s).lower() else 'exam'
    if 'JUN23' in ' '.join(d['srcs']): note = (note + ' Other professor (June 2023).').strip()
    OUT.append(dict(id=f'pc{i:02d}', sub=sub, ch=ch, src=s, cat=cat, q=d['stem'].replace(' (the quiz allowed several)', ''), o=o, a=a, e=PWHY[i], ks=ks, ad=note))
json.dump(OUT, open('norm/phy2_final.json', 'w'), ensure_ascii=False, indent=1)
print(len(OUT), collections.Counter(r['sub'] for r in OUT), collections.Counter(r['ks'] for r in OUT), collections.Counter(r['cat'] for r in OUT))
print(collections.Counter(r['ch'] for r in OUT))
for r in OUT[:3] + OUT[37:40]: print(r['src'], r.get('n'), r['ad'])
