"""python lesson.py <chapters.json> <scripts.json> [source dir]: the lessons (lessons/*.txt) -> what the voice says, line by line.
A lesson:   === N1            the chapter
            # Heading         shown in the text, not spoken (a longer silence)
            A paragraph
            ? A question      then a silence to answer out loud
            = Its answer
Each line of the result is [kind, shown text, spoken text]; kinds: title, h, p, q, a.
Checks: the chapter exists, no chapter code or exam code is spoken, and every number is in the course summary (listed if not)."""
import json, re, sys, os, glob
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
from say import say
SUB = {'ent': 'ENT anatomy', 'mx': 'Maxillofacial anatomy', 'neuro': 'Neuroanatomy', 'vf': 'Vital functions', 'fa': 'First aid', 'ren': 'Renal physiology', 'bio': 'Bioenergetics', 'mus': 'Muscle physiology', 'neu': 'Neurophysiology', 'car': 'Cardiac semiology', 'res': 'Respiratory semiology', 'dig': 'Digestive semiology', 'end': 'Endocrine semiology', 'bc': 'Clinical biochemistry', 'his': 'History of medicine', 'art': 'Art and medicine'}
CODE = re.compile(r'\b(?:JAN|JUN|MT|CC)\s?\d\d|\bQ\d')
WORDS = dict(zip('zero one two three four five six seven eight nine ten eleven twelve'.split(), range(13)))
nums = lambda t: {x.replace(',', '') for x in re.findall(r'\d+(?:[.,]\d+)*', t)}

ORDER = ['anat3', 'vf', 'phy2', 'sem1', 'bioc', 'hist']   # the order of the exams: synth.py makes the files in this order
def read(path):
    out = {}; cur = None; mod = os.path.basename(path)[:-4]
    for i, l in enumerate(open(path), 1):
        l = l.strip()
        if not l: continue
        if l.startswith('=== '): cur = out[f'{mod}-{l[4:].strip()}'] = []; continue
        kind = {'# ': 'h', '? ': 'q', '= ': 'a'}.get(l[:2], 'p')
        cur.append([kind, l[2:].strip() if kind != 'p' else l])
    return out

def main(chapters, out, src=None):
    D = json.load(open(chapters)); S = {}; n = 0
    files = glob.glob(H + '/lessons/*.txt')
    for f in sorted(files, key=lambda f: (ORDER.index(os.path.basename(f).split('-')[0]), f)):
        for k, L in read(f).items():
            if k not in D: print('NO CHAPTER', k); continue
            d = D[k]; a = (d['mod'], d['sub'], d['code'])
            t = re.sub(' — ', ': ', d['title'])
            S[k] = [['title', d['title'], f"{say(SUB[d['sub']])}. {say(t, *a)}."]] + [[x, t, '' if x == 'h' else say(t, *a, True)] for x, t in L]
            text = ' '.join(t for _, t in L); w = len(text.split()); n += w
            if CODE.search(text): print(k, 'CODE', CODE.findall(text))
            if any(L[i][0] == 'q' and (i + 1 == len(L) or L[i + 1][0] != 'a') for i in range(len(L))): print(k, 'a question without its answer')
            if src:
                have = nums(open(f'{src}/{k}.txt').read()); miss = sorted(nums(text) - have, key=lambda x: float(x) if x.count('.') < 2 else 0)
                if miss: print(k, 'numbers not in the summary:', *miss)
            if w < 700: print(k, 'short:', w)
    json.dump(S, open(out + '.tmp', 'w'), ensure_ascii=False); os.replace(out + '.tmp', out); print(len(S), 'lessons', n, 'words')

if __name__ == '__main__': main(*sys.argv[1:])
