"""python publish.py <les.json> <folder of the lessons made> [module ...]: copies the finished lessons to efm2/audio/ and writes audio/index.js.
A lesson whose text has changed since its mp3 was made is refused; a part goes online only when all its lessons are there."""
import sys, os, json, shutil
from synth import digest
def main(script, src, mods):
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../audio'); os.makedirs(out, exist_ok=True)
    S = json.load(open(script)); parts = {}
    for key in S: m, s, c = key.split('-', 2); parts.setdefault((m, s), []).append((c, key))
    ix = {}; files = set(); late = []
    for (m, s), l in parts.items():
        if mods and m not in mods: continue
        meta = {}
        for c, key in l:
            js = f'{src}/{key}.json'; j = json.load(open(js)) if os.path.exists(js) else {}
            if j.get('h') == digest(S[key]): meta[c] = (key, j)
            else: late.append(key)
        if len(meta) < len(l): continue
        for c, (key, j) in meta.items():
            ix.setdefault(m, {}).setdefault(s, {})[c] = [round(j['d']), j['b'], j['h'][:8]]
            for e in ('mp3', 'json'):
                f = f'{key}.{e}'; files.add(f); a, b = f'{src}/{f}', f'{out}/{f}'
                if not os.path.exists(b) or open(a, 'rb').read() != open(b, 'rb').read(): shutil.copyfile(a, b)
    for f in os.listdir(out):
        if f.endswith(('.mp3', '.json')) and f not in files: os.remove(f'{out}/{f}')
    open(f'{out}/index.js', 'w').write('/* EFM2 · the audio lessons: module > part > chapter: [seconds, bytes, version]. Written by build/audio/publish.py */\nwindow.EFM2_AUD_I=' + json.dumps(ix, separators=(',', ':')) + ';\n')
    n = len(files) // 2; mb = sum(os.path.getsize(f'{out}/{f}') for f in files) / 1048576
    print(f'{n} lessons online, {mb:.0f} MB; not ready: {" ".join(late) or "none"}')
if __name__ == '__main__': main(sys.argv[1], sys.argv[2], sys.argv[3:])
