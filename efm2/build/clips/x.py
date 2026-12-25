"""x.py key... : new/<key>.txt -> vids/<key>.txt. A line '<12-20' (or '<12') brings lines of the first short script (base/<key>.txt); '<12-20!14,15' leaves some out."""
import sys,re
for k in sys.argv[1:]:
    B=open(f'base/{k}.txt').read().split('\n'); o=[]
    for l in open(f'new/{k}.txt').read().split('\n'):
        m=re.match(r'^<(\d+)(?:-(\d+))?(?:!([\d,]+))?$',l.strip())
        if m:
            a=int(m[1]); b=int(m[2] or a); z={int(q) for q in (m[3] or '0').split(',')}; o+=[B[i-1] for i in range(a,b+1) if i not in z]
        else: o.append(l)
    open(f'vids/{k}.txt','w').write('\n'.join(o))
