"""The pictures of "Describe the picture" (Semiology 1). One entry per picture:
P(id, chapters, kind, source, crop, name, question, say, findings, means, trap)
source: 'PMC number#file' (open-access article, credited in credits.json) or 'sum/img/…' (photo already on the site, from the prof's slides).
crop:   (left, top, right, bottom) in % of the original, None = whole.
findings: (x, y, r, text) in % of the ORIGINAL picture (r = % of its width): ring + number on the picture once the answer is open."""
L = []
def P(id, ch, kind, src, crop, name, q, say, pins, means, trap): L.append(dict(id=id, ch=ch.split(), kind=kind, src=src, crop=crop, name=name, q=q, say=say, pins=pins, means=means, trap=trap))
PH, XR, CT, EC, EN = 'Photo', 'X-ray', 'CT scan', 'ECG', 'Endoscopy'

# ---------------- cardiology
P('arcus', 'car-C1 end-E7', PH, '6786162#0', (0, 0, 100, 49.3), 'Corneal arcus', 'Look at the edge of the cornea, not at the iris.',
  'Close-up of an eye. A grey-white ring runs all around the edge of the cornea. The iris and the pupil are normal.',
  [(80, 25, 6, 'The grey-white ring: lipid deposited at the edge of the cornea.'), (49, 18, 14, 'The iris and the pupil behind it are normal, so vision is normal.')],
  'Lipid deposit. Common and harmless in an old person. Before about 45 to 50 years, check cholesterol: think of familial hypercholesterolaemia.',
  'The ring is on the cornea, in front of the iris. Do not call it a coloured iris. This patient has a rare double ring; the usual arcus is a single one.')
P('xanthelasma', 'car-C1 end-E7 dig-G9', PH, 'sum/img/dig/ja_xanthelasma.jpg', None, 'Xanthelasma', 'Closed eyelids of an adult.',
  'Photo of the two closed eyelids. Several yellow, flat, soft plaques with clear edges lie near the inner corner of the eyes, on both sides.',
  [(29, 27, 7, 'Yellow flat plaque on the upper eyelid, near the nose.'), (78, 28, 7, 'The same on the other side: the lesions are often symmetrical.'), (17, 73, 7, 'A plaque on the lower eyelid too.')],
  'Cholesterol deposit in the skin. Ask for a lipid profile. Seen in hypercholesterolaemia and in long cholestasis.',
  'About half of the patients have normal lipids: the sign asks for a test, it does not prove the disease.')
P('roth', 'car-C1', 'Fundus photo', 'sum/img/car/car-c1-sl2.png', None, 'Roth spots', 'Retina of a patient with fever and a new heart murmur.',
  'Photo of the retina. Two small round red spots, one with a pale centre, lie far from the optic disc. The disc itself has clear edges.',
  [(27, 31, 6, 'Round retinal haemorrhage with a white centre.'), (4, 56, 4, 'A second spot at the edge of the photo.'), (81, 54, 8, 'The optic disc: your landmark. Its edges are sharp, so it is normal.')],
  'With a fever and a murmur, think of infective endocarditis: do blood cultures and an echocardiogram.',
  'Roth spots are rare in endocarditis (about 2 %) and also exist in leukaemia, anaemia and diabetes.')
P('splinter', 'car-C1', PH, '8453381#0', (58, 25, 95, 99), 'Splinter haemorrhages', 'Finger of a patient with a long fever.',
  'Photo of one finger. Thin dark red lines run lengthwise under the nail, near its side. The skin around is normal.',
  [(82.6, 52, 4, 'Thin dark line under the nail, in the direction of the finger, like a splinter of wood.')],
  'Small emboli or vasculitis in the nail bed. With fever and a murmur, think of infective endocarditis.',
  'The most common cause is a small trauma (manual work). Several nails, near the root of the nail, with a fever, is suspicious.')
P('osler', 'car-C1', PH, '8994692#2', None, 'Osler nodes', 'The patient has fever. The lesions hurt when you press.',
  'Photo of a hand held by a gloved examiner. Several purple raised lesions sit on the pulp of the fingers.',
  [(83, 76, 6, 'Purple nodule on the pulp of a finger.'), (42, 88, 10, 'Several lesions on the next fingertip.'), (66, 47, 8, 'More lesions on another finger.')],
  'Immune deposits in small vessels: infective endocarditis until proved otherwise.',
  'Osler = Ouch: painful, on the finger pulps. Janeway lesions are painless, flat, on palms and soles.')
P('janeway', 'car-C1', PH, '8994692#0', (5, 0, 78, 100), 'Janeway lesions', 'Sole of the same kind of patient: fever and an aortic murmur. The lesions do not hurt.',
  'Photo of the sole of the right foot. Many small flat red-purple spots are scattered on the sole, the heel and the big toe. They are not raised.',
  [(56, 67, 7, 'Group of small flat red-purple spots on the sole.'), (34, 33, 6, 'Paler spots under the toes.'), (64, 12, 4, 'One on the side of the big toe.')],
  'Small septic emboli in the skin: infective endocarditis.',
  'Painless and flat, on palms and soles. If it is painful and raised on a fingertip, it is an Osler node.')
P('jvd', 'car-C1 car-C3', PH, 'sum/img/car/car-c1-sl4.png', None, 'Jugular venous distention', 'Neck of a breathless patient, half sitting.',
  'Photo of the right side of the neck. A swollen vertical vein makes a bulge from the clavicle up toward the angle of the jaw. The thin transparent line across the neck is only an oxygen tube.',
  [(53, 52, 7, 'The swollen vein, visible high in the neck.'), (72, 39, 4, 'Oxygen tubing, not a sign.')],
  'The pressure in the right atrium is high: right heart failure, tamponade, tension pneumothorax or obstruction of the superior vena cava.',
  'Head up at 15 to 45°, positive if it stays more than 4 cm above the sternal angle. A vein that is full when lying flat is normal. The vein changes with breathing; the carotid artery beats and does not.')
P('oedema', 'car-C1 car-C3', PH, '6659438#0', None, 'Pitting oedema', 'The doctor has just pressed on the foot with a thumb.',
  'Photo of both feet from the front. They are swollen, the skin is stretched and the relief of the bones and tendons is lost. A dent stays on the back of the foot where the thumb pressed.',
  [(29, 55, 9, 'The dent left by the thumb (it looks a little green here).'), (47, 64, 8, 'Tendons and veins can no longer be seen: the foot is swollen.')],
  'Too much water between the cells. On both legs, soft and painless: think of right heart failure, then kidney (nephrotic syndrome), liver (cirrhosis) and low protein.',
  'This patient had a rare joint disease with oedema (RS3PE). The look is the same: only the rest of the examination gives the cause. One leg only and painful: think of deep vein thrombosis.')
P('cxr-oedema', 'car-C2', XR, '12893235#0', None, 'Cardiogenic pulmonary oedema', 'Chest X-ray of a patient who cannot lie flat.',
  'Frontal chest X-ray. Hazy white opacities spread out from both hila. The heart is large: wider than half of the chest.',
  [(24, 42, 8, 'Hazy opacity near the right hilum: fluid in the alveoli.'), (70, 38, 8, 'The same on the left: the picture is bilateral.'), (62, 72, 19, 'Large heart: cardiothoracic index above 0.5.')],
  'The left heart fails, the pressure goes up in the lung veins and fluid leaks into the alveoli.',
  'Look at both sides. Bilateral and around the hila with a large heart = oedema. One lobe with a fever = pneumonia.')
