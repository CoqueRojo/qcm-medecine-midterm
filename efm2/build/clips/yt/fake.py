# fake.py <key> : a guessed timing (no voice yet), only to look at the scenes
import re,sys,json
k=sys.argv[1];t=.3;S=[];cur=None;title=''
for l in open(f'vids/{k}.txt'):
    l=l.strip()
    if not l: continue
    if l.startswith('!title:'): title=l[7:].strip(); continue
    if l[0]=='!': continue
    if l.startswith('@draw'):
        cur={'id':l.split()[1],'t':0 if not S else round(t-.3,3),'L':[],'c':{}}; S.append(cur); continue
    txt,_,cu=l.partition('>>'); txt=re.sub(r'\{([^|}]*)\|[^}]*\}',r'\1',txt).strip(); a=t; w=[]
    for x in txt.split():
        w.append([x,round(t,3)]); t+=.13+.045*len(x)+(.45 if x[-1] in '.?!' else .2 if x[-1] in ',:' else 0)
    cur['L'].append({'t':round(a,3),'e':round(t-.25,3),'w':w}); low=[re.sub(r'[^\w ]','',x[0].lower()) for x in w]
    for c in cu.split('&&'):
        c=c.strip()
        m=re.match(r'c@"([^"]+)" (\w+)',c)
        if m:
            q=[re.sub(r'[^\w ]','',z) for z in m[1].lower().split()]
            i=next((i for i in range(len(low)) if low[i:i+len(q)-1]==q[:-1] and low[i+len(q)-1:i+len(q)] and low[i+len(q)-1].startswith(q[-1][:4])),0); cur['c'][m[2]]=w[i][1]
        elif c.startswith('c '): cur['c'][c.split()[1]]=round(a,3)
        elif c.startswith('p '): t+=float(c.split()[1])
    t+=.15
json.dump({'dur':round(t,2),'title':title,'S':S},open(f'out/{k}.tl.json','w'));print(k,round(t))
