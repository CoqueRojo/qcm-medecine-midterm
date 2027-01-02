# cuechk.py k… : each cue word must be a spoken word, in order
import re,sys
for k in sys.argv[1:]:
    for l in open(f'vids/{k}.txt'):
        if '>>' not in l: continue
        t,c=l.split('>>');t=re.sub(r'\{[^|}]*\|([^}]*)\}',r'\1',t);w=re.findall(r"[a-z0-9']+",t.lower());i=0
        for q in re.findall(r'c@"([^"]*)"',c):
            q=q.lower()
            j=next((n for n in range(i,len(w)) if w[n]==q),None)
            if j is None: print(k,q,'|',t.strip())
            else: i=j
