"""check.py <key> : reads every image of out/<key>.mp4 in small size; prints jumps (cuts), flashes (an image unlike its two neighbours that look alike) and still parts longer than 4 s"""
import sys,subprocess,json,numpy as np
k=sys.argv[1]; W,H=96,54; T=json.load(open(f'out/{k}.tl.json'))
p=subprocess.Popen(['ffmpeg','-v','error','-i',f'out/{k}.mp4','-vf',f'scale={W}:{H}:flags=fast_bilinear','-f','rawvideo','-pix_fmt','gray','-'],stdout=subprocess.PIPE)
F=np.frombuffer(p.stdout.read(),np.uint8).reshape(-1,H,W).astype(np.int16); n=len(F); print('images',n,'expected',int(T['dur']*60),'=',round(n/60,2),'s')
d=np.abs(F[1:]-F[:-1]).mean((1,2)); m=F.mean((1,2)); print('mean light',m.min().round(),m.max().round(),'| dark images (<8):',(m<8).sum())
print('cuts (one step much bigger than the steps beside it):',[(round((i+1)/60,2),round(float(d[i]),1)) for i in range(2,len(d)-2) if d[i]>10 and d[i]>2.2*max(d[i-2],d[i-1],d[i+1],d[i+2])])
print('fastest camera:',round(float(d.max()),1),'at',round(int(d.argmax())/60,1))
fl=[]
for g in(2,3,4,6):
    e=np.abs(F[g:]-F[:-g]).mean((1,2)); fl+=[round((i+1)/60,2) for i in range(len(e)) if e[i]<2 and d[i:i+g].max()>5]
print('flashes:',sorted(set(fl)))
s=0; out=[]
for i,x in enumerate(list(d<.004)+[False]):
    if x: s+=1
    else:
        if s>240: out.append((round((i-s)/60,1),round(s/60,1)))
        s=0
print('still parts:',out)

b=[(round(i/60,1),round(float(d[i-1]),1)) for i in range(900,n-2,900) if d[i-1]>3*max(d[i-3],d[i+1],.7)]; print('jump at the start of a chunk:',b)