P('frothy', 'car-C2 res-R1a', PH, '9346198#1', (0, 0, 98, 98), 'Pink frothy sputum', 'What the patient has just coughed up, on a white sheet.',
  'Photo of an expectoration on a sheet. It is liquid, salmon pink, and full of small air bubbles.',
  [(40, 28, 9, 'Many small bubbles: the liquid was mixed with air in the alveoli.'), (17, 30, 9, 'Even pink colour: plasma with a few red cells, not pure blood.')],
  'Acute pulmonary oedema. It is an emergency: sit the patient up and give oxygen.',
  'Do not call it haemoptysis: haemoptysis is red blood. Rusty sputum points to pneumococcal pneumonia. (Here the oedema came after a lung operation, not from the heart.)')
P('ct-liver', 'car-C3 dig-G10', CT, '10039415#0', None, 'Large liver with ascites', 'Abdominal CT. The right side of the patient is on the left of the picture.',
  'Axial CT of the abdomen. The liver is huge: it crosses the midline and fills more than half of the slice, with many darker spots inside. A dark grey layer of fluid lies around the stomach and the spleen.',
  [(28, 45, 16, 'The liver, very large, with many darker nodules.'), (65, 17, 5, 'Dark grey between the organs: ascites.'), (68, 52, 10, 'The spleen, for comparison: one even grey.')],
  'Hepatomegaly with ascites. Here a tumour spread to the liver and damaged the right heart valves, so both the metastases and right heart failure explain it.',
  'In simple right heart failure the liver is large, smooth and tender, without nodules. Many nodules = metastases first.')
P('ecg-st', 'car-C4', EC, '7505381#0', None, 'ST depression: myocardial ischaemia', 'A = before an operation, B = after. Compare V4, V5 and V6.',
  'Two 12-lead ECGs of the same patient. On B, in V4 to V6, the ST segment is below the baseline. On A it is close to the baseline.',
  [(86, 73, 6, 'V5 on B: after the QRS, the line stays below the baseline.'), (86, 91, 6, 'V6 on B: the same.'), (86, 34, 6, 'V6 on A, before: no clear shift.')],
  'Subendocardial ischaemia: the picture of stable angina during pain, unstable angina or NSTEMI. Ask for troponin.',
  'ST down = subendocardium. ST up = the full wall (STEMI, or Prinzmetal spasm). A normal ECG between two attacks does not rule out angina.')
P('ecg-af', 'car-C5', EC, '11918588#0', (0, 47, 100, 99.5), 'Atrial fibrillation', 'Read the long lead II at the bottom: measure the gaps between the QRS.',
  'ECG, 25 mm/s. The QRS are narrow, the distance between them is never the same and there is no P wave before them. The rate is fast, about 150 per minute.',
  [(43, 92, 4, 'A long gap between two QRS …'), (22, 92, 5, '… and short gaps here: the rhythm is irregular without any pattern.'), (71, 84, 5, 'No P wave before the QRS, only a small shaky line.')],
  'Atrial fibrillation with a fast ventricular rate. Think of the clot in the left atrium and of the stroke risk.',
  'Irregular without a pattern + no P wave = AF. Saw-teeth = atrial flutter. A regular fast rhythm is not AF.')
P('ecg-flutter', 'car-C5', EC, '4795732#1', None, 'Atrial flutter', 'One lead II strip. Look at the line between the QRS.',
  'ECG strip in lead II. Between the QRS, the baseline is made of regular waves like the teeth of a saw. There are 2 or 3 waves for each QRS.',
  [(22, 72, 6, 'Three waves for one QRS (3:1 conduction).'), (61, 72, 6, 'Two waves for one QRS (2:1 conduction).'), (37.5, 30, 4, 'The QRS is narrow: the impulse uses the normal pathway.')],
  'One big circuit in the right atrium, about 300 per minute. The AV node lets one wave in 2, 3 or 4 pass.',
  'Regular saw-teeth = flutter. Shaky line and irregular QRS = fibrillation. (The strip comes from a newborn; the shape is the same in adults.)')

# ---------------- respiratory
P('hydatid', 'res-R1a', PH, 'sum/img/res/res-r1a-sl3.png', None, 'Hydatid cyst: vesicles and membranes', 'Material that a patient from the countryside can cough up.',
  'Photo of a specimen. Round vesicles, clear or white, of different sizes, lie next to a folded white membrane.',
  [(58, 35, 18, 'Clear daughter vesicle, full of “rock water” fluid.'), (78, 75, 14, 'Torn white membrane: the “grape skin”.')],
  'Hydatid cyst (Echinococcus granulosus) opened in a bronchus: hydatid vomica. Contact with dogs and sheep.',
  'A purulent vomica (abscess) smells and is yellow-green. The hydatid one is clear and salty, with membranes.')
P('tb-lung', 'res-R1b', XR, '11398842#0', None, 'Old tuberculosis: cavities and a shrunken lung', 'A man treated for tuberculosis in the past now coughs up blood.',
  'Frontal chest X-ray. The left lung is small and white, with black holes at the top. The heart and the mediastinum are pulled to the left. The right lung is clear and larger.',
  [(68, 32, 8, 'Black holes with thick walls: cavities in the left upper lobe.'), (75, 52, 10, 'White streaks: fibrosis and dilated bronchi.'), (25, 45, 14, 'Normal right lung: black, with vessels.')],
  'Fibrocavitary sequelae of tuberculosis with bronchiectasis: a classic cause of haemoptysis.',
  'A white lung that pulls the mediastinum = loss of volume (fibrosis, collapse). A white lung that pushes it = big effusion.')
P('bronchiectasis', 'res-R1b res-R3b', CT, 'sum/img/res/res-r3b-sl3.png', None, 'Bronchiectasis', 'Chest CT, lung window. The right lung is on the left of the picture.',
  'Axial CT of the chest. In the front of the right lung, many round holes with thin walls lie side by side, like a honeycomb. Each is much wider than the vessel next to it.',
  [(30, 26, 12, 'Cluster of dilated bronchi, like cysts.'), (32, 47, 6, 'Ring wider than its artery: the signet ring idea.'), (75, 70, 12, 'Normal lung on the other side: thin vessels, no rings.')],
  'Permanent dilatation of the bronchi. The patient has a cough with abundant sputum every morning, and sometimes haemoptysis.',
  'Compare the bronchus with its artery: wider than the artery = bronchiectasis. Emphysema holes have no wall and no artery beside them.')
P('cyanosis', 'res-R2a car-C1', PH, 'sum/img/res/res-r2a-sl1.png', None, 'Central cyanosis', 'Look at the colour of the lips.',
  'Photo of the lower face. The lips are blue-purple. The skin around the mouth stays pink.',
  [(49, 39, 15, 'Blue-purple lips. Then ask for the tongue: blue too = central.')],
  'More than 5 g/dL of haemoglobin without oxygen in the capillaries. Central = the blood leaves the lungs or the heart badly oxygenated.',
  'Cold blue fingers with a pink tongue = peripheral cyanosis. An anaemic patient can be very hypoxic without being blue.')
