"""Facts kept? Lists the marked words and numbers of the original chapter that the rewrite no longer contains.
usage: python3 -I rwcheck.py <efm2 dir> <key> [...]"""
import json, re, sys, subprocess, html
ORIG = '53d3a6a'
def load(efm2, key, rev=None):
    s = subprocess.run(['git', '-C', efm2, 'show', f'{rev}:efm2/sum/{key}.js'], capture_output=True, text=True, check=True).stdout if rev else open(f'{efm2}/sum/{key}.js', encoding='utf-8').read()
    return json.loads(s[s.index('(') + 1:s.rindex(')')])
def text(j):
    parts = [j['where'], j.get('picture', ''), j.get('memo', ''), j.get('trap', ''), j.get('in3', '')] + [a + ' ' + b for a, b in j['story']] + j.get('chain', []) + j.get('extra', [])
    for s in j['secs']: parts += [s['title'], s.get('key', ''), ' '.join(s.get('cue', [])), re.sub(r'<svg.*?</svg>', ' ', s['body'], flags=re.S)]
    return ' '.join(parts)
def norm(t): return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', t))).lower().replace('–', '-').replace('’', "'")
for key in sys.argv[2:]:
    o, n = load(sys.argv[1], key, ORIG), load(sys.argv[1], key)
    ot, nt = text(o), norm(text(n))
    marks = set(m.strip() for m in re.findall(r'<(?:b|r|g|y|u)>(.*?)</(?:b|r|g|y|u)>', ot))
    nums = set(re.findall(r'\d+(?:[.,]\d+)?\s?(?:%|mmhg|mm|cm|ml|mg|g|l|h|min|s|mmol|µmol|days?|weeks?|years?)?', norm(ot)))
    miss = sorted(x for x in marks if norm(x).strip() and norm(x).strip() not in nt)
    nmiss = sorted(x for x in nums if len(x) > 1 and x.strip() not in nt)
    print(f'--- {key}: {len(miss)} marked words missing, {len(nmiss)} numbers missing')
    if miss: print('  words:', ' | '.join(norm(x) for x in miss))
    if nmiss: print('  numbers:', ' | '.join(nmiss))
