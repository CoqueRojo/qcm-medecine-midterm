#!/usr/bin/env python3
"""Put recorded clips on the site: efm2/clips/<key>.mp4 + poster, a line in build/videos/clips.tsv, then videos.js.

python3 build/clips/publish.py <work folder with out/<key>.mp4 and .json> <key> ...      e.g. anat3-neuro-N2
A recording at 60 frames per second goes through light.sh; one already made at 30 (film.js, since 25 Dec 2026) is copied as it is.
A clip covers a whole chapter: it is shown on the chapter and on each of its parts (N2 -> N2a, N2b, N2c; A -> A1 ... A6).
"""
import json, os, re, shutil, subprocess, sys, hashlib
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(os.path.dirname(here)); vid = os.path.join(root, 'build', 'videos')
work, keys = sys.argv[1], sys.argv[2:]
tsv = os.path.join(vid, 'clips.tsv')
head = '# clip\tversion\tminutes\ttitle\tchapters that show it\n'
rows = {l.split('\t')[0]: l for l in open(tsv, encoding='utf8') if l.strip() and l[0] != '#'} if os.path.exists(tsv) else {}
sums = {re.sub(r'\.js$', '', f) for f in os.listdir(os.path.join(root, 'sum'))}
os.makedirs(os.path.join(root, 'clips'), exist_ok=True)
for k in keys:
    d = json.load(open(f'{work}/out/{k}.json')); src = f'{work}/out/{k}.mp4'; dst = os.path.join(root, 'clips', k)
    dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src]))
    assert abs(dur - d['dur']) < .2, (k, dur, d['dur'], 'the video and its text do not match: record it again')
    if subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', src], text=True).strip().startswith('30/1'):
        shutil.copyfile(src, dst + '.mp4')
    else:
        out = subprocess.check_output([os.path.join(here, 'light.sh'), src, dst + '.mp4'], text=True, stdin=subprocess.DEVNULL).split()   # the site gets the light file
        assert out[3] == out[4] and float(out[5]) > .95, (k, out, 'a picture is lost or not in its place')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(d['S'][1]['t'] - .4), '-i', src, '-frames:v', '1', '-vf', 'scale=1280:-2', '-quality', '82', dst + '.webp'], check=True, stdin=subprocess.DEVNULL)
    v = hashlib.md5(open(dst + '.mp4', 'rb').read()).hexdigest()[:8]
    parts = sorted(s for s in sums if re.fullmatch(re.escape(k) + (r'[a-z]?' if k[-1].isdigit() else r'\d*'), s))
    assert parts, k
    rows[k] = '\t'.join([k, v, str(max(1, round(dur / 60))), d['title'], ' '.join(dict.fromkeys([k] + parts))]) + '\n'
    print(k, f'{os.path.getsize(dst + '.mp4') / 1e6:.1f} MB', f'{dur / 60:.1f} min', parts)
open(tsv, 'w', encoding='utf8').write(head + ''.join(rows[k] for k in sorted(rows, key=lambda x: [int(t) if t.isdigit() else t for t in re.split(r'(\d+)', x)])))
subprocess.run([sys.executable, os.path.join(vid, 'build.py')], check=True)
