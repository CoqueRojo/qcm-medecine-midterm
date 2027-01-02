"""The picture of each chapter (img/ch/<module>-<part>-<chapter>.webp for the title of its course, .s.webp for the small cards), printed in the same blue
as the titles. A drawing on white paper is turned into its negative: light lines on night blue, like a film on a light box.
Usage: python3 chapters.py <folder with the extra sources> [chapter keys]. Sources: the pictures already on the site, and the free files of make.py."""
import sys, os
from PIL import Image, ImageOps
import numpy as np
X = sys.argv[1]; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); OUT = os.path.join(R, 'img', 'ch')
CUT = (.52, .02, 1, .8)   # the drawing of a video picture, without its title
# key: source [, (left, top, right, bottom)] [, 'i' negative | 'n' as it is]. c: = clips, p: = pics, x: = the extra folder, else sum/img
P = {
 'anat3-ent': {'E1': ('ent/th_migration.jpg', (.35, .3, .75, .95)), 'E2': ('c:anat3-ent-E2', (.52, 0, 1, .95)), 'E3': ('c:anat3-ent-E3', (.5, 0, 1, .55)), 'E4': ('c:anat3-ent-E4',), 'E5': ('c:anat3-ent-E5',), 'E6': ('ent/la_actions.jpg', (0, .5, .5, 1)), 'E7': ('c:anat3-ent-E7',), 'E8': ('ent/na_sinus.jpg', (.12, .1, .4, .8))},
 'anat3-mx': {'F1': ('mx/f1_bones.jpg', (0, .1, .75, .8)), 'F2a': ('mx/f2_ooc.jpg', (.15, 0, .75, 1)), 'F2b': ('c:anat3-mx-F2b', (.56, .02, 1, .76)), 'F3a': ('c:anat3-mx-F3a', (.56, .02, 1, .76)), 'F3b': ('c:anat3-mx-F3b', (.56, .02, 1, .76)), 'F4': ('c:anat3-mx-F4', (.56, .02, 1, .76)), 'F5a': ('c:anat3-mx-F5a', (.56, .02, 1, .76)), 'F5b': ('c:anat3-mx-F5b', (.56, .02, 1, .76)),
   'O1': ('c:anat3-mx-O1', (.56, .02, 1, .76)), 'O2': ('c:anat3-mx-O2', (.56, .02, 1, .76)), 'O3': ('c:anat3-mx-O3', (.56, .02, 1, .76)), 'O4': ('mx/o4_muscle.jpg',), 'O5': ('c:anat3-mx-O5', (.56, .02, 1, .76)), 'O6': ('c:anat3-mx-O6', (.56, .02, 1, .72))},
 'anat3-neuro': {'N1': ('c:anat3-neuro-N1', (.58, .02, 1, .78)), 'N2a': ('c:anat3-neuro-N2',), 'N2b': ('x:m_sag.png',), 'N2c': ('x:m_cor.png',), 'N3': ('c:anat3-neuro-N3',), 'N4': ('c:anat3-neuro-N4',), 'N5': ('neuro/b_sup.jpg', (.17, .2, .83, .82), 'i'), 'N6': ('neuro/m_section.jpg', (.2, .2, .8, .8)), 'N7': ('c:anat3-neuro-N7',),
   'N9': ('c:anat3-neuro-N9',), 'N10a': ('c:anat3-neuro-N10', (.52, 0, 1, .6)), 'N10b': ('c:anat3-neuro-N10', (.52, .35, 1, 1)), 'N11': ('c:anat3-neuro-N11',), 'N12': ('c:anat3-neuro-N12', (.6, .3, .85, .75))},
 'bioc-bc': {'C1': ('c:bioc-bc-C1',), 'C2': ('bc/bc-p9-10.png', (.25, .05, .62, .85)), 'C3': ('p:phaeo',), 'C4': ('c:bioc-bc-C4',), 'C5a': ('c:bioc-bc-C5', (.58, .05, 1, .75)), 'C5b': ('bc/bc-p25-39c.png', (.5, .05, .75, .8)), 'C6': ('p:arcus',), 'C7': ('p:ct-liver',), 'C8': ('x:m_kid.png',), 'C9': ('bc/bc-p42-77.png',), 'C10': ('p:ecg-st',), 'C11': ('c:bioc-bc-C11', (.6, .05, 1, .75)), 'C12': ('x:m_cel.png',), 'C13': ('c:bioc-bc-C13',), 'C14': ('bc/bc-p62-124.png', (0, 0, 1, 1), 'i')},
 'hist-art': {'A0': ('x:a/a-002.png',), 'A1': ('x:a/a-003.png', (.1, .15, 1, .95), 'n', 1.7), 'A2': ('x:a/a-002.png', (.3, .25, .9, .8)), 'A3': ('x:a/a-002.png', (0, .5, .5, 1)), 'A4': ('x:a/a-006.png', (.3, 0, 1, 1), 'n', 1.4)},
 'hist-his': {'H0': ('x:h/h-002.png',), 'H1': ('x:h/h-009.png',), 'H2': ('x:h/h-012.png', (0, 0, 1, 1), 'i'), 'H3': ('x:h/h-020.png',), 'H4': ('x:h/h-024.png',), 'H5': ('x:h/h-028.png', (0, .1, 1, .75)), 'H6': ('x:h/h-034.png',), 'H7': ('x:h/h-038.png',)},
 'phy2-bio': {'B1': ('c:phy2-bio-B1',), 'B2a': ('c:phy2-bio-B2',), 'B2b': ('x:m_cel.png',), 'B3': ('c:phy2-bio-B3',), 'B4': ('x:h/h-036.png', (0, .1, .6, 1)), 'B5a': ('phy2/bio-p14-15.png',), 'B5b': ('c:phy2-bio-B5',)},
 'phy2-mus': {'M1': ('mus/m_fiber.jpg', (.1, .4, .9, 1)), 'M2': ('mus/m_actmyo.jpg', (.3, .72, 1, 1)), 'M3': ('c:phy2-neu-N3',), 'M4': ('c:phy2-mus-M1',), 'M5': ('x:h/h-036.png', (.45, .1, 1, 1)), 'M6': ('mus/m_dys.jpg', (.2, .15, .8, .75)), 'M7': ('c:phy2-mus-M1', (.52, .1, 1, .7))},
 'phy2-neu': {'N1a': ('c:phy2-neu-N1', (.6, .05, .9, .6)), 'N1b': ('neu/n1_skin.jpg', (.25, .12, .75, .75)), 'N2a': ('neu/n2_neuron.jpg', (0, 0, .9, .78)), 'N2b': ('c:phy2-neu-N2',), 'N3a': ('c:phy2-neu-N3',), 'N3b': ('neu/n3_conv.jpg',), 'N4': ('c:phy2-neu-N4',), 'N5': ('neu/v_path.jpg',), 'N6': ('c:phy2-neu-N6',), 'N7': ('c:phy2-neu-N7',), 'N8': ('c:phy2-neu-N8', (.52, 0, 1, .7)), 'N9': ('c:phy2-neu-N9',)},
 'phy2-ren': {'R1': ('c:phy2-ren-R1', (.42, .1, 1, .8)), 'R2': ('c:phy2-ren-R1', (.42, .1, .78, .6)), 'R3': ('c:phy2-ren-R3', (.3, 0, 1, .62)), 'R4a': ('c:phy2-ren-R4', (.4, .22, 1, .9)), 'R4b': ('x:m_kid.png',), 'R5a': ('c:phy2-ren-R5',), 'R5b': ('phy2/ren-p16-12.png',), 'R6': ('c:phy2-ren-R6',), 'RX': ('p:phaeo',)},
 'sem1-car': {'C1': ('car/car-c1-sl4.png',), 'C2': ('car/car-c2-sl3.png', (0, 0, .5, 1), 'i'), 'C3': ('c:sem1-car-C3', (.57, .02, 1, .8)), 'C4': ('car/car-c4-sl1.png', (0, 0, 1, 1), 'i'), 'C5': ('c:sem1-car-C5', (.57, .02, 1, .8)), 'C6': ('c:sem1-car-C6', (.57, .02, 1, .8))},
 'sem1-dig': {'G1': ('dig/hm_1b.jpg', (.5, .15, 1, 1)), 'G2': ('c:sem1-dig-G2',), 'G3': ('p:achalasia',), 'G4': ('p:ulcer',), 'G5': ('c:sem1-dig-G5',), 'G6a': ('c:vf-vf-E', (.55, .45, 1, .95)), 'G6b': ('p:ct-ascites',), 'G7': ('dig/dy_colitis.jpg',), 'G8': ('dig/co_colo.jpg',), 'G9': ('dig/ja_sclera.jpg',), 'G10': ('dig/hm_4.jpg',), 'G11': ('dig/as_us.jpg',)},
 'sem1-end': {'E1a': ('p:adenoma', (0, 0, .5, 1)), 'E1b': ('p:adenoma', (.5, 0, 1, 1)), 'E2': ('p:exophthalmos',), 'E3': ('p:carpopedal',), 'E4a': ('p:striae',), 'E4b': ('p:addison-palm',), 'E5': ('c:sem1-end-E5',), 'E6a': ('c:sem1-end-E6',), 'E6b': ('x:skx/skimage/data/retina.jpg',), 'E7': ('p:arcus',)},
 'sem1-res': {'R1a': ('res/res-r1a-sl1.png',), 'R1b': ('res/res-r1b-sl1.png',), 'R2a': ('p:clubbing',), 'R2b': ('res/res-r2b-sl3.png',), 'R3a': ('p:effusion',), 'R3b': ('res/res-r3b-sl3.png',), 'R3c': ('res/res-r3c-sl3.png', (0, 0, 1, .72))},
 'vf-fa': {'FA1': ('c:vf-fa-FA1',), 'FA2': ('fa/fa_jaw.jpg',), 'FA3': ('fa/fa_heimly.jpg',), 'FA4': ('fa/bl_imp2.jpg',), 'FA5': ('fa/ca_hand.jpg',), 'FA6': ('fa/ca_mask.jpg',), 'FA7': ('fa/tr_h1.jpg',), 'FA8': ('fa/tr_horse.jpg',)},
 'vf-vf': {'A1': ('x:m_sag.png',), 'A2': ('c:vf-vf-A',), 'A3': ('neuro/b_veins.jpg', (.18, .15, .8, .85)), 'A4': ('x:m_ax.png',), 'A5': ('neuro/v_mri.jpg', (.5, 0, 1, .85)), 'A6': ('x:m_cor.png',),
   'B1': ('car/car-c4-sl1.png', (0, 0, 1, 1), 'i'), 'B2': ('c:sem1-car-C2', (.57, .02, 1, .8)), 'B3': ('car/car-c1-sl4.png',), 'B4': ('p:ecg-flutter',), 'B5': ('c:vf-vf-B',), 'B6': ('car/car-c2-sl3.png', (0, 0, .5, 1), 'i'), 'B7': ('p:cxr-oedema',), 'B8': ('p:ecg-af',),
   'C1': ('res/res-r2b-sl3.png',), 'C2': ('p:pneumothorax',), 'C3': ('p:bullae',), 'C4': ('res/res-r3b-sl3.png',), 'C5': ('res/res-r1a-sl3.png',), 'C6': ('p:ct-consolidation',), 'C7': ('res/res-r3a-sl1.png',), 'C8': ('p:pneumonia',), 'C9': ('p:hydropneumo',),
   'E1': ('c:vf-vf-E',), 'E2': ('p:ct-liver',), 'E3': ('dig/ja_eyelid.jpg',), 'E4': ('dig/dy_ct.jpg',), 'F1': ('p:adenoma', (0, 0, .5, 1)), 'F2': ('p:phaeo',), 'F3': ('p:addison-palm',), 'F4': ('c:sem1-end-E6',), 'F5': ('x:skx/skimage/data/retina.jpg',), 'F6': ('p:exophthalmos',),
   'G1': ('x:m_kid.png',), 'G2': ('c:phy2-ren-R4', (.4, .22, 1, .9)), 'G3': ('c:phy2-ren-R5',), 'G4': ('c:phy2-ren-R1', (.42, .1, 1, .8)), 'G5': ('p:oedema',), 'H1': ('c:vf-vf-H', (.45, 0, 1, .55)), 'H2': ('x:m_cel.png',), 'H3': ('x:skx/skimage/data/ihc.png',), 'H4': ('p:eruptive',), 'H5': ('x:m_lily.png',)},
}
STOPS = [(0, (6, 24, 44)), (.3, (14, 62, 104)), (.62, (64, 140, 190)), (1, (226, 240, 249))]
def src(s):
    if s[:2] == 'c:': return f'{R}/clips/{s[2:]}.webp'
    if s[:2] == 'p:': return f'{R}/pics/{s[2:]}.webp'
    if s[:2] == 'x:': return f'{X}/{s[2:]}'
    hd = f"{R}/sum/img/hd/{s.rsplit('.', 1)[0]}.webp"
    return hd if os.path.exists(hd) else f'{R}/sum/img/{s}'
