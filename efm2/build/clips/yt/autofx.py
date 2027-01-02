# autofx.py <key> : first draft of the sounds. pop when a card comes, special sounds given as scene.cue=sound:volume
import re,sys
k=sys.argv[1];sp=dict(a.split('=') for a in sys.argv[2:]);VOL=dict(pop=.38,tick=.38,thud=.5,zap=.3,creak=.35,alarm=.3,win=.45,heart=.5,breath=.4,crack=.45,whoosh=.35,bark=.4,fall=.35,wrong=.38,ding=.42);sc=None;out=[];last=''
skip={'part','q','a','b','ans','keep','title','chap'}
for l in open(f'vids/{k}.txt'):
    l=l.strip()
    if l.startswith('@draw'): sc=l.split()[1];n=0;continue
    if '>>' not in l or sc in('exam','recap'):continue
    c=re.findall(r'c(?:@"[^"]*")? (\w+)',l.split('>>')[1])
    for i,x in enumerate(c):
        key=f'{sc}.{x}'
        if key in sp:
            s,v=(sp[key]+':'+str(VOL.get(sp[key],.4))).split(':')[:2];out.append(f'{key} {s} {v}');continue
        if x in skip or (i==0 and len(c)>1):continue
        n+=1;out.append(f"{key} {'pop' if n%4 else 'tick'} .38")
open(f'vids/{k}.fx','w').write('\n'.join(out)+'\n');print(len(out))
