import re, json
L = open('dl/pdf/bc.txt').read().split('\n')
blocks, cur = [], None
for ln in L:
    if re.search(r'A N S W E R S', ln): cur = []; continue
    if cur is not None:
        m = re.search(r'Clinical Biochemistry · learning guide · (C\d+[ab]?)', ln)
        if m: blocks.append((m.group(1), cur)); cur = None; continue
        cur.append(ln)
A = {}
def norm(s): return re.sub(r'\s+', ' ', s).strip()
for ch, lines in blocks:
    left, right = [], []
    for ln in lines:
        if not ln.strip(): continue
        lead = len(ln) - len(ln.lstrip())
        if lead >= 40: right.append(ln.strip()); continue
        m = re.search(r'\S(\s{3,})\S', ln[15:])
        if m:
            k = 15 + m.start(1) + 1
            left.append(ln[:k].strip()); right.append(ln[k:].strip())
        else: left.append(ln.strip())
    for col in (left, right):
        t = '\n'.join(col)
        for m in re.finditer(r'(?:^|\n)(\d{1,2})\s+((?:[A-H](?:\s+|(?=⚠)|(?=—)))+)\s*(⚠)?\s*(?:\([^)]*\))?\s*—?\s*(.*?)(?=\n\d{1,2}\s+[A-H][\s⚠—]|\Z)', t, re.S):
            A[(ch, int(m.group(1)))] = dict(key=re.findall(r'[A-H]', m.group(2)), warn=bool(m.group(3)), why=norm(m.group(4)))
json.dump({f'{k[0]}|{k[1]}': v for k, v in A.items()}, open('norm/bc_ans.json', 'w'), ensure_ascii=False, indent=1)
print(len(A))
Q = json.load(open('norm/bc.json'))
for q in Q:
    a = A.get((q['ch'], q['n']))
    if a: q.update(key=a['key'], warn=a['warn'], why=a['why'])
    else: q.update(key=None)
json.dump(Q, open('norm/bc.json', 'w'), ensure_ascii=False, indent=1)
print('nokey', [(q['ch'], q['n']) for q in Q if not q['key']])
