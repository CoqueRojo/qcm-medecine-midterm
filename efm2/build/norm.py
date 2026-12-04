"""raw capture -> normalized question list (no practice), deduped.
usage: norm.py raw.json out.json"""
import sys, json, re, html
raw = json.load(open(sys.argv[1]))
def txt(s):
    s = re.sub(r'<br\s*/?>', ' ', s or '')
    s = re.sub(r'<[^>]+>', '', s)
    return re.sub(r'\s+', ' ', html.unescape(s)).strip()
out, seen = [], {}
for x in raw:
    q = x.get('q')
    if not q or q.get('practice') or x.get('gcls') == 'pr': continue
    stem, opts = txt(q['stem']), [txt(o) for o in q['opts']]
    k = x.get('key') or ''
    kt = txt(k)
    m = re.match(r'^(?:\d+\s*→\s*)?((?:[A-H](?:\s*,?\s*(?:and\s+)?)?)+)\b', kt)
    letters = re.findall(r'[A-H]', m.group(1)) if m else []
    reason = kt[m.end():].strip(' ·:-') if m else kt
    sig = (stem.lower(), tuple(o.lower() for o in opts))
    code = x.get('code') or x['ch']
    item = dict(ch=x['ch'] if x['ch'] != 'END' else code, srcs=[txt(s) for s in q.get('src', [])], asked=q.get('asked'), stem=stem, opts=opts,
                key=letters, keytxt=kt, reason=reason, warn=('⚠' in kt), group=x.get('group'), case=txt(q.get('case', '')) or None, img=(re.findall(r'src=["\']([^"\']+)', q['stem']) or [None])[0])
    if sig in seen:
        continue
    seen[sig] = item; out.append(item)
json.dump(out, open(sys.argv[2], 'w'), indent=1, ensure_ascii=False)
from collections import Counter
print(len(out), Counter(len(i['opts']) for i in out), 'nokey', sum(1 for i in out if not i['key']))
print(Counter(i['ch'] for i in out))
