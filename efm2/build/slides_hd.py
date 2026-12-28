"""The slides again, sharper (SAM, 28 Dec 2026: "the quality of the pictures is awful"): 960 px images were shown on 916 to 1900 px.
Each page of the lecture is drawn again at 1920 px (1600 px when it is heavy: photos). The old images had been cleaned by hand
(no logo, no name of the school, no typed notes): what was painted over is painted over again, any other change is kept from the old image.
usage: python3 build/slides_hd.py OLD_DIR OUT_DIR deck=lecture.pdf …   (OLD_DIR/<deck>/<n>.webp → OUT_DIR/<deck>/<n>.webp)
Writes OUT_DIR/<deck>.json: for each slide, the share kept from the old image and its boxes, to look at.
Needs pymupdf, Pillow, numpy, opencv-python-headless."""
import io, json, os, sys
import cv2, numpy as np, pymupdf
from multiprocessing import Pool
from PIL import Image

cv2.setNumThreads(1)
BIG, SMALL, HEAVY, Q = 1920, 1600, 90_000, 60


def draw(p, w):
    z = w / p.rect.width; x = p.get_pixmap(matrix=pymupdf.Matrix(z, z), alpha=False)
    return np.frombuffer(x.samples, np.uint8).reshape(x.height, x.width, 3)


def cleaned(low, old):
    """What was cleaned in the old image (same size as low, the new page made small), by hand or by script:
    wipe = flat in the old image and not in the new one (logo, footer, pale arrows: they were painted over with the background)
    odd  = another change, on something that is not flat"""
    o, l = old.astype(np.float32), low.astype(np.float32)
    mean = cv2.blur(o, (9, 9)); flat = np.sqrt(np.maximum(cv2.blur(o * o, (9, 9)) - mean * mean, 0)).max(2) < 1.6
    d = np.abs(cv2.GaussianBlur(l, (0, 0), .8) - cv2.GaussianBlur(o, (0, 0), .8)).max(2)
    m = (flat & (d > 2.5)).astype(np.uint8); wipe = np.zeros_like(m)
    n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)))
    top = np.zeros(n); np.maximum.at(top, lab.ravel(), (d * m).ravel())
    for i in range(1, n):
        if top[i] >= 6 and st[i][4] >= 40: wipe[(lab == i) & (m > 0)] = 1
    wipe = (flat & (cv2.dilate(wipe, np.ones((25, 25), np.uint8)) > 0)).astype(np.uint8)   # with its edges
    logo = cv2.dilate((wipe & (d > 45)).astype(np.uint8), np.ones((31, 31), np.uint8)); wipe |= cv2.dilate(((d > 16) & (logo > 0)).astype(np.uint8), np.ones((3, 3), np.uint8))   # the crumbs of a logo on the edge of a band
    grey = lambda x: cv2.GaussianBlur(cv2.cvtColor(x, cv2.COLOR_RGB2GRAY), (0, 0), 3)   # colours move a lot in the old compression, greys do not
    d2 = np.abs(grey(l) - grey(o)) * (cv2.dilate(wipe, np.ones((9, 9), np.uint8)) == 0)
    n, lab, st, _ = cv2.connectedComponentsWithStats((d2 > 26).astype(np.uint8)); odd, boxes = np.zeros_like(m), []
    for i in range(1, n):
        if st[i][4] >= 60: odd[lab == i] = 1; boxes.append([int(v) for v in st[i][:4]] + [int(d2[lab == i].max())])
    return wipe, cv2.dilate(odd, np.ones((9, 9), np.uint8)), boxes


def one(a):
    pdf, i, src, dst = a
    old = np.array(Image.open(src).convert('RGB')); p = pymupdf.open(pdf)[i]; W, H = old.shape[1], old.shape[0]
    big = draw(p, BIG); low = cv2.resize(big, (W, H), interpolation=cv2.INTER_AREA); wipe, odd, boxes = cleaned(low, old)
    if wipe.any():   # letters written over a pale arrow: the colour under them is brought back to the background too
        g = lambda x: cv2.GaussianBlur(x, (0, 0), 4)
        pale = (wipe > 0) & (np.abs(low.astype(np.float32) - old).max(2) > 2.5) & (np.abs(low.astype(np.float32) - old).max(2) < 45); k = pale.astype(np.float32); den = g(k)
        gain = np.dstack([g(k * (old[..., c] + 1.) / (low[..., c] + 1.)) for c in range(3)]) / np.maximum(den, 1e-3)[..., None]
        gain[den < .04] = 1

    def out(new):
        if wipe.any() or odd.any():
            wh = (new.shape[1], new.shape[0]); up = cv2.resize(old, wh, interpolation=cv2.INTER_CUBIC).astype(np.float32); f = new.astype(np.float32)
            if wipe.any():
                f = np.clip(f * cv2.resize(gain, wh, interpolation=cv2.INTER_LINEAR), 0, 255)
                a = np.minimum(1, cv2.resize(cv2.dilate(wipe, np.ones((3, 3), np.uint8)).astype(np.float32), wh, interpolation=cv2.INTER_LINEAR))[..., None]; f = f * (1 - a) + up * a
            a = cv2.GaussianBlur(cv2.resize(odd, wh).astype(np.float32), (0, 0), 1.5)[..., None]
            new = (f * (1 - a) + up * a + .5).astype(np.uint8)
        b = io.BytesIO(); Image.fromarray(new).save(b, 'WEBP', quality=Q, method=5); return b.getvalue()
    b = out(big)
    if len(b) > HEAVY: b = out(draw(p, SMALL))
    open(dst, 'wb').write(b)
    return i + 1, round(float(odd.mean()), 4), boxes, len(b)


if __name__ == '__main__':
    old, res = sys.argv[1:3]; todo = []
    for x in sys.argv[3:]:
        k, pdf = x.split('=', 1); os.makedirs(f'{res}/{k}', exist_ok=True)
        if not os.path.exists(f'{res}/{k}.json'): todo.append((k, [(pdf, i, f'{old}/{k}/{i + 1}.webp', f'{res}/{k}/{i + 1}.webp') for i in range(pymupdf.open(pdf).page_count) if os.path.exists(f'{old}/{k}/{i + 1}.webp')]))
    with Pool(4) as P:
        for k, l in todo:
            r = P.map(one, l, chunksize=2); json.dump(r, open(f'{res}/{k}.json', 'w'))
            print(k, len(r), 'slides', sum(x[3] for x in r) // 1000, 'KB, kept from the old one:', [(x[0], x[1]) for x in r if x[1] > .002], flush=True)
