"""Import every ch_*.py of a guide build dir with qbank stubbed; dump each CH to JSON."""
import sys, json, types, importlib, glob, os, traceback
build, outdir = sys.argv[1], sys.argv[2]
os.makedirs(outdir, exist_ok=True)
sys.path.insert(0, build)
class Any(dict):
    def __missing__(self, k): return {}
    def __call__(self, *a, **k): return {}
qb = types.ModuleType('qbank')
def ga(name):
    return Any()
qb.__getattr__ = ga
qb.site = lambda *a, **k: {}
qb.EXTRA = []
sys.modules['qbank'] = qb
for f in sorted(glob.glob(os.path.join(build, 'ch_*.py'))):
    mod = os.path.basename(f)[:-3]
    try:
        m = importlib.import_module(mod)
        CH = getattr(m, 'CH', None)
        if CH is None: print(mod, 'NO CH', [k for k in dir(m) if k.isupper()]); continue
        CH = dict(CH); CH.pop('qcm_page', None)
        json.dump(CH, open(os.path.join(outdir, mod + '.json'), 'w'), ensure_ascii=False, indent=1, default=str)
        print(mod, CH.get('code'), '|', CH.get('title'), '|', sorted(CH.keys()))
    except Exception as e:
        print(mod, 'ERR', repr(e)[:200])
