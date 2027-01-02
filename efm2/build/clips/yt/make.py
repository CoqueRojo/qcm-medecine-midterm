"""python make.py <vids/key.txt ...> : text -> out/<key>.json + .wav. Voice kept in out/voice/ by sentence, so a change re-speaks only the new sentences.
--dry: no voice, estimated times (to look at the pictures first)."""
import sys, re, json, os, hashlib, subprocess, numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'tools'))
SR=24000; dry='--dry' in sys.argv; files=[a for a in sys.argv[1:] if a[0]!='-']
BX={}
for f in json.load(open('boxes.json')):
    a,b,c,d=f['cut']; BX[f['k']]={l['s']:{**l,'box':[(l['box'][0]-a)/(c-a),(l['box'][1]-b)/(d-b),(l['box'][2]-a)/(c-a),(l['box'][3]-b)/(d-b)]} for l in reversed(f['labs'])}
import glob
SF={}
for p in glob.glob('sf/*.json'):
    for i,L in json.load(open(p)).items(): SF[os.path.basename(p)[:-5]+'-'+i]={l[0]:{'box':l[1:5],'n':l[5]} for l in reversed(L)}
SP=[(r'rrhoea','rrhea'),(r'umour','umor'),(r'olour','olor'),(r'entre\b','enter'),(r'aemi','emi'),(r'ischaem','ischem'),(r'oedema','edema'),(r'pnoea','pnea'),(r'haem','hem'),(r'Haem','Hem'),(r'haeo','heo'),(r'ynaec','ynec'),(r'(\d) ?%',r'\1 percent'),(r'(\d) ?mm\b',r'\1 millimeters'),(r'(\d) ?cm\b',r'\1 centimeters'),(r'(\d) ?ml\b',r'\1 milliliters'),(r'(\d) ?°',r'\1 degrees'),(r'litres',r'liters'),(r'\bfibres?\b',lambda m:m[0].replace('fibre','fiber'))]
ROM={'I':'one','II':'two','III':'three','IV':'four','V':'five','VI':'six','VII':'seven','VIII':'eight','IX':'nine','X':'ten','XI':'eleven','XII':'twelve'}
def spoken(s):
    s=re.sub(r'\{([^|}]*)\|([^}]*)\}',r'\2',s)
    for a,b in SP: s=re.sub(a,b,s)
    s=re.sub(r'\b(nerve|nerves|cranial nerve|and|or|to|layer|segment|type) (XII|XI|IX|X|VIII|VII|VI|IV|V|III|II|I)\b',lambda m:m[1]+' '+ROM[m[2]],s)
    s=re.sub(r'\b([CTLS])(\d+)\b',r'\1 \2',s); return s
shown=lambda s: re.sub(r'\{([^|}]*)\|([^}]*)\}',r'\1',s)
K=G=None
def say(s):
    global K,G
    h=hashlib.md5((s+'v1').encode()).hexdigest()[:14]; p=f'out/voice/{h}.npy'
    if os.path.exists(p): return np.load(p).astype(np.float32)/32767
    if dry: return np.zeros(int(SR*(len(s)/15.5+.35)),np.float32)
    if K is None:
        from kokoro_onnx import Kokoro; import onnxruntime as ort; from g2p import make
        so=ort.SessionOptions(); so.intra_op_num_threads=int(os.environ.get('THREADS',4)); K=Kokoro.from_session(ort.InferenceSession('kokoro-v1.0.onnx',so,providers=['CPUExecutionProvider']),'voices-v1.0.bin'); G=make()
    a,_=K.create(G(s)[0],voice='af_heart',speed=1.0,is_phonemes=True,trim=False); a=a.astype(np.float32); e=np.abs(a)>.006; x,y=max(0,e.argmax()-480),len(a)-max(0,e[::-1].argmax()-1200); a=a[x:y].copy(); a[:120]*=np.linspace(0,1,120); a[-120:]*=np.linspace(1,0,120); a*=.89/max(.3,np.abs(a).max())
    os.makedirs('out/voice',exist_ok=True); np.save(p,(a*32767).astype(np.int16)); return a
