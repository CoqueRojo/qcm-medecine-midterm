import json, re
P = json.load(open('dl/pdf/bc_pages.json'))
Q, A = [], {}
def norm(s): return re.sub(r'\s+', ' ', s).strip()
for pg in P:
    ch = pg['ch']
    txt = pg['qL'] + '\n' + pg['qR']
    # split into blocks starting with a number at line start followed by a capital letter / text
    blocks = re.split(r'\n\s*(?=\d{1,2}\s+[A-Z“"(0-9a-z])', '\n' + txt)
    for b in blocks:
        b = b.strip()
        m = re.match(r'(\d{1,2})\s+(.*)', b, re.S)
        if not m or '☐' not in b: continue
        n, rest = int(m.group(1)), m.group(2)
        head, *opts = rest.split('☐')
        src = re.findall(r'(JUN23|MOCK|MT-K)\s*Q\s*(\d+)', head)
        stem = norm(re.sub(r'(JUN23|MOCK|MT-K)\s*Q\s*\d+(\s*·\s*)?', '', head))
        opts = [norm(re.sub(r'^\s*[A-H]\.\s*', '', o)) for o in opts]
        Q.append(dict(ch=ch, n=n, src=[f'{a} Q{b}' for a, b in src], stem=stem, opts=opts))
    at = pg['aL'] + '\n' + pg['aR']
    for m in re.finditer(r'(?:^|\n)\s*(\d{1,2})\s+((?:[A-H]\s*)+|—)\s*(⚠)?\s*(.*?)(?=\n\s*\d{1,2}\s+(?:[A-H]\s|[A-H]$|[A-H]\s*⚠|—)|\Z)', at, re.S):
        A[(ch, int(m.group(1)))] = dict(key=re.findall(r'[A-H]', m.group(2)), warn=bool(m.group(3)), why=norm(m.group(4)).lstrip('— ').strip())
for q in Q:
    a = A.get((q['ch'], q['n']), {})
    q.update(key=a.get('key'), warn=a.get('warn'), why=a.get('why'))
json.dump(Q, open('norm/bc.json', 'w'), ensure_ascii=False, indent=1)
import collections
print(len(Q), collections.Counter(q['ch'] for q in Q), 'nokey', sum(1 for q in Q if not q['key']), collections.Counter(len(q['opts']) for q in Q))
print(collections.Counter(s.split()[0] for q in Q for s in q['src']), sum(1 for q in Q if not q['src']))
