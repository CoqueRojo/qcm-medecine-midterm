"""The pictures of the summaries, sharper (SAM, 28 Dec 2026): each sum/img/<k>/<name> is drawn again from its lecture or guide.
usage (from efm2/): python3 build/summaries/hd_img.py DIR_OF_PDFS   (needs pymupdf, Pillow, numpy, opencv-python-headless)
hd_src.json: picture -> [PDF file name, page (from 0), rectangle in points, 1 = the words of the page are taken off, 1 = taken although it is not the same (a newer slide)].
Writes sum/img/hd/<k>/<name>.webp and sum/img/hd.js (picture -> how many times denser), read by figs.js, which shows them at the same size.
A picture that was retouched by hand keeps its retouch (same method as ../slides_hd.py). The small ones stay as the way back."""
import io, json, os, sys
import cv2, numpy as np, pymupdf
from multiprocessing import Pool
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..'))
import slides_hd as S
IMG = os.path.join(HERE, '..', '..', 'sum', 'img')


def old_of(m):
    a = Image.open(os.path.join(IMG, m)).convert('RGBA'); w = Image.new('RGBA', a.size, '#fff'); w.alpha_composite(a); return np.array(w.convert('RGB'))


def one(a):
    m, pdf, i, r, bare = a
    old = old_of(m); H, W = old.shape[:2]; p = pymupdf.open(pdf)[i]; R = pymupdf.Rect(r)
    if bare: p.add_redact_annot(p.rect, fill=False); p.apply_redactions(images=0, graphics=0, text=0)
    # how dense is what is there: a photo is not made bigger than it is
    nat = [x['width'] / max(1, x['bbox'][2] - x['bbox'][0]) for x in p.get_image_info() if abs(pymupdf.Rect(x['bbox']) & R) > .35 * abs(R)]
    k = min(3, 1600 / W); has = max(nat) * R.width / W if nat else 9
    k = min(k, max(1.6 if len(p.get_text('text', clip=R).strip()) > 8 else 1, has * 1.05))
    if k < 1.12: return m, 0, has, 0
    z = k * W / R.width; x = p.get_pixmap(matrix=pymupdf.Matrix(z, z), clip=R, alpha=False)
    new = np.frombuffer(x.samples, np.uint8).reshape(x.height, x.width, 3)
    w, h = round(W * k), round(H * k); M = np.float32([[w / (R.width * z), 0, (x.x - R.x0 * z) * w / (R.width * z)], [0, h / (R.height * z), (x.y - R.y0 * z) * h / (R.height * z)]])
    g = lambda q: cv2.GaussianBlur(cv2.cvtColor(q, cv2.COLOR_RGB2GRAY).astype(np.float32), (0, 0), 1.5)
    same = lambda q: float(np.corrcoef(g(q).ravel(), g(old).ravel())[0, 1])
    put = lambda M: cv2.warpAffine(new, M, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    small = lambda q: cv2.resize(q, (W, H), interpolation=cv2.INTER_AREA)
    fine = put(M); low = small(fine); nc = same(low)
    try:   # the rectangle was found on a small copy: put exactly over the old picture
        E = cv2.findTransformECC(g(old), g(low), np.eye(2, 3, dtype=np.float32), cv2.MOTION_AFFINE, (3, 60, 1e-5), None, 5)[1]; E[:, 2] *= k
        f2 = put((cv2.invertAffineTransform(E) @ np.vstack([M, [0, 0, 1]])).astype(np.float32)); n2 = same(small(f2))
        if n2 > nc + .001 and np.abs(E[:, 2]).max() < 12 * k and np.abs(E[:, :2] - np.eye(2)).max() < .04: fine, low, nc = f2, small(f2), n2
    except cv2.error: pass
    new = fine
    wipe, odd, box = S.cleaned(low, old); m2 = np.maximum(wipe, odd)
    if m2.any() and nc > .93:
        a = cv2.GaussianBlur(cv2.resize(m2, (w, h)).astype(np.float32), (0, 0), 1.2)[..., None]
        new = (new * (1 - a) + cv2.resize(old, (w, h), interpolation=cv2.INTER_CUBIC) * a + .5).astype(np.uint8)
    out = os.path.join(IMG, 'hd', os.path.splitext(m)[0] + '.webp'); os.makedirs(os.path.dirname(out), exist_ok=True)
    Image.fromarray(new).save(out, 'WEBP', quality=72, method=6)
    return m, round(k, 3), nc, os.path.getsize(out)


if __name__ == '__main__':
    src = json.load(open(os.path.join(HERE, 'hd_src.json'))); d = {}
    for r, _, fs in os.walk(sys.argv[1], followlinks=True): d.update({f: os.path.join(r, f) for f in fs})
    with Pool(4) as P: res = P.map(one, [(m, d[v[0]], *v[1:4]) for m, v in sorted(src.items())], chunksize=2)
    json.dump(res, open('/tmp/hd_img.json', 'w'))
    ok = {m: k for m, k, nc, n in res if k and (nc > .93 or src[m][4:])}
    for m, k, nc, n in res:
        if k and m not in ok: os.remove(os.path.join(IMG, 'hd', os.path.splitext(m)[0] + '.webp'))
    open(os.path.join(IMG, 'hd.js'), 'w').write('/* sharper copies of the pictures of the summaries: sum/img/<name> -> sum/img/hd/<name>.webp, n times denser (build/summaries/hd_img.py) */\nwindow.EFM2_HD = ' + json.dumps(ok, separators=(',', ':')) + ';\n')
    print(len(res), 'pictures,', len(ok), 'sharper,', sum(n for m, k, nc, n in res if m in ok) / 1e6, 'MB'); print('no gain', len([1 for x in res if not x[1]])); print('not the same', [(x[0], round(x[2], 2)) for x in res if x[1] and x[0] not in ok])
