"""New titles (chapter name first) and the playlist of each video, in the order of the lessons -> thumbs/pub.json."""
import json
A,P2=" | Anatomy 3"," | Physiology 2"
PL=[("Neuroanatomy"+A,A,[
(33,"Neuroanatomy 1: Introduction and Embryology of the Nervous System"),
(28,"Neuroanatomy 2: The Cerebrum (lobes, areas, basal ganglia, internal capsule)"),
(27,"Neuroanatomy 3: The Diencephalon (thalamus, hypothalamus, pineal gland)"),
(25,"Neuroanatomy 4: The Brainstem (midbrain, pons, medulla)"),
(26,"Neuroanatomy 5: The Cerebellum (lobes, peduncles, nuclei)"),
(29,"Neuroanatomy 6: The Spinal Cord (levels, gray and white matter)"),
(30,"Neuroanatomy 7: Ventricles and Cerebrospinal Fluid (CSF, hydrocephalus)"),
(31,"Neuroanatomy 9: Blood Supply of the CNS (circle of Willis, arteries, sinuses)"),
(24,"Neuroanatomy 10: Descending Tracts (pyramidal and extrapyramidal)"),
(23,"Neuroanatomy 11: Ascending Tracts (touch and pain)"),
(32,"Neuroanatomy 12: The Peripheral Nervous System (cranial nerves, plexuses, reflexes)")]),
("ENT"+A,A,[
(34,"ENT 1: The Thyroid Gland (lobes, recurrent nerve, arteries)"),
(35,"ENT 2: The External Ear (auricle, canal, eardrum)"),
(3,"ENT 3: The Middle Ear (tympanic cavity, ossicles, Eustachian tube)"),
(36,"ENT 4: The Inner Ear (cochlea, vestibule, semicircular canals)"),
(37,"ENT 5 and 6: The Larynx (cartilages, muscles, nerves, voice)"),
(38,"ENT 7: The Pharynx (nasopharynx, oropharynx, swallowing)"),
(39,"ENT 8: The Nasal Cavity (septum, conchae, meatus, nosebleed)")]),
("Maxillofacial"+A,A,[
(52,"Maxillofacial 1: Osteology of the Face (the 14 bones)"),
(51,"Maxillofacial 2, part 1: Muscles of Facial Expression (facial nerve, palsy)"),
(50,"Maxillofacial 2, part 2: Muscles of Mastication and the Jaw Joint (TMJ)"),
(46,"Maxillofacial 3, part 1: Blood Supply of the Face, the External Carotid Artery"),
(53,"Maxillofacial 3, part 2: Blood Supply of the Face, Veins and Lymph"),
(40,"Maxillofacial 4: The Paranasal Sinuses (frontal, ethmoid, maxillary, sphenoid)"),
(41,"Maxillofacial 5, part 1: The Oral Cavity, Mouth and Tongue"),
(42,"Maxillofacial 5, part 2: The Oral Cavity, Palate and Salivary Glands")]),
("The Eye"+A,A,[
(47,"The Eye 1: Osteology of the Orbit (seven bones, optic canal, fissures)"),
(48,"The Eye 2: The Orbital Appendages (eyelids, lacrimal gland, tears)"),
(49,"The Eye 3: Anatomy of the Eyeball I (three coats, lens, retina)"),
(43,"The Eye 4: Anatomy of the Eyeball II (ocular muscles, visual pathway)"),
(44,"The Eye 5: Motor and Sensory Innervation of the Eye (nerves, reflexes)"),
(45,"The Eye 6: Clinical and Applied Anatomy of the Eye (ptosis, glaucoma)")]),
("Renal Physiology"+P2,P2,[
(14,"Renal Physiology 1 and 2: Functions of the Kidney, the Nephron"),
(15,"Renal Physiology 3: Glomerular Filtration"),
(16,"Renal Physiology 4: Regulation of GFR (autoregulation, RAAS)"),
(17,"Renal Physiology 5: Tubular Reabsorption (PCT, loop of Henle)"),
(18,"Renal Physiology 6: Acid-Base Balance")]),
("Bioenergetics"+P2,P2,[
(19,"Bioenergetics 1 and 4: Introduction, and ATP as Energy Source"),
(20,"Bioenergetics 2: Regulation of Energy Metabolism (glycolysis, Krebs, ETC)"),
(21,"Bioenergetics 3: Lipids Metabolism (LDL, HDL, cholesterol)"),
(22,"Bioenergetics 5: Energy Balance (hunger, ghrelin, leptin)")]),
("Neurophysiology"+P2,P2,[
(54,"Neurophysiology 1: The Nervous System (organization, CSF, tracts, receptors)"),
(55,"Neurophysiology 2: The Neuron and the Action Potential"),
(56,"Neurophysiology 3: Synapses, Receptors and Reflexes"),
(57,"Neurophysiology 4: Pain (nociceptors, pathways, analgesia, referred pain)"),
(58,"Neurophysiology 5: Vision (optics, accommodation, retina, visual pathway)"),
(59,"Neurophysiology 6: Hearing (middle ear, cochlea, hair cells, pathway)"),
(2,"Neurophysiology 7: The Vestibular System (balance, semicircular canals)"),
(60,"Neurophysiology 8: Taste and Smell (transduction, nerves, disorders)"),
(61,"Neurophysiology 9: Stress (adrenaline, HPA axis, cortisol)")]),
("Neuromuscular"+P2,P2,[(62,"Neuromuscular Physiology: The Whole Muscle Course + The Myotatic Reflex")]),
("Vital Functions","",[
(7,"Vital Functions A: Neural Function (intracranial pressure)"),
(8,"Vital Functions B: Cardiovascular Function (the four shocks)"),
(9,"Vital Functions C: Respiratory Function (shunt, dead space, blood gases)"),
(6,"Vital Functions E: Digestive Function (liver, mesentery, pancreas)"),
(4,"Vital Functions F: Endocrine System (adrenal, pancreas, thyroid)"),
(5,"Vital Functions G: Renal Function (acute kidney injury)"),
(1,"Vital Functions H: Immune System (innate and adaptive immunity)")]),
("First Aid","",[
(10,"First Aid 1: Protect, Alert, Open the Airway, Choking"),
(11,"First Aid: Bleeding (direct pressure, packing, tourniquet)"),
(12,"First Aid: Cardiac Arrest (CPR and AED)"),
(13,"First Aid: Trauma, Injuries and Burns")])]
o=json.load(open("thumbs/pub.json"));N=0
ALT={1:"The Immune System made simple | Vital Functions",2:"The Vestibular System made simple | Neurophysiology",3:"The Middle Ear made simple | ENT Anatomy"}
for name,suf,v in PL:
    for i,(n,t) in enumerate(v):
        e=o.setdefault(str(n),{}); e.setdefault("old",e.get("t","")); e["t"]=t+suf; e["pl"]=name; e["o"]=N; e.update({"old":ALT[n]} if n in ALT else {}); N+=1
        assert len(e["t"])<=100,(n,len(e["t"]),t)
o={k:v for k,v in o.items()}; json.dump(o,open("thumbs/pub.json","w"),ensure_ascii=False); print(N,sorted(o,key=int)==[str(i) for i in range(1,63)])
