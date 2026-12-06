"""Apply exact text replacements to a figure from figs/<key>.json and store the result in newfigs/<key>.json.
Usage: python3 -I figfix.py <key> <fig-id> <old> <new> [<old> <new> ...]   (each <old> must occur exactly once)"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
key, fid, pairs = sys.argv[1], sys.argv[2], sys.argv[3:]
if not pairs or len(pairs) % 2: sys.exit('figfix: give <old> <new> pairs (got an odd number of replacement arguments)')
nf = os.path.join(HERE, 'newfigs', key + '.json')
over = json.load(open(nf, encoding='utf-8')) if os.path.exists(nf) else {}
s = over.get(fid) or json.load(open(os.path.join(HERE, 'figs', key + '.json'), encoding='utf-8'))[fid]
for old, new in zip(pairs[::2], pairs[1::2]):
    n = s.count(old)
    if n != 1: sys.exit(f'{key} {fid}: "{old}" found {n} times')
    s = s.replace(old, new)
over[fid] = s
json.dump(over, open(nf, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(key, fid, 'fixed')
