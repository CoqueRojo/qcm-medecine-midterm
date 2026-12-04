"""Extract all QCM (stem, options, key text, source) from a workbook build dir.
usage: python3 extract.py BUILD_DIR OUT.json"""
import sys, os, json, importlib, re, traceback
bd, out = os.path.abspath(sys.argv[1]), sys.argv[2]
os.chdir(bd); sys.path.insert(0, bd)
import lib
CAP = []
CUR = {'ch': None, 'where': None}
def cap(ch, groups, key, *a, **kw):
    qs = []
    for g in groups:
        lab, cls, items = g[0], g[1], g[2]
        if items and isinstance(items[0], str):
            CAP.append(dict(ch=CUR['ch'], where=CUR['where'], raw_html_group=lab, html=''.join(items)))
            continue
        for q in items: qs.append((lab, cls, q))
    title = kw.get('title') or (ch.get('title') if isinstance(ch, dict) else None)
    code = kw.get('code') or (ch.get('code') if isinstance(ch, dict) else None)
    if len(key) != len(qs):
        print('WARN key/question count mismatch', CUR, code, len(key), len(qs), file=sys.stderr)
    n0 = kw.get('start', 1)
    bynum = {}
    for k in key:
        m = re.match(r'\s*<b>\s*(\d+)\s*→', k)
        if m: bynum.setdefault(int(m.group(1)), k)
    for i, (lab, cls, q) in enumerate(qs):
        kk = bynum.get(n0 + i) if bynum else None
        if kk is None and i < len(key): kk = key[i]
        CAP.append(dict(ch=CUR['ch'], code=code, where=CUR['where'], page_title=title, group=re.sub('<[^>]+>', '', lab), gcls=cls,
                        q={k: v for k, v in q.items() if k in ('src', 'stem', 'opts', 'practice', 'asked', 'case', 'img')},
                        key=kk))
    return lib.Page('')
lib.qcm = cap
import end
end.qcm = cap
chs = getattr(end, 'CHS', [])
for code, mod, *_ in chs:
    CUR['ch'] = code; CUR['where'] = 'chapter'
    try:
        m = importlib.import_module(mod)
        m.qcm = cap
        for name in dir(m):
            pass
        m.CH['qcm_page'](m.CH)
        for f in m.CH.get('more_pages', []) or []:
            if callable(f):
                try: f(m.CH)
                except Exception: traceback.print_exc()
    except Exception as e:
        traceback.print_exc()
CUR['ch'] = 'END'; CUR['where'] = 'end'
for name in dir(end):
    o = getattr(end, name)
    if hasattr(o, '__globals__') and o.__globals__.get('qcm') is not None:
        o.__globals__['qcm'] = cap
try:
    end.BACK()
except Exception:
    traceback.print_exc()
json.dump(CAP, open(out, 'w'), indent=1, ensure_ascii=False)
print(len(CAP), 'captured')