P('clubbing', 'res-R2a car-C1', PH, '9908410#0', (0, 0, 100, 30.2), 'Digital clubbing', 'Left: the hands from above. Right: the fingers from the side.',
  'Photos of both hands. The ends of the fingers are swollen like drumsticks. From the side, the nail is curved like a watch glass and the angle between the nail and the skin is lost.',
  [(92, 11, 5, 'Side view: rounded nail, no angle at its root (180° or more).'), (40, 24, 5, 'Bulbous fingertip.'), (11, 23, 5, 'All the fingers, both hands.')],
  'Chronic disease of the lung or the heart: lung cancer, bronchiectasis, fibrosis, cyanotic heart disease, endocarditis. This patient had a nodule in the right lung.',
  'With painful wrists and ankles, think of Pierre Marie hypertrophic osteoarthropathy: look for lung cancer. COPD alone does not give clubbing.')
P('pectus', 'res-R2a', PH, ('6520969#3a', (0, 0, 48, 47.7), '6520969#3b', (0, 0, 48, 48)), None, 'Pectus excavatum', 'Chest of a young man, front and oblique views.',
  'Photos of the chest from the front and from an oblique angle. The lower part of the sternum is sunk inward, like a funnel. The two sides are symmetrical.',
  [(30, 55, 6, 'Hollow at the lower end of the sternum.'), (74, 60, 7, 'The oblique view shows the depth best.')],
  'Funnel chest, a deformity present from childhood. Usually no effect on breathing; severe forms can press on the heart.',
  'Hollow = excavatum. Pushed forward, like the keel of a boat = carinatum. Round, wide from front to back = barrel chest (emphysema).')
P('effusion-small', 'res-R3a', XR, 'sum/img/res/res-r3a-sl1.png', None, 'Right pleural effusion', 'Compare the two bases.',
  'Frontal chest X-ray. The right base is white and even. Its upper edge is curved and climbs toward the armpit. The right diaphragm and the right costophrenic angle are not seen any more.',
  [(20, 63, 9, 'Curved upper edge that climbs outward: the Damoiseau line.'), (25, 78, 9, 'Even white under the line: fluid. The diaphragm is hidden.'), (75, 76, 8, 'Normal left diaphragm: compare.')],
  'Fluid in the pleura. At the bedside: dullness, no fremitus, no breath sounds. Next step: thoracentesis.',
  'The angle fills with about 200 to 300 mL. The line is horizontal only if there is also air (hydropneumothorax).')
P('effusion', 'res-R3a', XR, '7485917#0', None, 'Large right pleural effusion', 'The round metal pieces are ECG electrodes: ignore them.',
  'Frontal chest X-ray. The lower two thirds of the right side are white and even. The upper edge is curved. The right border of the heart and the right diaphragm are lost.',
  [(24, 60, 13, 'Dense, even white opacity without air inside.'), (23, 36, 8, 'Upper limit: above it, the lung is still black.'), (78, 42, 9, 'Left lung: normal.')],
  'Abundant pleural effusion. Tap it to know if it is a transudate or an exudate. Here it was due to a cancer (choriocarcinoma).',
  'Consolidation is also white and dull, but it keeps black air bronchograms and has increased fremitus.')
P('effusion-massive', 'res-R3a', XR, '8053222#0', None, 'Massive right pleural effusion', 'The letter R marks the right side.',
  'Frontal chest X-ray. The whole right side is white and even. No lung and no diaphragm are seen on that side. The heart is pushed to the left.',
  [(30, 55, 18, 'The whole right hemithorax is white.'), (68, 58, 8, 'The heart is pushed to the left, away from the fluid.'), (76, 38, 8, 'The left lung still has air.')],
  'Several litres of fluid. The patient is breathless and needs drainage. In an adult think of cancer (here, breast cancer) and tuberculosis.',
  'White lung: look at the mediastinum. Pushed away = effusion. Pulled toward the white side = complete collapse.')
P('pneumothorax', 'res-R3a', XR, '12143790#1', None, 'Massive left pneumothorax', 'A 14-year-old with sudden chest pain and breathlessness.',
  'Frontal chest X-ray. The left side is completely black, without any lung vessel. The lung is a small stump near the hilum. The heart is pushed into the right side.',
  [(73, 58, 12, 'Black and empty: air, with no vessels.'), (52, 47, 6, 'The collapsed lung, against the hilum.'), (32, 50, 9, 'The heart is on the wrong side: pushed to the right.')],
  'Large pneumothorax with a mediastinal shift. With low blood pressure and full neck veins it is a tension pneumothorax: decompress at once, before any X-ray.',
  'Do not take the heart on the right for dextrocardia. Here the cause was tuberculosis.')
P('pneumothorax-line', 'res-R3a', XR, '8820470#0', None, 'Right pneumothorax, 90 %', 'The authors drew the edge of the lung in blue. Explain what is on each side of the line.',
  'Frontal chest X-ray. On the right, the blue line is the edge of the collapsed lung. Outside it, the space is black and has no vessels. Inside, the lung is small and grey.',
  [(20, 45, 10, 'Outside the line: air in the pleura, no lung markings.'), (39, 63, 9, 'Inside: the lung, small and denser than normal.'), (75, 45, 9, 'Normal left lung: vessels go up to the ribs.')],
  'Spontaneous pneumothorax. At the bedside: increased resonance, no fremitus, no breath sounds.',
  'On a real film nobody draws the line: follow the vessels outward and find where they stop.')
P('hydropneumo', 'res-R3a', XR, '10031588#0', None, 'Hydropneumothorax', 'Film taken standing. Look for a straight line.',
  'Frontal chest X-ray of a child. On the left, a perfectly horizontal line separates black air above from white fluid below. The trachea and the mediastinum are pushed to the right.',
  [(58, 46, 10, 'Straight horizontal level.'), (59, 38, 5, 'Above: air, black.'), (60, 60, 8, 'Below: fluid, white.')],
  'Air and fluid together in the pleura. Here a hydatid cyst opened into the pleura. Other causes: empyema, trauma, a tap that let air in.',
  'Curved line = fluid alone. Horizontal line = fluid + air. A level inside a round wall = abscess or cavity in the lung.')
P('bullae', 'res-R3b res-R3a', XR, '9727579#0', None, 'Giant bullous emphysema', 'Pneumothorax or not? Look for the edge of the lung.',
  'Frontal chest X-ray. The right side is very black and large, with a flat diaphragm. There is no line of a collapsed lung. Very thin curved lines cross the black area. The mediastinum is pushed to the left.',
  [(27, 46, 6, 'Thin lines (red arrows): the walls of the bullae.'), (25, 87, 8, 'Low, flat diaphragm: the lung is overinflated.'), (72, 45, 9, 'The left lung has normal vessels.')],
  'Emphysema with giant bullae: the walls of the alveoli are destroyed and the air is trapped.',
  'It looks like a pneumothorax. A drain here would open the bulla. No pleural line + thin walls inside = bulla; if in doubt, do a CT.')
