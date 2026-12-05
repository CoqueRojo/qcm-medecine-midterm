"""Dump one ENT chapter dict (code, story, secs, figures...) to JSON for the website."""
import sys, json, types, importlib, re
build = sys.argv[1]; mod = sys.argv[2]; out = sys.argv[3]
sys.path.insert(0, build)
qb = types.ModuleType('qbank')
class Any(dict):
    def __missing__(self, k): return {}
qb.site = lambda *a, **k: {}; qb.EX23 = Any(); qb.EX19 = Any(); qb.EX21 = Any(); qb.MOCK = Any(); qb.EXTRA = []; qb.BANK23 = Any()
sys.modules['qbank'] = qb
m = importlib.import_module(mod)
CH = dict(m.CH); CH.pop('qcm_page', None)
json.dump(CH, open(out, 'w'), ensure_ascii=False, indent=1)
print(list(CH.keys()))
