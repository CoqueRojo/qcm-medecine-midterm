"""align.py <key> : word times from the real pauses of the voice -> out/<key>.tl.json (scenes, lines, words, cues)"""
import sys,json,re,numpy as np,soundfile as sf
sys.argv,key=[sys.argv[0]],sys.argv[1]
import make as M
D=json.load(open(f'out/{key}.json')); x,sr=sf.read(f'out/{key}.wav',dtype='float32')
W8=M.W8; g2=M.g2
raw=[l.strip() for l in open(f'vids/{key}.txt') if l.strip() and l[0] not in '!@%']
lines=[l for S in D['S'] for l in S['L']]; assert len(raw)==len(lines)
def words(l):
    a=x[int(l['t']*sr):int(l['e']*sr)]; n=len(a)/sr; h=int(.01*sr); e=np.sqrt(np.array([np.mean(a[i:i+h]**2) for i in range(0,len(a)-h,h)])+1e-12)
    q=e<.012; gaps=[]; i=0
    while i<len(q):
        if q[i]:
            j=i
            while j<len(q) and q[j]: j+=1
            if j-i>=7 and i>5 and j<len(q)-3: gaps.append((i*.01,j*.01))
            i=j
        else: i+=1
    toks=l['sp'].split(); segs=[[]]
    for t in toks:
        segs[-1].append(t)
        if re.search(r'[,.;:!?]$',t): segs.append([])
    segs=[s for s in segs if s]; L=[max(1,len(g2(' '.join(s)).replace(' ',''))) for s in segs]; K=len(segs)-1
    tot=sum(L); sil=sum(b-a for a,b in gaps); rate=(n-min(sil,.6*n))/tot; miss=[.5 if s[-1][-1] in '.!?;:' else .12 for s in segs]
    # nodes (k,g): boundary k (after segment k-1) sits on gap g ; start (0,-1), end (K+1, len(gaps))
    G=[(0,0)]+gaps+[(n,n)]; N=len(G)-1; P=[0]+list(np.cumsum(L)); best={(0,0):(0,None)}
    for k in range(1,K+2):
        for gi in range(1,N+1):
            if (k==K+1)!=(gi==N): continue
            c=[]
            for (pk,pg),(v,_) in best.items():
                if pk<k and pg<gi:
                    d=G[gi][0]-G[pg][1]-sum(b-a for a,b in G[pg+1:gi])*.5; w=rate*(P[k]-P[pk]); c.append((v+(d-w)**2/w+sum(miss[pk:k-1])-.5*(G[gi][1]-G[gi][0] if gi<N else 0),(pk,pg)))
            if c: best[(k,gi)]=min(c)
    node=(K+1,N); ch=[]
    while node: ch.append(node); node=best[node][1]
    ch=ch[::-1]; b=[];e2=[]
    for (k0,g0),(k1,g1) in zip(ch,ch[1:]):
        u,v=G[g0][1],G[g1][0]; w=np.array(L[k0:k1],float)+1.5; c=np.cumsum([0]+list(w))/w.sum()*(v-u)+u; b+=list(c[:-1]); e2+=list(c[1:])
    out=[]
    for s,u,v in zip(segs,b,e2):
        w=[max(1,len(g2(t).strip())) +.6 for t in s]; c=np.cumsum([0]+w)/sum(w)*(v-u)+u
        out+=[[t,round(l['t']+float(q),3)] for t,q in zip(s,c)]
    return out
cues={}; T={'dur':D['dur'],'title':D['title'],'S':[]}; i=0
for S in D['S']:
    R={'id':S['f'],'t':S['t'],'L':[]}; T['S'].append(R); cu=R['c']={}
    for l in S['L']:
        W=words(l); r=raw[i]; i+=1; ac=r.split(' >> ')[1].split(' && ') if ' >> ' in r else []
        for a in ac:
            m=re.match(r'c(?:@"([^"]+)")?\s+(\w+)$',a.strip())
            if not m: assert a.strip()[0]=='p',a; continue
            t=l['t']
            if m[1]:
                q=re.findall(r"[\w'-]+",m[1].lower()); ws=[re.sub(r"[^\w'-]",'',w[0].lower()) for w in W]
                p=next((j for j in range(len(ws)) if ws[j:j+len(q)]==q or (len(q)==1 and ws[j].split("-")[0]==q[0])),None); assert p is not None,(m[1],ws); t=W[p][1]
            assert m[2] not in cu,(S['f'],m[2]); cu[m[2]]=round(t,3)
        # shown words: same number of words as the spoken ones, else spread
        sh=l['x'].split(); w=[[a,b[1]] for a,b in zip(sh,W)] if len(sh)==len(W) else [[a,W[min(len(W)-1,round(k*len(W)/len(sh)))][1]] for k,a in enumerate(sh)]
        R['L'].append({'t':l['t'],'e':l['e'],'w':w})
json.dump(T,open(f'out/{key}.tl.json','w'),ensure_ascii=False,separators=(',',':')); print(T['dur'],sum(len(S['c']) for S in T['S']),'cues')