P('pneumonia', 'res-R3b', XR, '5754342#0', (1, 1, 50.8, 95), 'Lobar pneumonia, right lung', 'Fever, chills and chest pain. R marks the right side.',
  'Frontal chest X-ray. A white opacity fills the middle of the right lung. It has clear limits and stays in the lobes. The right diaphragm is still visible. The mediastinum is not moved.',
  [(17, 51, 5.5, 'Dense opacity with a clear lower limit: it stops at a fissure.'), (18, 31, 4.5, 'Patchy at the top: alveoli not yet all full.'), (17, 73, 4, 'The diaphragm is free: it is not an effusion.')],
  'Consolidation of the right upper and middle lobes. At the bedside: dullness, increased fremitus, crackles, bronchial breathing.',
  'Same dullness as an effusion, but fremitus goes up in consolidation and disappears in effusion.')
P('ct-consolidation', 'res-R3b', CT, '5646314#1', (3, 3, 97, 97), 'Consolidation with air bronchogram', 'Chest CT. The left lung is on the right of the picture.',
  'Axial CT of the chest. The front of the left lung is grey and solid instead of black. Small black dots and tubes remain inside it. The right lung is normal.',
  [(82, 47, 11, 'Solid lung: the alveoli are full of pus.'), (78, 31, 5, 'Black dots and branches: bronchi still full of air = air bronchogram.'), (22, 45, 14, 'Normal lung: black.')],
  'Lobar pneumonia of the lingula, here due to Legionella.',
  'Air bronchogram = the alveoli are full but the bronchi are open. It is not seen in an effusion or when the bronchus is blocked.')
P('cavity', 'res-R3b res-R1a', XR, '5449726#0', (3, 3, 97, 97), 'Cavity in a pneumonia', 'Fever and foul sputum.',
  'Frontal chest X-ray, standing. The right upper lobe is white, with a sharp lower limit. Inside the white zone there is a black hole.',
  [(34, 24, 7, 'Black hole inside the opacity: the dead tissue was coughed out and air took its place.'), (22, 28, 7, 'White right upper lobe: consolidation.'), (24, 37, 6, 'Sharp lower limit: the horizontal fissure.')],
  'Cavitary syndrome. Lung abscess or necrotising pneumonia, tuberculosis (upper lobes) or a cancer that died in its centre.',
  'A hole at the top of the lung: ask for TB tests on the sputum first. An air-fluid level inside means pus.')
P('collapse', 'res-R3b', XR, '9854279#0', None, 'Collapse of the left lower lobe', 'Patient in intensive care. D means right (droit).',
  'Frontal chest X-ray taken in bed, with wires and tubes. The lower half of the left side is white. The left diaphragm is not seen. The mediastinum is not pushed away: it stays on the white side.',
  [(70, 70, 13, 'White left base: the lobe has no air.'), (62, 38, 5, 'The air of the left main bronchus stops here: it is blocked.'), (32, 40, 12, 'Right lung: full of air.')],
  'Atelectasis: a mucus plug blocks the bronchus and the lobe loses its air and its volume. A bronchoscopy removes the plug.',
  'White base: effusion pushes, collapse pulls. No fever and a sudden change of the film in intensive care = think of a plug.')
P('svc-face', 'res-R3c', PH, 'sum/img/res/res-r3c-sl1.png', None, 'Superior vena cava syndrome: the face', 'The patient says that the shirt collar is too tight and that it is worse in the morning.',
  'Photo of a face. It is swollen, above all the eyelids. The skin is dark red.',
  [(26, 55, 11, 'Swollen eyelids.'), (76, 55, 10, 'The same on the other side.'), (50, 82, 15, 'Thick lips and cheeks: the whole face is puffy.')],
  'The superior vena cava is blocked in the mediastinum. First cause: lung cancer. Look for the neck veins and the collateral veins on the chest.',
  'Oedema of the face, neck and arms (“cape”) that does not pit = SVC. Oedema of the legs = right heart, kidney, liver.')
P('svc-veins', 'res-R3c', PH, '4912657#0', None, 'Superior vena cava syndrome: the veins', 'A man with a lung cancer. Follow the arrows.',
  'Photo of the chest, the neck and the arms of a man. The neck is swollen. Dilated veins are visible on the front of the chest, on the arms and on the upper abdomen.',
  [(41, 38, 5, 'Dilated vein on the upper chest.'), (47, 83, 5, 'Collateral vein that goes down on the abdomen.'), (93, 66, 6, 'Dilated veins on the arm.')],
  'The blood of the head and arms cannot reach the heart by the superior vena cava. It goes around, through the veins of the chest wall.',
  'Veins on the chest, blood flowing down = SVC. Veins around the navel = portal hypertension.')
P('horner', 'res-R3c res-R2a', PH, '9527068#0', None, 'Horner syndrome, right side', 'Compare the two eyes.',
  'Photo of the eyes. On the right side of the patient, the upper eyelid is lower and the pupil is smaller. The left eye is normal.',
  [(34, 68, 7, 'Lower eyelid position (ptosis) and small pupil (miosis).'), (75, 68, 7, 'Normal side: open eye, larger pupil.')],
  'Lesion of the cervical sympathetic nerve. In a smoker, think of a cancer of the lung apex (Pancoast-Tobias). Add: sunken eye and no sweat on that side.',
  'Small pupil + small ptosis = Horner. Large pupil + big ptosis = third nerve. (Here it came after a neck catheter.)')
P('mediastinum', 'res-R3c', XR, '6144180#1', None, 'Widened mediastinum', 'Patient with a swollen face and neck.',
  'Frontal chest X-ray. The white band in the middle is too wide, above all at the top. The right diaphragm is too high and the right costophrenic angle is blunt.',
  [(50, 25, 15, 'The upper mediastinum is too wide.'), (24, 70, 10, 'The right diaphragm is high: think of the phrenic nerve.'), (4, 67, 4, 'Blunt right angle: a little pleural fluid.')],
  'A mass in the mediastinum. With a swollen face it presses on the superior vena cava. Next test: CT with contrast.',
  'A film taken lying down or turned also widens the mediastinum. Check the quality of the film first. (Here the cause was a rare fungal infection.)')

# ---------------- endocrinology
P('acro-face', 'end-E1a', PH, '9209982#0', None, 'Acromegaly: the face', 'Old photos of this patient look different.',
  'Photo of a face. The features are large and coarse: prominent forehead, big wide nose, thick lower lip, and a strong jaw that comes forward.',
  [(50, 23, 17, 'Prominent forehead (frontal bossing), thick skin.'), (56, 50, 16, 'Large wide nose.'), (55, 65, 12, 'Thick lower lip.'), (50, 77, 10, 'Strong jaw pushed forward (prognathism).')],
  'Too much growth hormone after the end of growth. Cause: a pituitary adenoma. First test: IGF-1. Proof: GH that does not fall after oral glucose.',
  'The change is slow: compare with old photos, and ask about rings and shoe size. In a child the same excess gives gigantism.')
