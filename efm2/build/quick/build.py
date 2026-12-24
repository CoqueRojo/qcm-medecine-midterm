#!/usr/bin/env python3
"""The "Quick fire" questions (#/quick/<module>): build/quick/<module>-<sub>.txt -> quick/<module>.js (loaded on demand) + quick/index.js (what exists).
Asked by SAM on 24 Dec 2026: like the app Gizmo, but with good questions. One right answer, a countdown, the options move each time.
Format:
  ## <module>-<sub>-<chapter>
  ? the question, short: it is read against the clock
  = right answer | wrong | wrong | wrong
  > why, in one line (shown when the answer was wrong)
  @ 12 or 8,12        the slides that say it, in the deck of the chapter (as numbered in slides/<deck>/)
  @ N7:13             a slide of another chapter of the same part
  @ exam              on no slide, but asked in a past exam
  @ -                 on no slide
Each question is known by a code made from its words (4 letters): questions can be added or moved freely; changing the words of a question
makes it new for everybody.
The build refuses: a number of the question, the right answer or the reason that is not in the course summary (sum/<key>.js; only a
warning when the question names its slide), a slide that does not exist, a right
answer longer than the wrong ones, a word of the question that is only in the right answer, two identical options, a text too long to
be read in time, a chapter with fewer than MIN questions.
Run from anywhere: python3 build/quick/build.py            (a missing chapter is only listed)
                   python3 build/quick/build.py --all      (a missing chapter is an error)"""
import glob, html, json, os, re, sys, zlib
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
ready = json.loads(re.search(r'EFM2_SUMS\s*=\s*(\{.*?\});', open('sum/ready.js', encoding='utf-8').read(), re.S).group(1))
decks = json.loads(re.search(r'EFM2_DECKS\s*=\s*(\{.*\});', open('slides/decks.js', encoding='utf-8').read(), re.S).group(1))
deck = {c: d for d in decks.values() for c in d['c']}
MIN, MAXQ, MAXO, MAXE = 12, 135, 52, 190
STOP = set('which what that with from this these those than then when where does have most main only into after before between both each other first patient patients cells cell nerve artery muscle about their they there because while under over left right side part parts level blood'.split())

def text_of(key):
    t = open(f'sum/{key}.js', encoding='utf-8').read()
    d = json.loads(t[t.index('(') + 1:t.rindex(')')]); strs = []
    def walk(x):
        if isinstance(x, str): strs.append(x)
        elif isinstance(x, dict): [walk(v) for v in x.values()]
        elif isinstance(x, list): [walk(v) for v in x]
    walk(d)
    t = html.unescape(re.sub(r'</?[a-zA-Z][^>]*>', ' ', ' '.join(strs)))
    return re.sub(r'[\s\u202f\u00a0]+', ' ', t)

def fmt(s):
    s = html.escape(s, quote=False)
    s = re.sub(r'\*([^*]+)\*', r'<b>\1</b>', s)
    s = re.sub(r'(\d) %', '\\1\u00a0%', s)
    return re.sub(r'([<>≤≥≈]|&lt;|&gt;) (\d)', '\\1\u00a0\\2', s)

def code(s):
    n, o = zlib.crc32(re.sub(r'\W+', ' ', s.lower()).strip().encode()) % 36 ** 4, ''
    for _ in range(4): n, r = divmod(n, 36); o = '0123456789abcdefghijklmnopqrstuvwxyz'[r] + o
    return o

words = lambda s: {w for w in re.findall(r'[a-zà-ÿ]+', s.lower()) if len(w) > 3 and w not in STOP}
bad, warn, out, seen, pos, tot = [], [], {}, set(), [0, 0, 0], 0
slides = [0, 0]   # questions with a slide, on no slide

