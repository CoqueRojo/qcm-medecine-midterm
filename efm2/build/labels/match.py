"""labels text + OCR words -> box per label; reports what it cannot find"""
import re,json,sys
from difflib import SequenceMatcher as SM
def norm(s): return re.sub(r'[^a-z0-9]','',s.lower())
def sim(a,b):
    if not a or not b: return 0
    if a==b: return 1
    if min(len(a),len(b))<=2: return 0
    return SM(None,a,b).ratio()
def parse(files):
    F=[]
    for f in files:
        for b in ('\n'+open(f).read()).split('\n## ')[1:]:
            L=[l.rstrip() for l in b.split('\n') if l.strip()]
            k,t,c=[x.strip() for x in L[0].split(' | ')]
            g={'k':k,'t':t,'cut':[float(x) for x in c.split(',')],'paint':[],'labs':[]}
            for l in L[1:]:
                if l[0]=='~': g['flood']=1;continue
                if l[0]=='%': g['paint'].append([float(x) for x in l[1:].split(',')]);continue
                hide=l[0]=='!';l=l[1:] if hide else l
                src,_,ans=l.partition(' => ')
                m=re.search(r'\s*@([\d.]+),([\d.]+)',src);at=[float(m[1]),float(m[2])] if m else None
                if m: src=src[:m.start()]
                m=re.search(r'\s*#([\d.,]+)',src);box=[float(x) for x in m[1].split(',')] if m else None
                if m: src=src[:m.start()]
                if box and len(box)!=4: raise SystemExit(k+l)
                g['labs'].append({'s':src.strip(),'a':(ans or src).strip(),'at':at,'box':box,'hide':hide})
            F.append(g)
    return F
_C={}
def dedupe(W):
    o=[]
    for w in sorted(W,key=lambda w:-w[5]):
        n=norm(w[0])
        if not n: continue
        for u in o:
            if norm(u[0])==n and abs(u[1]-w[1])<.012 and abs(u[2]-w[2])<.012: break
        else: o.append(w)
    return o
def find(lab,words,used,asp):
    """asp = W/H : distances measured in heights"""
    T=[norm(x) for x in re.split(r'[\s]+',lab['s']) if norm(x)]
    best=None;cand={t:[(s,w) for s,w in ((sim(t,norm(w[0])),w) for w in words) if s>=.55] for t in set(T)}
    def nxt(prev,first,t):
        o=[]
        h=prev[4]-prev[2]
        for s,w in cand[t]:
            hh=w[4]-w[2];H=max(h,hh,.008);dy=(w[2]+w[4])/2-(prev[2]+prev[4])/2
            gap=(w[1]-prev[3])*asp
            if abs(dy)<.6*H and -.4*H<gap<1.6*H: o.append((s,w))
            elif .6*H<dy<2.4*H and abs((w[1]+w[3])/2-(prev[1]+prev[3])/2)*asp<11*H: o.append((s-.05,w))
        o.sort(key=lambda x:-x[0]);return o[:2]
    def go(i,path,sc,miss):
        nonlocal best
        if i==len(T):
            q=sc/len(T)
            x0=min(w[1] for w in path);y0=min(w[2] for w in path);x1=max(w[3] for w in path);y1=max(w[4] for w in path)
            if lab['at']:
                d=(((x0+x1)/2-lab['at'][0])**2+((y0+y1)/2-lab['at'][1])**2)**.5
                if d>.13: return
                q-=d
            for u in used:
                ox=min(x1,u[2])-max(x0,u[0]);oy=min(y1,u[3])-max(y0,u[1])
                if ox>0 and oy>0 and ox*oy>.4*min((x1-x0)*(y1-y0),(u[2]-u[0])*(u[3]-u[1])): return
            if best is None or q>best[0]: best=(q,[x0,y0,x1,y1],miss,list(path))
            return
        c=nxt(path[-1],path[0],T[i])
        for s,w in c: go(i+1,path+[w],sc+s,miss)
        if miss<1 and len(T)>2: go(i+1,path,sc,miss+1)
    c=sorted(((sim(T[0],norm(w[0])),w) for w in words),key=lambda x:-x[0])
    for s,w in c[:40]:
        if s<.6: break
        go(1,[w],s,0)
    return best