P('acro-hands', 'end-E1a', PH, '6945669#2', None, 'Acromegaly: the hands', 'The patient can no longer put on the wedding ring.',
  'Photo of the back of both hands. They are broad, with thick, sausage-like fingers. The skin is thick with deep folds.',
  [(26, 25, 9, 'Thick fingers, as wide at the end as at the base.'), (43, 56, 6, 'Broad thumb.'), (75, 65, 13, 'Thick skin, wide hand.')],
  'Acromegaly: growth hormone thickens the soft tissue and the bones of the hands and feet.',
  'Swollen fingers with a dent after pressure = oedema. Swollen painful joints = arthritis. Here everything is thick and nothing pits.')
P('adenoma', 'end-E1a end-E1b', 'MRI', '7478766#0', None, 'Pituitary macroadenoma', 'Brain MRI. A = cut seen from the side (sagittal), B = horizontal cut (axial).',
  'MRI of the brain. On A, a round mass sits in the sella turcica and rises above it, toward the optic chiasm. On B, a bright spot inside the mass shows blood or fluid.',
  [(22, 44, 6, 'The mass, in the sella and above it.'), (75, 48, 4, 'Bright zone inside the adenoma: apoplexy (bleeding or necrosis).')],
  'Macroadenoma = 10 mm or more. This one made growth hormone (acromegaly). It can press on the optic chiasm.',
  'Sudden headache + visual loss + weakness = pituitary apoplexy: hydrocortisone first, and an emergency MRI.')
P('hemianopia', 'end-E1b', 'Visual field', '8483391#2', (3, 34.5, 97, 65), 'Bitemporal hemianopia', 'Left drawing = left eye, right drawing = right eye. Black = not seen.',
  'Visual field test of both eyes. The outer half of each field is black. The inner halves are normal. The limit is the vertical midline.',
  [(18, 50, 9, 'Left eye: the left half, the temporal side, is lost.'), (81, 50, 9, 'Right eye: the right half, also temporal, is lost.'), (36, 50, 9, 'The nasal half is kept.')],
  'The optic chiasm is damaged: the crossing fibres carry the temporal fields. First cause: a pituitary macroadenoma that grows upward.',
  'Both outer sides = chiasm. The same side in both eyes = behind the chiasm. One eye only = in front of it. (This patient had a head trauma.)')
P('goitre', 'end-E2', PH, '4743296#0', None, 'Large multinodular goitre', 'Neck, front and side.',
  'Photos of the neck from the front and from the side. A very large swelling fills the front of the neck. Its surface is irregular, with several lumps.',
  [(24, 45, 10, 'Big swelling in the place of the thyroid.'), (20, 71, 6, 'Lumps of different sizes: multinodular.'), (72, 40, 12, 'From the side: it goes back toward the nape of the neck.')],
  'Goitre = big thyroid. It says nothing about the function: ask for TSH, then an ultrasound. Here a cancer was found in the goitre.',
  'Make the patient swallow: a thyroid mass goes up. Ask about dysphagia, breathing and a hoarse voice (compression). Hard, fast-growing or with nodes = suspect a cancer.')
P('exophthalmos', 'end-E2', PH, 'sum/img/end/end-p11-19.png', (34, 1, 99.5, 99), 'Exophthalmos', 'Look at the white of the eye, above and below the iris.',
  'Photo of the eyes. They are wide open and stare. On the right side of the patient the white of the eye is visible above and below the iris.',
  [(54, 62, 5, 'White visible all around the iris: the eye comes forward and the lid is pulled up.'), (83, 57, 5, 'The other eye is less affected: it can be asymmetrical.')],
  'Graves’ disease: the antibodies (TRAb) also attack the tissue behind the eye. With a goitre and a fast pulse the diagnosis is made at the bedside.',
  'Lid retraction and lid lag exist in every hyperthyroidism. True exophthalmos belongs to Graves’ disease. One eye only: do an MRI or a CT to look for a tumour.')
P('pretibial', 'end-E2', PH, '6265002#0', None, 'Pretibial myxoedema', 'The skin is hard and does not keep a dent.',
  'Photo of both legs. The skin on the front of the legs and around the ankles is thick, swollen, brownish and uneven.',
  [(24, 42, 8, 'Thick, dark, raised skin on the shin.'), (55, 46, 6, 'The same on the other leg: bilateral.'), (59, 70, 6, 'Swollen ankle.')],
  'Graves’ disease (rare). Mucin fills the skin. It usually comes with the eye signs.',
  'The name is a trap: “myxoedema” here goes with HYPERthyroidism of Graves, not with hypothyroidism.')
P('carpopedal', 'end-E3', PH, '10695414#0', None, 'Carpopedal spasm', 'The patient cannot open the hands. The fingers tingle.',
  'Photo of both hands. The wrists are bent, the fingers are straight and pressed together, and the thumb is pulled into the palm. The hands keep this position without the will of the patient.',
  [(36, 57, 6, 'Fingers straight, tight together, bent at their base.'), (40, 63, 5, 'Thumb pulled in.'), (37, 40, 8, 'The other hand has the same posture.')],
  'Tetany: the calcium in the blood is too low. Think of hypoparathyroidism, often after thyroid surgery. Do calcium, phosphate, magnesium, PTH and an ECG (long QT).',
  'Trousseau sign = the same hand, but made by a blood pressure cuff kept 3 minutes above systolic pressure. Hyperventilation can also cause it.')
P('striae', 'end-E4a', PH, '10768544#0', (0, 1, 73, 42.5), 'Purple striae', 'Abdomen of a patient who took steroids for a long time.',
  'Photo of the abdomen. It is large and round. Many wide purple-red bands run on the flank and the side of the abdomen.',
  [(33, 24, 15, 'Wide purple striae, more than 1 cm: the skin is thin and the vessels show through.'), (67, 25, 5, 'The same on the other side.'), (56, 21, 5, 'Round, prominent abdomen: central obesity.')],
  'Cushing syndrome: too much cortisol destroys collagen. Here it comes from steroid drugs, the first cause of all.',
  'White or pink thin striae exist after pregnancy, growth or obesity. Wide and purple = Cushing.')
P('cushing', 'end-E4a end-E1a', PH, '9363514#1', None, 'Cushing: the whole picture', 'Five photos of the same patient. Take them one by one.',
  'Panel of 5 photos. A: round red face. B and C: purple striae on the abdomen. D: a fat pad above the clavicle. E: a fat pad at the back of the neck.',
  [(15, 24, 6, 'A. Red, round face (facial plethora).'), (82, 25, 10, 'C. Purple striae on the abdomen.'), (17, 74, 6, 'D. Fat above the clavicle.'), (47, 81, 6, 'E. Dorsal fat pad, the “buffalo hump”.')],
  'Cushing syndrome. Here a pituitary tumour that makes ACTH: Cushing disease. First prove it (urinary free cortisol, midnight cortisol, 1 mg dexamethasone test), then look for the cause.',
  'Obesity also gives a round face and striae. What points to Cushing: thin skin, bruises, weak thighs, wide purple striae.')