def make(key, s, box=None, mode='', lift=1, W=800, H=450):
    i = Image.open(src(s)).convert('RGBA'); w = Image.new('RGBA', i.size, 'white'); w.alpha_composite(i); i = w.convert('L')
    l, t, r, b = box or (CUT if s[:2] == 'c:' else (0, 0, 1, 1)); w, h = i.size; i = i.crop((int(l*w), int(t*h), int(r*w), int(b*h)))
    i = ImageOps.autocontrast(ImageOps.fit(i, (W, H), Image.LANCZOS), cutoff=(1, .6)); a = np.asarray(i, float) / 255
    if mode == 'i' or (not mode and np.percentile(a, 62) > .8): a = (1 - a) ** .9
    a = np.clip(a, 0, 1) ** (1.12 / lift); xs = [q[0] for q in STOPS]
    i = Image.fromarray(np.stack([np.interp(a, xs, [q[1][k] for q in STOPS]) for k in range(3)], -1).astype('uint8'))
    i.save(f'{OUT}/{key}.webp', quality=64, method=6); i.resize((384, 216), Image.LANCZOS).save(f'{OUT}/{key}.s.webp', quality=66, method=6)
if __name__ == '__main__':
    for p, l in P.items():
        for c, v in l.items():
            if len(sys.argv) < 3 or f'{p}-{c}' in sys.argv[2:]: make(f'{p}-{c}', *v)