for f in sorted(glob.glob('build/quick/*.txt')):
    fn = os.path.basename(f); chap = q = None; body = key = ''; codes = {}; late = []
    def flush(): (warn if q and len(q) > 4 else bad).extend(late); late.clear()
    def err(m): bad.append(f'{fn}:{ln}: {key} {m}')
    def nums(s):
        for num in re.findall(r'\d+(?:[.,]\d+)?', s):
            if not re.search(r'(?<![\d.,])' + re.escape(num) + r'(?![\d])', body): late.append(f'{fn}:{ln}: {key} {num} is not in the summary: {s[:80]}')
    for ln, l in enumerate(open(f, encoding='utf-8').read().split('\n'), 1):
        l = l.rstrip()
        if not l or l.startswith('# '): continue
        if l[0] in '#?': flush()
        if l.startswith('## '):
            key = l[3:].strip(); mod, sub, ch = key.split('-'); q = None
            if ch not in ready.get(f'{mod}-{sub}', []): err('has no summary'); chap = None; continue
            if key in seen: err('is there twice')
            seen.add(key); chap = []; codes = {}; body = text_of(key)
            out.setdefault(mod, {}).setdefault(sub, {})[ch] = chap; continue
        if chap is None: continue
        k, v = l[0], l[2:].strip()
        if k == '?':
            c = code(v)
            if c in codes: err(f'question asked twice (or same code): {v}')
            codes[c] = 1; q = [c, fmt(v)]; stem = v; chap.append(q); tot += 1; nums(v)
            if len(v) > MAXQ: err(f'question too long ({len(v)}): {v}')
        elif k == '=' and q and len(q) == 2:
            o = [x.strip() for x in v.split(' | ')]
            if len(o) != 4: err(f'{len(o)} options: {v}'); continue
            if len({x.lower() for x in o}) < 4: err(f'two identical options: {v}')
            for x in o:
                if len(x) > MAXO: err(f'option too long ({len(x)}): {x}')
            r, w = len(o[0]), max(map(len, o[1:]))
            if r > 1.2 * w and r - w >= 6: err(f'the right answer is the longest ({r}/{w}): {v}')
            pos[0] += r > w; pos[1] += r < min(map(len, o[1:]))
            give = (words(stem) & words(o[0])) - set().union(*map(words, o[1:]))
            if give: err(f'the question gives the answer away {sorted(give)}: {stem} = {o[0]}')
            nums(o[0]); q.append([fmt(x) for x in o])
        elif k == '>' and q and len(q) == 3:
            nums(v); q.append(fmt(v))
            if len(v) > MAXE: err(f'reason too long ({len(v)}): {v}')
        elif k == '@' and q and len(q) == 4:
            if v == '-': slides[1] += 1; continue
            q.append(v)
            if v == 'exam': slides[1] += 1; continue
            slides[0] += 1
            for s in v.split(','):
                m = re.fullmatch(r'(?:(\w+):)?(\d+)', s); dk = m and deck.get(f'{mod}-{sub}-{m[1] or ch}')
                if not m or m[1] and not dk or dk and not 1 <= int(m[2]) <= dk['n']: err(f'no such slide: {s}')
        else: err(f'unexpected line: {l[:60]}')
    flush()
for mod, subs in out.items():
    for sub, chs in subs.items():
        subs[sub] = dict(sorted(chs.items(), key=lambda x: [int(p) if p.isdigit() else p for p in re.split(r'(\d+)', x[0])]))
        for ch, qs in chs.items():
            if len(qs) < MIN: bad.append(f'{mod}-{sub}-{ch}: only {len(qs)} questions')
            for q in qs:
                if len(q) < 4: bad.append(f'{mod}-{sub}-{ch}: no options or no reason: {q[1]}')
miss = sorted({f'{k}-{c}' for k, v in ready.items() for c in v} - seen)
if miss: print(f'{len(miss)} chapters without questions:', ' '.join(miss)[:300])
if miss and '--all' in sys.argv: bad.append('chapters are missing')
if warn: print(f'{len(warn)} numbers from the slides only, not in the summaries' + (':\n' + '\n'.join(warn) if '-v' in sys.argv else ' (-v lists them)'))
if bad: print('\n'.join(bad), f'\n{len(bad)} errors'); sys.exit(1)
os.makedirs('quick', exist_ok=True)
J = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
for mod, subs in out.items():
    open(f'quick/{mod}.js', 'w', encoding='utf-8').write(f'/* "Quick fire" questions, written from the course summaries and read again with the slides (build/quick/build.py): [code, question, options (the first is right), why, slides] */\n(window.EFM2_QUICK_D = window.EFM2_QUICK_D || {{}}).{mod} = {J(subs)};\n')
order = [m for m in ('anat3', 'vf', 'phy2', 'sem1', 'bioc', 'hist') if m in out]
open('quick/index.js', 'w', encoding='utf-8').write('/* chapters with "Quick fire" questions: how many (build/quick/build.py) */\nwindow.EFM2_QUICK_I = ' + J({m: {s: {c: len(q) for c, q in chs.items()} for s, chs in out[m].items()} for m in order}) + ';\n')
print(f'{tot} questions, {len(seen)} chapters · the right answer is the longest in {100 * pos[0] / tot:.0f} %, the shortest in {100 * pos[1] / tot:.0f} % (chance 25 %) · with a slide {slides[0]}, on no slide {slides[1]}')