P('addison-palm', 'end-E4b', PH, '7970155#0', None, 'Dark palm creases', 'Tired patient, weight loss, low blood pressure.',
  'Photo of the palm of the hand. The creases of the palm and of the fingers are dark brown, darker than the skin around.',
  [(57, 51, 9, 'Dark brown main crease of the palm.'), (65, 63, 6, 'The small creases are dark too.'), (36, 30, 4, 'And the creases of the fingers.')],
  'Addison disease (primary adrenal insufficiency). The ACTH is very high and stimulates the melanocytes.',
  'No dark skin in secondary insufficiency (pituitary), because the ACTH is low. On dark skin, compare with the family and look at the gums and scars.')
P('addison-mouth', 'end-E4b', PH, '3636818#1', None, 'Pigmentation of the palate', 'Same disease as the dark palm creases.',
  'Photo of the mouth, wide open. The palate and the gums behind the upper teeth have dark blue-grey patches.',
  [(42, 48, 14, 'Blue-grey patches on the hard palate.'), (62, 30, 7, 'The gum behind the teeth is dark too.')],
  'Pigmentation of the mucosa: with fatigue and low blood pressure, it points to Addison disease. Check cortisol and ACTH at 8 a.m., sodium (low) and potassium (high).',
  'Some people have dark gums from birth. What counts is a change, and patches inside the cheeks and on the palate.')
P('phaeo', 'end-E4b', CT, '7671731#0', None, 'Right adrenal mass: phaeochromocytoma', 'Headache, sweating, palpitations and high blood pressure in attacks.',
  'Coronal CT of the abdomen with contrast. A round mass of about 4 cm sits above the right kidney, under the liver. Its centre is darker. The two kidneys are bright.',
  [(41, 38, 7, 'Round mass in the place of the right adrenal gland.'), (35, 70, 9, 'Right kidney, just below.'), (25, 30, 9, 'Liver, just beside it.')],
  'Phaeochromocytoma. Measure metanephrines in blood or in the 24 h urine first; the imaging comes after.',
  'Never biopsy or operate before alpha-blockers: the mass can release catecholamines and cause a crisis. Never give a beta-blocker first.')
P('gynaecomastia', 'end-E5', PH, '4544141#0', None, 'Gynaecomastia', 'Chest of a man who takes a drug for blood pressure.',
  'Photo of the chest of an adult man, seen from the side. Both breasts are larger than normal. The skin and the nipples look normal.',
  [(48, 52, 15, 'Enlarged breast.'), (86, 42, 6, 'The other side too: bilateral.')],
  'Too much oestrogen for the amount of androgen. Causes: hypogonadism (Klinefelter), cirrhosis, drugs (spironolactone, here nebivolol), hyperthyroidism, testicular tumour.',
  'Pinch between two fingers: a firm disc under the nipple = gland, true gynaecomastia. Soft fat only = false one. A hard lump on one side = think of cancer.')
P('acanthosis', 'end-E6a end-E5', PH, '3673379#3', None, 'Acanthosis nigricans', 'Back of the neck. The skin feels like velvet.',
  'Photo of the back of the neck and the upper back. The skin is dark brown, thick, with many fine folds, like velvet.',
  [(63, 45, 12, 'Dark, thick skin with parallel folds.'), (57, 82, 18, 'It goes down on the upper back.')],
  'In an obese or young person: insulin resistance (type 2 diabetes, PCOS). Check glucose.',
  'It is not dirt: it does not wash off. When it starts fast in a thin adult, look for a cancer. That was the case here (ovary); the skin looks the same.')
P('necrobiosis', 'end-E6b', PH, '6439504#0', None, 'Necrobiosis lipoidica', 'Legs of a diabetic patient. No pain.',
  'Photo of both legs. On each shin there is an oval plaque, red-brown with a yellowish centre and clear edges.',
  [(51, 28, 6, 'Oval plaque with a clear border.'), (32, 61, 8, 'A larger one on the other leg.')],
  'Rare skin sign linked with diabetes, on the front of the legs. It can ulcerate.',
  'Do not confuse it with diabetic dermopathy: small brown scars on the shins, much more common.')
P('charcot', 'end-E6b', 'Photo and X-ray', '6727523#0', None, 'Charcot foot', 'Diabetic patient. The feet are swollen and warm, but there is almost no pain.',
  'Photos and X-rays of both feet. The ankles are very swollen, without a wound. On the X-rays the bones of the back of the foot are eroded and small free fragments are visible.',
  [(11, 21, 6, 'Swollen ankle, no wound.'), (27, 69, 5, 'Erosion of the top of the calcaneus.'), (56, 80, 5, 'Erosion of the outer side of the talus.')],
  'The nerves are lost: the patient does not feel small fractures, keeps walking and the joints are destroyed. Treatment: no weight on the foot, in a cast.',
  'A hot swollen foot in a diabetic: infection, thrombosis, gout or Charcot. No pain and no wound = think of Charcot.')
P('foot-ulcer', 'end-E6b', PH, 'sum/img/end/end-p29-56.png', None, 'Infected diabetic foot ulcer', 'The patient saw it by chance, by looking at the sock.',
  'Photo of the sole of a foot. There is a deep wound between the toes and the front of the sole, with yellow dead tissue and blood. The skin around it is red and swollen.',
  [(30, 42, 7, 'Deep open wound.'), (47, 68, 13, 'Dead tissue and bleeding edge.'), (65, 26, 9, 'Red, swollen skin around: infection.')],
  'Neuropathy (no pain) + poor blood supply + infection. Feel the pulses, do the monofilament test, probe to bone, X-ray.',
  'No pain is not a good sign: it shows the neuropathy. Warm foot with pulses = neuropathic. Cold foot without pulses = arterial.')
P('fundus-dr', 'end-E6b', 'Fundus photo', '5659045#0', None, 'Non-proliferative diabetic retinopathy', 'The labels are printed on this one: explain what each lesion is made of.',
  'Photo of the retina. There are small red dots, dark red blots and yellow shiny deposits near the macula. No new vessels are seen.',
  [(68, 82.5, 4, 'Microaneurysm: the first sign, a small bulge of a capillary.'), (21, 45, 6, 'Haemorrhage: a broken capillary.'), (37, 46, 6, 'Hard exudates: lipid that leaked, near the macula.')],
  'Diabetic retinopathy before new vessels. Every diabetic needs a fundus check each year: from the diagnosis in type 2, after 5 years in type 1.',
  'New vessels = proliferative stage, with a risk of vitreous bleeding and retinal detachment. The patient can see well until late.')
P('eruptive', 'end-E7', PH, '6735292#1', None, 'Eruptive xanthomas', 'They came in a few weeks. The blood sample looked like milk.',
  'Photo of the front of the thighs and knees. Many small yellow-red bumps, a few millimetres wide, are grouped on the skin.',
  [(29, 30, 9, 'Crop of small yellow-red papules.'), (76, 44, 7, 'The same on the other leg, on the extensor side.')],
  'Very high triglycerides (often above 10 g/L). Danger: acute pancreatitis. Look for uncontrolled diabetes, as here, and alcohol.',
  'Eruptive = triglycerides. Tendon xanthomas, xanthelasma and arcus = cholesterol.')
