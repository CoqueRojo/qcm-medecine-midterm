"""python synth.py <scripts.json> <out dir> <model dir> <key> [...]: one mp3 (32 kbit/s, mono) and one json (text + start time of each line) per chapter.
Voice: Kokoro 82M (Apache 2.0), af_heart. A chapter already made from the same text is skipped, so the command can be stopped and run again."""
import sys, os, json, re, subprocess, hashlib, time
import numpy as np, onnxruntime as ort
from kokoro_onnx import Kokoro
from g2p import make
SR = 24000; SPEED = 0.95; VOICE = 'af_heart'; MAXP = 330
# silence after each kind of line, in seconds; a heading is not spoken
GAP = {'title': 1.1, 'p': .75, 'q': 4.5, 'a': 1.0}

def digest(lines): return hashlib.md5((json.dumps(lines, ensure_ascii=False) + f'{SPEED}{VOICE}v2').encode()).hexdigest()[:10]

def chunks(ph):
    out = ['']
    for s in re.split(r'(?<=[.!?])\s+', ph):
        while len(s) > 480:                        # a very long sentence: cut at a comma or semicolon
            i = max(s.rfind(c, 100, 440) for c in ',;:'); i = i if i > 0 else s.rfind(' ', 0, 440)
            if out[-1]: out.append('')
            out[-1] = s[:i + 1].strip(); out.append(''); s = s[i + 1:].strip()
        if out[-1] and len(out[-1]) + len(s) > MAXP: out.append('')
        out[-1] = (out[-1] + ' ' + s).strip()
    return [c for c in out if re.search(r'\w', c)]

def trim(a):
    e = np.abs(a) > .006
    if not e.any(): return a[:0]
    i = max(0, e.argmax() - 480); j = min(len(a), len(a) - e[::-1].argmax() + 1200)
    b = a[i:j].copy(); n = min(120, len(b)); b[:n] *= np.linspace(0, 1, n); b[-n:] *= np.linspace(1, 0, n)
    return b

def main(script, out, models, keys):
    S = json.load(open(script)); os.makedirs(out, exist_ok=True); g = make()
    so = ort.SessionOptions(); so.intra_op_num_threads = int(os.environ.get('THREADS', 1)); so.inter_op_num_threads = 1
    k = Kokoro.from_session(ort.InferenceSession(models + '/k.onnx', so, providers=['CPUExecutionProvider']), models + '/voices.bin')
    for key in keys or S:
        L = S[key]; h = digest(L); js = f'{out}/{key}.json'
        if os.path.exists(js) and json.load(open(js)).get('h') == h: continue
        try: os.close(os.open(f'{out}/{key}.lock', os.O_CREAT | os.O_EXCL))
        except FileExistsError: continue
        t0 = time.time(); audio = []; pos = 0; lines = []
        def put(a):
            nonlocal pos
            audio.append(a); pos += len(a)
        put(np.zeros(int(.3 * SR), np.float32))
        def speak(text, gap):
            cs = chunks(g(text)[0])
            for i, c in enumerate(cs):
                a, _ = k.create(c, voice=VOICE, speed=SPEED, is_phonemes=True, trim=False)
                put(trim(a.astype(np.float32))); put(np.zeros(int((gap if i == len(cs) - 1 else .28) * SR), np.float32))
        for i, (kind, shown, spoken) in enumerate(L):
            lines.append([kind, shown, round(pos / SR, 2)])
            if kind == 'h': continue
            speak(spoken if re.search(r'[.!?]$', spoken) else spoken + '.', GAP[kind] + (.5 if i + 1 < len(L) and L[i + 1][0] == 'h' and kind != 'title' else 0))
        x = np.concatenate(audio); x = x / max(1e-6, np.abs(x).max()) * .89
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '32k', '-ac', '1', '-metadata', f'title={L[0][1]}', '-metadata', 'album=EFM2 audio', f'{out}/{key}.mp3'], input=x.astype('<f4').tobytes(), check=True)
        json.dump({'h': h, 'd': round(len(x) / SR, 1), 'b': os.path.getsize(f'{out}/{key}.mp3'), 'L': lines}, open(js, 'w'), ensure_ascii=False, separators=(',', ':'))
        os.remove(f'{out}/{key}.lock'); print(key, f'{len(x) / SR:.0f} s of audio in {time.time() - t0:.0f} s', flush=True)

if __name__ == '__main__': main(sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:])
