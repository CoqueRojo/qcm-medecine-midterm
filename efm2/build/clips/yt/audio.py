"""audio.py <key> : voice + soft music + small sounds, all made here (no borrowed music) -> out/<key>.mix.wav"""
import sys,json,re,os,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,sosfiltfilt,resample_poly
key=sys.argv[1]; SR=48000; T=json.load(open(f'out/{key}.tl.json')); N=int(T['dur']*SR); C={S['id']:S['c'] for S in T['S']}; S0={S['id']:S['t'] for S in T['S']}; rnd=np.random.default_rng(4)
v,sr=sf.read(f'out/{key}.wav',dtype='float32'); v=resample_poly(v,2,1)[:N]; v=np.pad(v,(0,N-len(v)))
hp=lambda x,f,o=2:sosfilt(butter(o,f,'hp',fs=SR,output='sos'),x); lp=lambda x,f,o=2:sosfilt(butter(o,f,'lp',fs=SR,output='sos'),x); bp=lambda x,a,b:sosfilt(butter(2,[a,b],'bp',fs=SR,output='sos'),x)
v=hp(v,75); v=v+.18*bp(v,2500,5200)+.12*bp(v,110,240)
env=np.sqrt(sosfiltfilt(butter(1,18,'lp',fs=SR,output='sos'),v**2).clip(1e-9)); th=.11; g=np.where(env>th,(env/th)**(-.35),1); v=v*g; v*=.8/np.abs(v).max()
# --- music: slow chords, soft plucks ; one colour for each part
def note(m): return 440*2**((m-69)/12)
def pad(fr,d):
    t=np.arange(int(d*SR))/SR; x=sum(a*np.sin(2*np.pi*fr*k*(1+dt)*t+p) for k,a in((1,1),(2,.32),(3,.1)) for dt,p in((-.0016,0),(.0019,1.3))); e=np.minimum(1,t/1.4)*np.minimum(1,(d-t)/1.6); return x*e
def pluck(fr,d=1.6):
    t=np.arange(int(d*SR))/SR; return (np.sin(2*np.pi*fr*t)*np.exp(-t*3.6)+.35*np.sin(2*np.pi*fr*2*t)*np.exp(-t*6)+.12*np.sin(2*np.pi*fr*3.99*t)*np.exp(-t*14))*np.minimum(1,t/.004)
M=np.zeros((N+SR*12,2)); BAR=60/76*4
PROG=[[48,55,64,67,74],[45,52,60,64,71],[41,53,60,64,69],[43,50,59,62,69]]; PAT=[0,2,4,3,1,3,2,4]
def add(B,x,t,pan=0,gn=1):
    i=int(t*SR); 
    if i<0 or i>=len(B): return
    x=x[:len(B)-i]; B[i:i+len(x),0]+=x*gn*np.cos((pan+1)*np.pi/4); B[i:i+len(x),1]+=x*gn*np.sin((pan+1)*np.pi/4)
part=lambda t:sum(t>=s for k,s in S0.items() if 'part' in C[k])
cache={}
for b in range(int(T['dur']/BAR)+1):
    t=b*BAR; p=part(t+.5); ch=[n+[0,0,2,-3,0,2,-3,0,2,0,0][p] for n in PROG[b%4]]
    for j,n in enumerate(ch):
        k=('p',n); cache.setdefault(k,pad(note(n),BAR+1.6)); add(M,cache[k],t-.2 if t>.2 else t,(-.5,.4,-.2,.5,0)[j],.05 if j else .085)
    quiet=any(S0[q]-.2<=t+BAR/2<S0[q]+(T['S'][[s['id'] for s in T['S']].index(q)+1]['t']-S0[q]) for q in('quiz1',))
    if not quiet and b%8!=7:
        for i,q in enumerate(PAT):
            if (b+i)%5==4: continue
            n=ch[q]+12; k=('q',n); cache.setdefault(k,pluck(note(n))); add(M,cache[k],t+i*BAR/8+rnd.uniform(0,.012),(-.35,.35)[i%2],.05*(1 if i%2==0 else .65))