P('xanthoma-tendon', 'end-E7', PH, '8686515#0', None, 'Tuberous and tendon xanthomas', 'Hands, elbow, feet and knee of the same man.',
  'Panel of 5 photos. Large firm lumps lie on the extensor side of the hands, the elbow, the feet and the knee. The skin over them is almost normal.',
  [(8, 21, 6, 'Lumps over the joints of the hand.'), (8, 78, 5, 'On the elbow.'), (54, 72, 6, 'On the top of the foot.'), (93, 20, 6, 'On the knee.')],
  'Cholesterol in the tendons and under the skin: familial hypercholesterolaemia. Check LDL, the family and the coronary arteries.',
  'Gouty tophi sit in the same places. Uric acid, white chalky content and painful attacks point to gout.')
P('achilles', 'end-E7', PH, '8360742#0', (0, 0, 49.4, 99), 'Achilles tendon xanthoma', 'Heels of a teenager. The parents have high cholesterol.',
  'Photo of both heels. The Achilles tendon is thick and makes a bulge on both sides. The skin is normal.',
  [(12, 54, 5, 'Thick Achilles tendon.'), (29, 54, 5, 'The same on the other side.')],
  'Tendon xanthoma: almost diagnostic of familial hypercholesterolaemia (LDL receptor).',
  'Pinch the tendon and compare: it should be thin and even. A painful swelling after sport is a tendinitis.')
P('tophi', 'end-E7', PH, '8418873#1', None, 'Gouty tophi', 'Man with painful joint attacks for years.',
  'Photo of both feet. A big, round, shiny red-brown mass sits on the joint of the big toe. A second swelling lies around the outer ankle of the other foot.',
  [(29, 45, 12, 'Big tophus on the first metatarsophalangeal joint.'), (80, 62, 12, 'Another one on the outer ankle.')],
  'Chronic gout: deposits of urate crystals after years of high uric acid.',
  'An acute attack is red, hot and very painful for a few days, with no permanent mass. Hot joint + fever: tap it to rule out septic arthritis.')
P('tophus-mtp', 'end-E7', PH, '9528853#2', None, 'Tophus of the big toe joint', 'Which joint is it? Say it exactly.',
  'Photo of the left foot from above. The inner side of the joint at the base of the big toe is swollen, with a smooth lump. The other toes are normal.',
  [(45, 26, 7, 'Lump on the first metatarsophalangeal joint, the favourite joint of gout.')],
  'Gout. Podagra is the name of the attack in this joint. The proof is the needle-shaped urate crystals in the joint fluid.',
  'Hallux valgus also makes a bump here, but the big toe turns toward the others. Uric acid can be normal during an attack.')

# ---------------- digestive
P('aphthous', 'dig-G1', PH, 'sum/img/dig/ex_aphthous.jpg', None, 'Aphthous ulcer', 'The patient pulls the lower lip. It burns when eating.',
  'Photo of the inner side of the lower lip. There is one small round ulcer with a white-yellow base and a red halo.',
  [(50.5, 44, 4, 'Round ulcer: pale base, red ring around it.')],
  'Often harmless. When they come back often and with diarrhoea, think of Crohn disease, coeliac disease or Behçet disease.',
  'An ulcer that lasts more than 3 weeks and is hard = biopsy: it can be a cancer.')
P('candida', 'dig-G1', PH, 'sum/img/dig/ex_candida.jpg', None, 'Oral candidiasis', 'What will you do with a spatula?',
  'Photo of the tongue. A white coating covers its centre. The edges stay pink and dotted.',
  [(47, 48, 13, 'White coating on the tongue.'), (58, 72, 6, 'The edge: normal papillae.')],
  'Fungal infection (Candida). Look for antibiotics, inhaled or oral steroids, diabetes, HIV.',
  'Candida can be scraped off with a spatula and leaves a red base. Leukoplakia cannot be scraped off.')
P('glossitis', 'dig-G1', PH, 'sum/img/dig/ex_glossitis.jpg', None, 'Atrophic glossitis', 'Pale, tired patient with tingling feet.',
  'Photo of the tongue. It is red, smooth and shiny. The small bumps (papillae) are gone.',
  [(50, 45, 18, 'Smooth red surface without papillae.')],
  'Lack of vitamin B12, folate or iron. With tingling feet, think of B12 (Biermer disease, stomach surgery).',
  'Do not call it an infection because it is red: there is no coating and no pus.')
P('caput', 'dig-G1 dig-G11', PH, '7191313#0', None, 'Caput medusae: collateral veins', 'Patient lying down, seen from the front.',
  'Photo of the abdomen. Very large, twisted veins stand out under the skin, on the flanks and around the navel.',
  [(25, 27, 12, 'Big twisted vein under the ribs.'), (51, 57, 6, 'The navel: the veins go out from around it.'), (75, 45, 10, 'The same on the other flank.')],
  'Portal hypertension: the portal blood goes back to the heart through the veins of the skin. First cause: cirrhosis.',
  'Test the flow with two fingers. Away from the navel = portal hypertension. Upward everywhere = inferior vena cava blocked.')
P('hernia', 'dig-G2', 'Barium X-ray', '9348512#1', None, 'Hiatal hernia', 'The labels are printed on this one: say what has moved and why acid goes up.',
  'Barium swallow. The white column is the oesophagus. Below it, a pouch of stomach lies above the narrow point made by the diaphragm. The rest of the stomach is below.',
  [(53, 61, 6, 'Pouch of stomach in the chest, above the diaphragm.'), (54, 71, 4, 'Narrow point: the hole of the diaphragm.'), (84, 78, 11, 'The rest of the stomach, at its normal place.')],
  'Sliding hiatal hernia: the junction between oesophagus and stomach is in the chest, so the diaphragm no longer helps the sphincter.',
  'A hernia is not a disease by itself: many people have one without reflux, and reflux exists without a hernia.')
P('achalasia', 'dig-G3', 'Barium X-ray', '7176328#3', None, 'Achalasia: the bird’s beak', 'Dysphagia for solids and liquids from the start.',
  'Barium swallow. The lower oesophagus is very wide and full of white liquid with a flat top. It ends in a smooth narrow tip. Nothing goes into the stomach.',
  [(58, 50, 13, 'Wide oesophagus: the barium stays.'), (80, 74, 6, 'Smooth narrow end: the “bird’s beak”.'), (67, 41, 4.5, 'Flat top: the liquid does not go down.')],
  'The lower sphincter does not relax and the oesophagus has no more waves. The proof is manometry.',
  'Do an endoscopy first to rule out a cancer of the cardia, which can look the same. An irregular, short narrowing = cancer.')
P('ulcer', 'dig-G5 dig-G4', EN, '10108895#0', None, 'Gastric ulcer, clean base', 'Upper endoscopy after a black stool.',
  'Endoscopic view of the stomach. There is a round loss of tissue with clear edges and a white, clean base. No blood, no clot, no vessel.',
  [(43, 67, 11, 'Ulcer: white clean base, slightly raised edges.'), (72, 78, 9, 'The mucosa around it.')],
  'Forrest III: low risk of a new bleed. Look for Helicobacter pylori and NSAIDs (here, methotrexate).',
  'Always biopsy the edges of a gastric ulcer: it can hide a cancer. A duodenal ulcer almost never does.')
