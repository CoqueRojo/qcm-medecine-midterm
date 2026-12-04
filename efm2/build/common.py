import re
LET = 'ABCDEFGH'
ART = re.compile(r'^A\s+(?!and\s+[A-H]\b|wrong\b|false\b|true\b|is\b)[a-z]')
def tokenize(text, mp, warn=None):
    """replace option letters by {{X}} tokens using mp: old letter -> new letter or None"""
    if not text: return text
    text = re.sub(r'\s*\[[EFNO]\d+[ab]?\]\s*', ' ', text).strip()
    out, i = [], 0
    for m in re.finditer(r'(?<![A-Za-z0-9\'’\-/])([A-H])(?![A-Za-z0-9\'’\-])', text):
        L = m.group(1); s = m.start()
        rest = text[s:]
        if L == 'A' and ART.match(rest): continue
        if re.match(r'^C\s+cells', rest) or re.match(r'^[A-H]\s*-?shaped', rest): continue
        if re.match(r'^A\s+(Y|cleavage)', rest): continue
        new = mp.get(L, L) if mp is not None else L
        out.append(text[i:s])
        if new is None:
            out.append('(an option not kept here)')
            if warn is not None: warn.append(text)
        else:
            out.append('{{' + new + '}}')
        i = m.end()
    out.append(text[i:])
    return ''.join(out)

def drop_map(n, drops):
    mp, k = {}, 0
    for j in range(n):
        if j in drops: mp[LET[j]] = None
        else: mp[LET[j]] = LET[k]; k += 1
    return mp

def key_status(keytxt, extra=''):
    t = (keytxt or '') + ' ' + (extra or '')
    if '⚠' in t: return 'warn'
    if re.search(r'red key|[Oo]fficial|printed key|CC key|bank key|key from the site|class quiz same answer|answer shown on the slide', t): return 'off'
    return 'sl'
