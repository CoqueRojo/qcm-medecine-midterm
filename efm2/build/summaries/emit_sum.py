"""Turn a dumped guide chapter (JSON) into efm2/sum/<mod>-<sub>-<code>.js for the website.
usage: emit_sum.py chapter.json build_dir site_efm2_dir mod sub 'src file' 'src url' slides"""
import sys, json, re, os, shutil
js, build, site, mod, sub, sfile, surl, nsl = sys.argv[1:9]
C = json.load(open(js))
imgdir = os.path.join(site, 'sum', 'img', sub); os.makedirs(imgdir, exist_ok=True)
def fix(h):
    if not isinstance(h, str): return h
    def img(m):
        name = m.group(1)
        shutil.copy(os.path.join(build, 'img', name), os.path.join(imgdir, name))
        return f'<img src="sum/img/{sub}/{name}" alt=""'
    h = re.sub(r'<img src="img/([^"]+)"', img, h)
    h = re.sub(r'(<img[^>]*?)\s+style="[^"]*"', r'\1', h)
    h = re.sub(r'(<div class="(?:aside|cap)")\s*style="?[^">]*"?', r'\1', h)
    h = re.sub(r'<colgroup>.*?</colgroup>', '', h)
    return h
def walk(x):
    if isinstance(x, dict): return {k: walk(v) for k, v in x.items()}
    if isinstance(x, list): return [walk(v) for v in x]
    return fix(x)
C = walk(C)
out = dict(mod=mod, sub=sub, code=C['code'], title=C['title'], prof=C.get('prof_name', ''), sub_t=C.get('u_sub', ''),
           src=dict(file=sfile, url=surl, slides=int(nsl)), tags=C.get('tags', []), where=C['where'], figs=C['figs'],
           story=C['story'], chain_t=C['chain_t'], chain=C['chain'], picture=C['picture'], cya=C['cya'], prof_said=C['prof'],
           goal=C['goal'], hot=C['hot'], secs=C['secs'], memo=C['memo'], trap=C['trap'], in3=C['in3'])
os.makedirs(os.path.join(site, 'sum'), exist_ok=True)
path = os.path.join(site, 'sum', f"{mod}-{sub}-{C['code']}.js")
open(path, 'w').write('EFM2.sum(' + json.dumps(out, ensure_ascii=False) + ');\n')
print(path, os.path.getsize(path))