P('mallory', 'dig-G4 dig-G5', EN, 'sum/img/dig/nv_mw.jpg', None, 'Mallory-Weiss tear', 'The patient vomited many times, then saw red blood.',
  'Endoscopic view near the cardia. A long thin red line crosses the mucosa. The mucosa around it has small red dots.',
  [(35, 29, 9, 'The tear: long, thin, red, only in the mucosa.'), (84, 61, 8, 'The dark hole is the way down, not a lesion.')],
  'Tear of the mucosa at the junction of oesophagus and stomach after efforts of vomiting. Most stop bleeding alone.',
  'First vomits without blood, then blood = Mallory-Weiss. Violent chest pain and air under the skin = full rupture (Boerhaave), an emergency.')
P('polyp', 'dig-G7 dig-G8', EN, 'sum/img/dig/dy_polyp.jpg', None, 'Colorectal polyp', 'Colonoscopy.',
  'Endoscopic view of the colon. A round, smooth mass, like a cherry, bulges into the lumen. The mucosa around it is normal.',
  [(62, 45, 20, 'Round polyp with a regular surface.'), (15, 40, 8, 'Normal mucosa.')],
  'Often an adenoma, a benign lesion that can turn into a cancer. It is removed and sent to pathology.',
  'You cannot say benign or malignant by eye. Large size, villous type and high-grade dysplasia increase the risk.')
P('colon-cancer', 'dig-G7 dig-G8', EN, 'sum/img/dig/dy_cancer.jpg', None, 'Colorectal cancer', 'Colonoscopy in a 65-year-old whose bowel habit has changed.',
  'Endoscopic view of the colon. An irregular mass with an ulcer in its centre grows on one side of the wall and narrows the lumen.',
  [(38, 20, 15, 'Irregular mass, raised edges.'), (50, 28, 8, 'Dirty white-green zone: ulcer.'), (70, 38, 8, 'The lumen is narrower.')],
  'Cancer until the biopsy answers. Rectal bleeding, a recent change of bowel habit or weight loss after 50 = colonoscopy.',
  'Never stop at “it is only haemorrhoids” in an adult who bleeds: both can exist together.')
P('fissure', 'dig-G8', PH, 'sum/img/dig/co_fissure.jpg', None, 'Anal fissure', 'Violent pain during and after each stool.',
  'Close-up of the anal margin. There is a small, narrow, oval tear, red at its edges, in the line of the folds.',
  [(49, 72, 8, 'The tear: narrow, along a fold.')],
  'The pain makes the patient avoid going to the toilet, and the constipation gets worse: a vicious circle.',
  'Usually on the posterior midline. A fissure on the side, or painless: think of Crohn disease, TB, syphilis or cancer.')
P('fistula', 'dig-G8', PH, 'sum/img/dig/co_fistula.jpg', None, 'Anal fistula', 'The patient finds pus on the underwear.',
  'Close-up of the anal margin. Beside the anus there is a small raised red opening, at a distance from the anal canal.',
  [(20, 64, 10, 'External opening, red, where the pus comes out.'), (62, 42, 9, 'The anus.')],
  'A tunnel between the anal canal and the skin, often after an abscess. Several or complex fistulas: think of Crohn disease.',
  'Fissure = a tear, pain at each stool. Fistula = a hole beside the anus, pus.')
P('haemorrhoid', 'dig-G8', PH, 'sum/img/dig/co_haem.jpg', None, 'External haemorrhoid', 'Sudden painful lump after straining.',
  'Close-up of the anal margin. A round, tense, bluish lump covered with skin comes out at the edge of the anus.',
  [(60, 55, 22, 'Bluish tense lump: a dilated vein, probably with a clot.')],
  'Haemorrhoids are helped by constipation, straining and pregnancy. Bright red blood on the paper at the end of the stool.',
  'Haemorrhoids do not explain a black stool, anaemia or weight loss: do a rectal examination and a colonoscopy.')
P('jaundice', 'dig-G9', PH, 'sum/img/dig/ja_eyelid.jpg', None, 'Jaundice: yellow sclera', 'The examiner pulls the lower lid, in daylight.',
  'Close-up of an eye. The white of the eye is yellow. The conjunctiva of the lower lid is pink.',
  [(45, 52, 11, 'Yellow sclera.'), (47, 68, 5, 'Pink conjunctiva of the lid: no marked anaemia.')],
  'Total bilirubin is above about 35 µmol/L. Then ask for the colour of urine and stools to sort the causes.',
  'Too many carrots (carotene) make the palms yellow but never the sclera.')
P('xanthoma-palm', 'dig-G9', PH, 'sum/img/dig/ja_xanthoma.jpg', None, 'Xanthomas of the palm creases', 'Patient who has been itching for months.',
  'Photo of the two palms. Yellow flat lines and bumps follow the creases of the fingers.',
  [(62, 60, 5, 'Yellow deposit in the finger creases.'), (83, 70, 5, 'The same on the next finger.')],
  'Cholesterol deposit due to long cholestasis (for example primary biliary cholangitis). It goes with itching, dark urine and pale stools.',
  'Compare with the dark creases of Addison disease: here the creases are yellow and raised.')
P('ascites', 'dig-G11 dig-G1', PH, 'sum/img/dig/as_belly.jpg', None, 'Tense ascites', 'Patient lying down.',
  'Photo of the abdomen. It is very large and tight. The navel is pushed out. Wide twisted veins are visible under the skin.',
  [(66, 51, 10, 'The navel is pushed out: the pressure inside is high.'), (20, 55, 13, 'The flank is full and bulges.'), (48, 38, 6, 'Dilated collateral vein: portal hypertension.')],
  'Grade 3 ascites. Dull flanks, shifting dullness, fluid wave. First cause: cirrhosis. Always do a tap.',
  'Big abdomen: fat (navel sunk), gas (resonant), fluid (dull flanks), pregnancy or cyst (dull in the centre, clear on the flanks).')
P('ct-ascites', 'dig-G11', CT, '2729906#0', None, 'Massive ascites on CT', 'Where is the fluid? The right side of the patient is on the left.',
  'Axial CT of the abdomen. A wide dark grey band of fluid surrounds the liver and the bowel, on both sides. The liver is normal in size, with a smooth surface.',
  [(12, 42, 7, 'Fluid between the liver and the wall: the liver no longer touches it.'), (24, 68, 11, 'Liver: normal size, smooth edge.'), (86, 62, 7, 'Fluid on the left side too.')],
  'Massive ascites. With a normal liver, think beyond cirrhosis: heart, peritoneum (cancer, TB), kidney. Here it was a severe hypothyroidism, a rare cause.',
  'In cirrhosis the liver is small with a bumpy surface and the spleen is big. Here both are normal: the fluid analysis (SAAG, protein, cells) decides.')

# signs that the prof's slides of that chapter do not mention: tagged BEYOND THE SLIDES on the site
BEYOND = {'pretibial': ['end-E2'], 'necrobiosis': ['end-E6b'], 'acanthosis': ['end-E6a'], 'arcus': ['car-C1']}

# used only inside a summary
EXTRA = {'jvp45': '6250701#2'}
