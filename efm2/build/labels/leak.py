import json,re,subprocess,io,sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image,ImageDraw
D=json.load(open('/tmp/lab/final.json'))
def job(d):
    im=Image.open(f"/tmp/lab/out/{d['k']}.webp").convert('RGB');W,H=im.size;dr=ImageDraw.Draw(im)
    for b in d['b']: dr.rectangle((b[0]*W,b[1]*H,b[2]*W,b[3]*H),fill=(255,255,255))
    q=io.BytesIO();im.save(q,'PNG')
    t=subprocess.run(['tesseract','-','-','--psm','11'],input=q.getvalue(),capture_output=True,env={'OMP_THREAD_LIMIT':'1','PATH':'/usr/bin:/bin'}).stdout.decode()
    w=set(x for x in re.findall('[a-z]{4,}',t.lower()));a={x for s in d['a'] for x in re.findall('[a-z]{4,}',s.lower())}
    return d['k'],sorted(w&a),' '.join(sorted(w-a))[:160]
with ProcessPoolExecutor(4) as e:
    for k,l,o in e.map(job,D):
        if l: print(k,l,'|',o)