M=M[:N]; M=np.stack([lp(M[:,c],2600) for c in(0,1)],1)
# room for the music: short echoes
E=M.copy()
for d,a in((.19,.22),(.37,.16),(.61,.1)): k=int(d*SR); E[k:]+=a*M[:-k][:,::-1]
M=E/np.abs(E).max()
# --- small sounds
F=np.zeros((N+SR*4,2)); tt=lambda d:np.arange(int(d*SR))/SR
def whoosh(d=.9,a=300,b=2600):
    t=tt(d); x=rnd.normal(size=len(t)); y=np.zeros(len(t)); H=2048; w=np.hanning(H)
    for i in range(0,len(t)-H,H//2):
        f=a*(b/a)**np.sin(np.pi*i/len(t)); X=np.fft.rfft(x[i:i+H]*w); q=np.fft.rfftfreq(H,1/SR); y[i:i+H]+=np.fft.irfft(X*np.exp(-((np.log2(q.clip(20)/f))/.55)**2))
    return y/np.abs(y).max()*np.sin(np.pi*t/d)**1.4
def popS(f=620): t=tt(.13); return np.sin(2*np.pi*(f*t+f*2.2*t*t))*np.exp(-t*38)*np.minimum(1,t/.002)
def ding(fs=(784,1175,1568)):
    t=tt(1.3); return sum(np.roll(np.sin(2*np.pi*f*t)*np.exp(-t*4.5)*np.minimum(1,t/.003),int(i*.085*SR))*(t>i*.085) for i,f in enumerate(fs))/2.2
def wrong(): t=tt(.5); return lp(sum(np.sign(np.sin(2*np.pi*f*t)) for f in(196,185)),900)*np.minimum(1,t/.01)*np.exp(-t*5)*.45
def thud(f=70): t=tt(.4); return (np.sin(2*np.pi*(f*t+30*np.exp(-t*20)/20))*np.exp(-t*13)+.3*lp(rnd.normal(size=len(t)),900)*np.exp(-t*40))
def splash(): t=tt(1.3); return bp(rnd.normal(size=len(t)),500,5200)*np.minimum(1,t/.02)*np.exp(-t*4.2)*.9
def tick(): t=tt(.05); return np.sin(2*np.pi*1500*t)*np.exp(-t*120)
def bub(): 
    t=tt(.12); return np.sin(2*np.pi*(320*t+1500*t*t))*np.exp(-t*24)*np.minimum(1,t/.004)
def plane(d): t=tt(d); return (lp(rnd.normal(size=len(t)),420,4)*2.2+.12*np.sin(2*np.pi*(96+6*t)*t))*np.minimum(1,t/.8)*np.minimum(1,(d-t)/1.0)
P=lambda x,t,g=1,pan=0:add(F,x,t,pan,g)
for k,c in C.items():
    if 'part' in c: L=T['S'][[s['id'] for s in T['S']].index(k)]['L']; P(whoosh(),S0[k]-.1,.5); P(ding((523,784)),S0[k]+.2,.22); P(whoosh(.8,500,3200),L[1]['t']-.6,.36)
def pops(SK,skip):
    for k,c in C.items():
        if k in skip: continue
        last=-9
        for q,t in sorted(c.items(),key=lambda z:z[1]):
            if q in SK or t-last<.55: continue
            P(popS(560+40*(len(q)%5)),t,.13,(-.2,.2)[len(q)%2]); last=t
def quizzes(good):
    z=C['quiz1']; [P(popS(),z[q],.3) for q in z if q!='ans']; [P(tick(),z['ans']-3.05+i,.3) for i in range(3)]; P(ding(),z['ans'],.4)
    z=C['exam']
    for i in range(1,6): P(popS(),z[f'q{i}']-.2,.25); [P(tick(),z[f'a{i}']-2.3+j*.8,.28) for j in range(3)]; P(ding() if i in good else wrong(),z[f'a{i}']-.02,.38 if i in good else .3)
    z=C['recap']; [P(popS(500+60*i),z[f'k{i}']-.2,.32) for i in range(1,6)]
def squish(): t=tt(.35); return bp(rnd.normal(size=len(t)),250,1500)*np.minimum(1,t/.01)*np.exp(-t*13)+.5*np.sin(2*np.pi*(190*t-160*t*t))*np.exp(-t*11)
def bark():
    t=tt(.24); f=430*np.exp(-t*5)+170; ph=2*np.pi*np.cumsum(f)/SR; return bp(sum(np.sin(ph*k)/k for k in range(1,9))+.5*rnd.normal(size=len(t)),350,2600)*np.minimum(1,t/.008)*np.exp(-t*13)
def snore(): t=tt(1.5); return lp(rnd.normal(size=len(t))*(1+.8*np.sign(np.sin(2*np.pi*26*t))),520)*np.sin(np.pi*t/1.5)**2
def alarmS(): t=tt(.9); return lp(np.sin(2*np.pi*(620*t+90/6/6.28*np.sin(2*np.pi*3*t)*2)),2500)*np.minimum(1,t/.03)*np.exp(-t*2.5)
def zap(): t=tt(.4); return bp(rnd.normal(size=len(t)),900,6000)*np.exp(-t*9)*np.minimum(1,t/.004)
def fx_immune():
    g=lambda s,q:C[s][q]
    h=C['hook']; P(whoosh(1.1,250,1500),h['inside']-.6,.35); P(thud(90),S0['hook']+.7,.6); P(ding((523,659)),h['fine'],.25); P(whoosh(1.3,200,2200),h['title']-.5,.45); P(ding((523,659,784)),h['title']+.05,.28)
    [P(popS(700+60*(i%4)),g('sold','shoot')+i*.07,.13,(-.4,.4)[i%2]) for i in range(20)]
    [P(popS(480+50*i),g('bridge','multi')+.1+i*.5,.3) for i in range(6)]
    P(squish(),g('sold','perf'),.5); P(whoosh(.9,1800,300),g('sold','apo')-.4,.3); [P(ding((784,1175)),g('eight',q)-.1,.24) for q in('eight','f8','e8')]
    P(snore(),g('dog','sleep')+.1,.5); [P(bark(),g('dog','bark')-.1+i*.42,.75) for i in range(3)]; P(squish(),g('dog','bite')+.1,.5); P(bark()*.6,g('dog','bite')+.5,.5)
    P(zap(),g('weak','hiv')+.8,.35); P(thud(60),g('allergy','bomb')-.1,.5); P(thud(45),g('allergy','open'),.8); P(zap(),g('allergy','open'),.4); P(whoosh(.8,1800,300),g('allergy','press')-.2,.3); P(whoosh(.6),g('allergy','adr')-.4,.35); P(ding((523,659,784)),g('allergy','fix2')+.2,.28)
    P(whoosh(.8,1600,300),g('tumor','hide')-.1,.3); P(squish(),g('tumor','nk')+.6,.6); P(thud(80),g('tumor','brake')+.7,.6); P(ding((587,880)),g('tumor','immu')+.4,.28); P(whoosh(1,300,2600),g('volume','up')-.2,.35); P(whoosh(1,2600,300),g('volume','down')-.2,.35)
    [P(tick(),g('volume',q)+i*.18,.3) for q in('k1','k2','k3') for i in range(4)]
    P(ding((523,659,784,1047)),g('end','awake')+2.1,.3)
    for s,q,f,a in EX: P(f(),g(s,q),a)
    pops({'part'},('hook','quiz1','exam','recap','dog','volume')); quizzes((3,5))
EX=[('shout','shouts',alarmS,.45),('shout','tnf',alarmS,.35),('eat','din',squish,.55),('eat','close',squish,.3),('eat','burn',zap,.4),('comp','ala',alarmS,.4),('comp','burst',squish,.6),('comp','hole',thud,.5),('virus','warn',alarmS,.35),('virus','kills',squish,.6),('roll','stops',thud,.4)]
def creak(): t=tt(.35); return bp(rnd.normal(size=len(t))*(1+np.sign(np.sin(2*np.pi*70*t))),600,2400)*np.sin(np.pi*t/.35)
def fx_vestib():
    g=lambda s,q:C[s][q]
    [P(whoosh(.62,250,1900),g('hook','turn')+.2+i*.6,.2,(-.5,.5)[i%2]) for i in range(int((g('hook','stop')-g('hook','turn')-.3)/.6))]; P(creak(),g('hook','stop')-.05,.4); P(thud(80),g('hook','stop'),.5); P(whoosh(2.2,200,900),g('hook','room')-.4,.35)
    P(whoosh(1,300,2200),g('hook','drop')-.7,.3); [P(bub(),g('hook','drop')-.1+i*.17,.35,(-.4,.4)[i%2]) for i in range(5)]; P(whoosh(1.3,200,2200),g('hook','title')-.5,.4); P(ding((523,659,784)),g('hook','title')+.05,.28)
    P(whoosh(1.6,150,700),g('boat','boat')-.2,.4); P(whoosh(1.8,150,700),g('boat','eyes'),.35); P(wrong(),g('boat','no'),.25)
    P(whoosh(1.4,200,1200),g('canal','turn')-.2,.35); [P(bub(),g('canal','late')+i*.25,.3) for i in range(3)]; P(whoosh(.5,400,1500),g('canal','push'),.25); P(ding((784,)),g('canal','speak')-.1,.25); P(creak(),g('canal','stop')-.1,.4); P(thud(80),g('canal','stop'),.45); [P(bub(),g('canal','cont')+i*.2,.35) for i in range(4)]; P(ding((523,659,784)),g('canal','why'),.28)
    [P(tick(),g('stones','cry')+.1+i*.06,.22,(-.4,.4)[i%2]) for i in range(14)]; P(whoosh(.9,300,1200),g('stones','slide')-.4,.35); P(whoosh(1,200,2400),g('stones','car'),.35); [P(thud(46),g('stones','sound')+.3+i*.45,.7) for i in range(5)]
    [P(popS(600),g('pushpull',q)-.3,.25) for q in('n180','n10','opp')]; [P(creak(),g('pushpull','saw')+.1+i*1.4,.22) for i in range(2)]
    P(ding((659,880)),g('nerve','ps'),.28); [P(whoosh(.45,350,1600),g('vor','shake')-.1+i*.45,.18,(-.4,.4)[i%2]) for i in range(4)]; P(ding((659,880)),g('vor','still')+.1,.25); P(whoosh(.9,300,2600),g('vor','cable')-.1,.3)
    P(tick(),g('ino','cut')+.1,.7); P(thud(110),g('ino','cut')+.25,.4); [P(popS(500),g('ino','jump')+i/1.7,.16) for i in range(3)]; [P(bub(),g('signs','warm')+i*.2,.3) for i in range(6)]
    P(whoosh(1.8,200,900),S0['end'],.3); P(ding((523,659)),g('end','stop'),.25); P(ding((523,659,784,1047)),g('end','stop')+2.1,.3)
    pops({'part'},('hook','quiz1','exam','recap','boat','end')); quizzes((3,5))
if key=='immune': fx_immune()
elif key=='vestib': fx_vestib()
elif os.path.exists(f'vids/{key}.fx'):   # lines: scene.cue+d sound gain [times step]
    Z=dict(whoosh=whoosh,deepw=lambda:whoosh(1.3,200,1500),fall=lambda:whoosh(1,2200,250),rise=lambda:whoosh(1,250,2400),swish=lambda:whoosh(.55,350,1700),ding=lambda:ding((659,880)),win=lambda:ding((523,659,784,1047)),wrong=wrong,thud=lambda:thud(75),boom=lambda:thud(48),splash=splash,tick=tick,bub=bub,squish=squish,snore=snore,alarm=alarmS,zap=zap,creak=creak,bark=bark,pop=popS,beep=lambda:np.sin(2*np.pi*980*tt(.12))*np.minimum(1,tt(.12)/.005)*np.minimum(1,(.12-tt(.12))/.02)*.5,heart=lambda:np.concatenate([thud(58),thud(48)[:int(.3*SR)]*.7])[:int(.7*SR)],breath=lambda:whoosh(1.6,260,900),roar=lambda:lp(rnd.normal(size=int(1.4*SR))*(1+.9*np.sin(2*np.pi*34*tt(1.4))),700)*np.sin(np.pi*tt(1.4)/1.4)**.7*1.6,siren=lambda:np.sin(2*np.pi*np.cumsum(650+250*np.sin(2*np.pi*.7*tt(2.6)))/SR)*np.sin(np.pi*tt(2.6)/2.6)*.5,fire=lambda:lp(rnd.normal(size=int(2*SR)),1100)*(1+(rnd.random(int(2*SR))>.9995)*9)*np.sin(np.pi*tt(2)/2)*.8)
    skip=['hook','quiz1','exam','recap']; h=C['hook']; P(whoosh(1.3,200,2200),h['title']-.5,.42); P(ding((523,659,784)),h['title']+.05,.28)
    for l in open(f'vids/{key}.fx'):
        q=l.split()
        if not q: continue
        m=re.match(r'(\w+)\.(\w+)([+-][\d.]+)?$',q[0]); t0=(C[m[1]][m[2]] if m[2] in C[m[1]] else 1/0)+float(m[3] or 0); n=int(q[3]) if len(q)>3 else 1; st=float(q[4]) if len(q)>4 else .4
        for i in range(n): P(Z[q[1]](),t0+i*st,float(q[2]),(0 if n==1 else (-.35,.35)[i%2]))
    pops({'part'},skip); quizzes(eval(next(x for x in open(f'vids/{key}.txt') if x.startswith('!true:'))[6:]))
else:
    h=C['hook']; P(splash(),h['under']-.45,.55); [P(bub(),h['under']+.3+i*.37+.1*(i%3),.3,(-.4,.3)[i%2]) for i in range(8)]; P(whoosh(1.1,250,1500),h['inner']-.5,.32); P(popS(),h['machine']-.15,.3); P(whoosh(1.3,200,2200),h['title']-.5,.45); P(ding((523,659,784)),h['title']+.05,.28)
    w=C['walls']; [P(whoosh(1.1,220,1300),w[q]-.25,.24) for q in('outside','up','down','front','back','inside')]
    w=C['walk']; [P(whoosh(.6,350,2600),w[q]-.5,.3) or P(popS(500),w[q]-.05,.3) for q in('up','down','front','back','inside','outside')]
    SK={'part','walk'}
    for k,c in C.items():
        if k in('walk','hook','quiz1','exam','recap'): continue
        last=-9
        for q,t in sorted(c.items(),key=lambda z:z[1]):
            if q in SK or t-last<.55: continue
            P(popS(560+40*(len(q)%5)),t,.13,(-.2,.2)[len(q)%2]); last=t
    z=C['quiz1']; [P(popS(),z[q],.3) for q in 'ab']; [P(tick(),z['ans']-3.05+i,.3) for i in range(3)]; P(ding(),z['ans'],.4)
    z=C['exam']
    for i in range(1,6): P(popS(),z[f'q{i}']-.2,.25); [P(tick(),z[f'a{i}']-2.3+j*.8,.28) for j in range(3)]; P(ding() if i in(3,5) else wrong(),z[f'a{i}']-.02,.38 if i in(3,5) else .3)
    m=C['machine']; P(thud(110),m['flat']-.12,.35); P(thud(65),m['heel']+.02,.6); P(thud(48)+.0,m['hole']-.38,.6)
    z=C['tube']; P(plane(3.9),z['plane']-.6,.22); P(bub(),z['swallow']+.15,.5); P(popS(300),z['opens'],.5); P(whoosh(.7,600,2500),z['passes'],.25); P(ding((659,880)),z['ok'],.25)
    z=C['recap']; [P(popS(500+60*i),z[f'k{i}']-.2,.32) for i in range(1,6)]
    P(whoosh(1.4,200,1800),C['end']['inner']-.6,.35); P(ding((523,659,784,1047)),C['end']['inner']+1.7,.3)
F=F[:N]
# --- mix: the music goes down under the voice
e=sosfiltfilt(butter(1,1.6,'lp',fs=SR,output='sos'),(env[:N]>.012).astype(float)).clip(0,1); duck=(1-.62*e)[:,None]
t=np.arange(N)/SR; fade=(np.minimum(1,t/1.0)*np.minimum(1,(T['dur']-t)/3.2).clip(0))[:,None]
mix=v[:,None]*.92+M*.15*duck*fade+F*.36
np_max=np.abs(mix).max(); sf.write(f'out/{key}.mix.wav',(mix/max(1,np_max/.97)).astype(np.float32),SR); r=lambda x:20*np.log10(np.sqrt(np.mean(x**2))+1e-9)
sp=env[:N]>.03; print('voice',round(r((v*.92)[sp]),1),'music under voice',round(r((M*.15*duck)[sp]),1),'music alone',round(r((M*.15*duck)[~sp]),1),'effects peak',round(20*np.log10(np.abs(F*.36).max()),1))