def solve(g):
    d=json.load(open(f"/tmp/lab/ocr/{g['k']}.json"));asp=d['w']/d['h'];c=g['cut'];ins=lambda w,r:r[0]-.004<=w[1] and w[3]<=r[2]+.004 and r[1]-.004<=w[2] and w[4]<=r[3]+.004
    W=[w for w in dedupe(d['t']) if ins(w,c) and not any(ins(w,p) for p in g['paint'])]
    used=[l['box'] for l in g['labs'] if l['box']];bad=[]
    # longest first so that "Trochlea" does not take a word of a longer label
    for l in sorted(g['labs'],key=lambda l:-len(l['s'])):
        if l['box']: l['how']='man';continue
        b=find(l,W,used,asp)
        if not b or b[0]<.72: bad.append((l['s'],b and round(b[0],2)));continue
        l['box']=b[1];used.append(b[1]);l['how']='ocr';l['q']=round(b[0],2)
        if b[2] or b[0]<.8: l['weak']=1
    return bad
from PIL import Image
def manual(F):
    G={g['k']:g for g in F}
    for l in open('/tmp/lab/man.txt').read().strip().split('\n'):
        a,*r=l.split('|');k,j,z,b=a.split();j=int(j);z=float(z);b=[float(v)*z for v in b.split(',')];n=int(r[1]) if len(r)>1 else 0
        W,H=Image.open(f'/tmp/lab/crop/{k}.png').size;q=min(964/W,754/H,1);w,h=W*q,H*q;x0=j%2*970+3;y0=j//2*760+3
        m=[x for x in G[k]['labs'] if x['s']==r[0]]
        assert len(m)>n,(k,r)
        assert len(r)>1 or len(m)==1,(k,r,'dup')
        m[n]['box']=[(b[0]-x0)/w,(b[1]-y0)/h,(b[2]-x0)/w,(b[3]-y0)/h]
CUT0={}
def sheetfix(F):
    # boxes read on the review sheets; CUT0 = cut used when that sheet was drawn
    import os
    G={g['k']:g for g in F};C=json.load(open('/tmp/lab/cut0.json')) if os.path.exists('/tmp/lab/cut0.json') else {}
    for l in open('/tmp/lab/fix.txt').read().strip().split('\n'):
        a,*r=l.split('|');k,b=a.split();b=[float(v) for v in b.split(',')];g=G[k];c=C.get(k,g['cut']);n=int(r[1]) if len(r)>1 else 0
        W,H=Image.open(f'/tmp/lab/crop/{k}.png').size;w,h=(c[2]-c[0])*W,(c[3]-c[1])*H;s=min(1300/w,1300/h,1);w1,h1=round(w*s),round(h*s);q=min(715/w1,770/h1,1);w1*=q;h1*=q
        ox=b[0]//1000*1000+4;oy=b[1]//800*800+26
        m=[x for x in g['labs'] if x['s']==r[0]];assert len(m)>n,(k,r)
        m[n]['how']='man';m[n]['box']=[c[0]+(b[0]-ox)/w1*(c[2]-c[0]),c[1]+(b[1]-oy)/h1*(c[3]-c[1]),c[0]+(b[2]-ox)/w1*(c[2]-c[0]),c[1]+(b[3]-oy)/h1*(c[3]-c[1])]
def job(g):
    b=solve(g);return g,b
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    F=parse([f'/tmp/lab/L/{c}.txt' for c in (sys.argv[1] if len(sys.argv)>1 else 'abcdefg')])
    manual(F);sheetfix(F);n=m=wk=0;out=[]
    with ProcessPoolExecutor(4) as e:
        for g,b in e.map(job,F):
            out.append(g);n+=len(g['labs']);m+=len(b);w=[l['s'] for l in g['labs'] if l.get('weak')];wk+=len(w)
            if b or w: print(g['k'],'MISS',b,'WEAK',w)
    json.dump(out,open('/tmp/lab/solved.json','w'))
    print(n,'labels',m,'missing',wk,'weak')
