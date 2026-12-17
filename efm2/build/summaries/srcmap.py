"""Write sum/src.js: the lecture file behind every summary chapter, for the summary list.
Read from the "src" field of each sum/<key>.js (file, url, optional note) and the slide range
written in its subtitle ("slides 17-18, 24-26"). Run from efm2/: python3 build/summaries/srcmap.py"""
import glob, json, os, re, html

RANGE = re.compile(r'\bslides?\s+(\d+(?:\s*[–-]\s*\d+)?(?:\s*(?:,|\+|and|&amp;|&)\s*\d+(?:\s*[–-]\s*\d+)?)*)', re.I)

out = {}
for f in sorted(glob.glob('sum/*.js')):
    k = os.path.basename(f)[:-3]
    if k in ('ready', 'src'):
        continue
    t = open(f, encoding='utf-8').read()
    d = json.loads(t[t.index('(') + 1:t.rindex(')')])
    s = d.get('src') or {}
    if not s.get('file'):
        continue
    e = {'f': s['file'], 'u': s.get('url', '')}
    if s.get('note'):
        e['n'] = s['note']
    sub_t = re.sub(r'<[^>]+>', '', d.get('sub_t') or '')
    m = RANGE.search(sub_t)
    if s.get('pages'):          # a booklet (History and Art): pages, not slides
        e['s'] = str(s['pages']); e['pg'] = 1
    elif s.get('slides'):
        e['s'] = str(s['slides'])
    elif m and not re.search(r'workshop|lecture \d+ slides', sub_t[:m.start()], re.I):
        e['s'] = re.sub(r'\s*(?:\+|\band\b|&)\s*', ', ', re.sub(r'\s*[–-]\s*', '–', html.unescape(m.group(1))))
    out[k] = e

with open('sum/src.js', 'w', encoding='utf-8') as w:
    w.write('/* lecture file of each summary chapter (written by build/summaries/srcmap.py): key -> {f: file, u: Drive link, s: slides, n: note} */\n')
    w.write('window.EFM2_SUMSRC = ' + json.dumps(out, ensure_ascii=False) + ';\n')
print(len(out), 'chapters')