def g2(s):
    global G
    if G is None:
        from g2p import make; G=make()
    return G(s)[0]
W8=lambda p: len(p.replace(' ',''))+3.5*sum(p.count(c) for c in ',.;:!?—')
def when(spk,n,q,cap=1):
    "second at which the sentence (n samples) says q: whole phrase, else its first word found; None = not said"
    lo=spk.lower(); q=re.sub(r'[*]|\(.*?\)','',shown(q)).split('|')[0].strip().lower(); i=-1
    for w in [q,q.rstrip('s')]+[w for w in re.findall(r"[a-zà-ü0-9'-]+",q) if len(w)>3 or w.isdigit()]+[w[:6] for w in re.findall(r'[a-z]+',q) if len(w)>7]:
        m=re.search(r'\b'+re.escape(w),lo) if w else None
        if m: i=m.start(); break
    if i<0:
        r=re.search(r'\b(xii|xi|ix|x|viii|vii|vi|iv|v|iii|ii|i)$',q)
        if r:
            c=dict(zip('i ii iii iv v vi vii viii ix x xi xii'.split(),'first|one second|two third|three fourth|four fifth|five sixth|six seventh|seven eighth|eight ninth|nine tenth|ten eleventh|eleven twelfth|twelve'.split()))[r[1]]
            m=re.search(rf'\b({c})\b',lo); i=m.start() if m else -1
    if i<0: return None
    f=i/len(spk) if dry else W8(g2(spk[:i].strip()+' ') if spk[:i].strip() else '')/max(1,W8(g2(spk)))
    return min(f,cap)*n/SR
