"""The photos behind the titles (img/heads/*.webp), all printed in the same blue ink so that the site keeps one colour.
Usage: python3 make.py <folder with the extra sources>. The sources are the pictures already on the site (pics/, sum/img/), the photos of the
History and Art booklets, and four free files: the MNI152 brain (nilearn), kidney, cells and skin slides (gitlab.com/scikit-image/data,
CC0 or public domain; retina, IHC and Moon from the scikit-image package). No picture carries a logo or the name of a faculty."""
import sys, os
from PIL import Image, ImageOps, ImageFilter
import numpy as np
X = sys.argv[1]; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); OUT = os.path.join(R, 'img', 'heads')
K = X + '/skx/skimage/data/'
# name: (file, left, top, right, bottom of the part kept (shares of the picture), lift of the mid tones)
P = {
 'anat3': (X+'/m_sag.png', 0, .1, 1, .62, 1), 'neuro': (X+'/m_cor.png', 0, .22, 1, .72, 1), 'ent': (R+'/sum/img/hd/ent/ee_ramsay.webp', 0, .18, .53, .72, 1), 'mx': (R+'/sum/img/hd/mx/f1_tmj.webp', 0, .5, .85, 1, 1),
 'vf': (R+'/pics/pneumothorax.webp', 0, .1, 1, .62, 1.1), 'fa': (R+'/sum/img/fa/ca_mask.jpg', .05, .08, 1, .72, 1),
 'phy2': (X+'/h/h-036.png', .0, .08, .62, .95, 1), 'mus': (X+'/h/h-036.png', .5, .08, 1, .95, 1), 'ren': (X+'/m_kid.png', 0, .1, 1, .55, .8), 'bio': (X+'/m_cel.png', 0, .2, 1, .65, .85), 'neu': (K+'retina.jpg', .0, .22, 1, .72, .9),
 'sem1': (X+'/h/h-034.png', .05, .05, .98, .62, 1), 'res': (R+'/pics/ct-consolidation.webp', 0, .2, 1, .72, 1), 'car': (R+'/pics/mediastinum.webp', 0, .2, 1, .68, 1.1), 'end': (R+'/pics/phaeo.webp', .05, .12, .95, .95, 1), 'dig': (R+'/pics/ulcer.webp', .0, .1, 1, .9, 1),
 'bioc': (K+'ihc.png', 0, .1, 1, .58, 1.1), 'hist': (X+'/h/h-009.png', .05, .1, .95, .85, 1), 'his': (X+'/h/h-022.png', 0, .3, 1, .86, 1), 'art': (X+'/a/a-003.png', .1, .2, 1, .82, .7),
 'signs': (R+'/sum/img/hd/dig/ja_sclera.webp', 0, .1, 1, .9, 1), 'mock': (X+'/h/h-032.png', .06, .1, .5, .72, 1), 'weak': (X+'/h/h-039.png', .1, .05, 1, .98, 1), 'photos': (X+'/h/h-037.png', .56, .08, .98, .5, 1),
 'mix': (R+'/sum/img/neuro/v_mri.jpg', 0, .0, 1, .84, 1), 'duel': (X+'/h/h-031.png', 0, .05, 1, .85, .9), 'guide': (X+'/h/h-008.png', .05, .1, .98, .75, .62), 'radar': (R+'/sum/img/hd/car/car-c1-sl2.webp', .12, .6, 1, .98, .9),
 'eve': (X+'/h/h-014.png', .05, .0, .95, .7, .9), 'fav': (X+'/h/h-024.png', 0, .05, 1, .9, .9), 'cards': (X+'/g/Normal_Epidermis_and_Dermis_with_Intradermal_Nevus_10x.JPG', 0, .15, 1, .75, 1.15), 'cal': (K+'moon.png', 0, .05, 1, .55, 1),
 'tools': (X+'/h/h-025.png', .05, .1, 1, .8, .9), 'traps': (X+'/h/h-006.png', 0, .1, 1, .85, 1), 'videos': (X+'/m_ax.png', 0, .2, 1, .68, 1),
}
STOPS = [(0, (6, 24, 44)), (.3, (14, 62, 104)), (.62, (64, 140, 190)), (1, (226, 240, 249))]
def duo(g):
    t = np.asarray(g, float) / 255; xs = [s[0] for s in STOPS]
    return Image.fromarray(np.stack([np.interp(t, xs, [s[1][k] for s in STOPS]) for k in range(3)], -1).astype('uint8'))
W, H = 1040, 460
for n, (f, l, t, r, b, lift) in P.items():
    i = Image.open(f).convert('L'); w, h = i.size; i = i.crop((int(l*w), int(t*h), int(r*w), int(b*h)))
    i = ImageOps.fit(i, (W, H), Image.LANCZOS); i = ImageOps.autocontrast(i, cutoff=(1, .6)); a = (np.asarray(i, float)/255) ** (1.12/lift); i = Image.fromarray((a*255).astype('uint8'))
    duo(i).save(os.path.join(OUT, n + '.webp'), quality=72, method=6)