CRED={'ef/'+k:v for k,v in json.load(open('cred.json')).items()} if os.path.exists('cred.json') else {}
def build(f):
    key=os.path.basename(f)[:-4]; D={'k':key,'S':[]}; buf=[np.zeros(int(.6*SR),np.float32)]; pos=[len(buf[0])]; S=None; words=0; PN=[0]
    def put(a): buf.append(a); pos[0]+=len(a)
    for n,raw in enumerate(open(f),1):
        r=re.sub(r'\s*>>$','',raw.strip())
        if not r or r[0]=='%': continue
        if r[0]=='!': k,v=r[1:].split(':',1); D[k.strip()]=v.strip(); continue
        if r[0]=='@':
            if S: put(np.zeros(int(.55*SR),np.float32))
            m=r[1:].split('|'); w=m[0].split(); S={'k':w[0],'t':0 if not D['S'] else round(pos[0]/SR-.3,3),'L':[],'id':f's{len(D["S"])}'}; D['S'].append(S)
            if len(m)>1 and m[1].strip(): S['h']=m[1].strip()
            if S['k']=='vs': S['h'],S['l'],S['r']=m[0][2:].strip(),m[1].strip(),m[2].strip(); continue
            S['pn']=PN[0]
            if S['k']=='part': PN[0]=S['n']=int(w[1]); S.pop('h',None); continue
            if S['k']=='table':
                S['co']=[q.strip() for q in m[2:]]
                for x in w[1:]:
                    if x.startswith('w='): S['w0']=float(x[2:])
                continue
            if S['k']=='bars':
                if len(w)>1 and w[1]!='-': S['un']=w[1].replace('_',' ')
                if len(w)>2: S['mx']=float(w[2])
                continue
            if S['k']=='plot':
                S['rg']=[float(q) for q in w[1].split(',')]; S['xn']=m[2].strip(); S['yn']=m[3].strip()
                if 'str' in w: S['str']=1
                continue
            if S['k'] in('stage','flow','tf'): continue
            for x in w[1:]:
                if x.startswith('c='): S['c']=[float(q) for q in x[2:].split(',')]
                elif x.startswith('mask='): S['mk']=[float(q) for q in x[5:].split(',')]
                elif x in('w','num','steps','dk','cut'): S[x]=1
                elif x.startswith('bk='): S['bk']=x[3:]
                elif S['k']=='draw': S['f']=x
                else:
                    S['im']=x if '/' in x else f'sf/{x}.png' if x in SF else f'labels/{x}.webp'; b=SF.get(x) or BX.get(x)
                    if '/' not in x: assert x in SF or b,(key,n,'no figure',x)
                    S['_b']=b or {}
            if S.get('im') in CRED: S['cr']='Photo: '+CRED[S['im']]
            continue
        text,*ac=r.split(' >> '); ac=[a.strip() for a in ' >> '.join(ac).split(' && ')] if ac else []; acts=[]; spk=spoken(text); words+=len(spk.split())
        a=say(spk); t=pos[0]/SR; put(a)
        for x in ac:
            x=re.sub(r'^([IMVXPABtCNWwObm])\s+([^@"]*?)@("[^"]+"|[\d.]+)\s*(.*)$',r'\1@\3 \2 \4',x)
            m=re.match(r'(\S)(?:@([\d.]+|"[^"]+"))?\s*(.*)$',x); k,d,v=m[1],m[2] or '',m[3]; given=bool(d)
            if d[:1]=='"':
                d=when(spk,len(a),spoken(d[1:-1])); d is None and print('  WORD?',key,n,x,'<<',spk[:90]); d=max(.01,(d or .5)-.12)
                if d<1.01: d=1.011
            else: d=float(d or 0)
            if d and d<1.01: d=d*len(a)/SR      # @0.4 = at 40 % of the sentence
            if k=='H':
                S.setdefault('B',{})
                for q in v.split(';'):
                    q=q.strip(); l=S['_b'].get(q) or next((l for s,l in S['_b'].items() if (l.get('a') or '').lower()==q.lower() or s.lower()==q.lower()),None) or next((l for s,l in S['_b'].items() if s.lower().startswith(q.lower())),None)
                    assert l,(key,n,q,'not in',S['im'],list(S['_b']))
                    b=l['box']; S['B'][q]=[round(z,4) for z in b]+[l.get('n') or 1]
            if k=='H' and not given:      # each label lights up on its own name
                last=0
                for q in v.split(';'):
                    z=when(spk,len(a),q); last=max(0,z-.15) if z is not None else last; acts.append(['H',q.strip()]+([round(last,2)] if last>.05 else []))
                continue
            if (k in 'N+yxLRT' or (S['k']=='stage' and k in 'IAtB' and '|' in v+('|' if k=='t' else ''))) and not given and v!='TITLE':
                q=v
                if S['k']=='stage': q=v.split(None,1)[1] if k=='t' else v.split('|',1)[1]
                elif S['k']=='flow': q=re.sub(r'^\w+(;\w+=[^\s;:]+)*:\s*','',v)
                z=when(spk,len(a),q,.55) if q.strip() else None; d=max(0,z-.2) if z else 0
            acts.append([k,v]+([round(d,2)] if d>.05 else []))
        for i,q in enumerate(acts):      # rings and paths without a time follow the label or the note they go with
            if q[0] in 'OWw' and len(q)==2:
                d=next((p[2] if len(p)>2 else 0 for p in reversed(acts[:i]) if p[0]=='H'),None)
                if d is None: d=next((p[2] if len(p)>2 else 0 for p in acts if p[0]=='N'),0)
                if d: q.append(d)
        S['L'].append({'t':round(t,2),'e':round(pos[0]/SR,2),'x':shown(text),'sp':spk,'a':acts,'c':len(S['L'])})
        pz=next((float(q[1]) for q in acts if q[0]=='p'),None)
        put(np.zeros(int((pz if pz is not None else 3.2 if S['k']=='quiz' and any(q[0]=='?' for q in acts) else 2.2 if S['k']=='tf' and any(q[0]=='?' for q in acts) else .8 if text.endswith('?') else .7 if S['k']=='tf' else .44)*SR),np.float32))
    put(np.zeros(int(9*SR),np.float32)); x=np.concatenate(buf); D['dur']=round(len(x)/SR,2)
    for S in D['S']: S.pop('_b',None)
    json.dump(D,open(f'out/{key}.json','w'),ensure_ascii=False,separators=(',',':'))
    if not dry: subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-',f'out/{key}.wav'],input=x.astype('<f4').tobytes(),check=True)
    print(key,f"{D['dur']/60:.2f} min",words,'words',len(D['S']),'scenes',flush=True)
for f in files: build(f)
