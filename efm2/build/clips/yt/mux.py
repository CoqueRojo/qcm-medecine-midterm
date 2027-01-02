"""mux.py <key> : picture + sound -> out/<key>.mp4 (about -15 LUFS, ready for YouTube). The picture is not encoded again.
A raw .h264 has no times, and ffmpeg -c copy then shows the images in the wrong order: the true order is read here by decoding each chunk."""
import sys,glob,subprocess,av
from fractions import Fraction
from concurrent.futures import ThreadPoolExecutor
k=sys.argv[1]; FPS=60
subprocess.run(['ffmpeg','-v','error','-y','-i',f'out/{k}.mix.wav','-af','volume=3.6dB,alimiter=limit=0.80:attack=4:release=80:level=false','-c:a','aac','-b:a','192k',f'out/{k}.m4a'],check=True)
def read(f):
    """packets of one chunk, with the place of each in the order of display"""
    c=av.open(f,format='h264'); d=c.streams.video[0].codec_context; P=[]; O=[]
    for p in c.demux(video=0):
        if p.size: p.pts=p.dts=len(P); P.append(bytes(p))
        O+=[q.pts for q in d.decode(p)]
    assert sorted(O)==list(range(len(P))),f
    r=[0]*len(P)
    for i,j in enumerate(O): r[j]=i
    return P,r
with ThreadPoolExecutor(4) as X: L=list(X.map(read,sorted(glob.glob(f'out/{k}.parts/*.h264'))))
late=max(i-r for P,R in L for i,r in enumerate(R)); o=av.open(f'out/{k}.mp4','w',options={'movflags':'+faststart'}); a=av.open(f'out/{k}.m4a'); t=av.open(sorted(glob.glob(f'out/{k}.parts/*.h264'))[0],format='h264')
v=o.add_stream_from_template(t.streams.video[0]); s=o.add_stream_from_template(a.streams.audio[0]); tb=Fraction(1,FPS*256); v.time_base=tb; n=0; Q=[]
for P,R in L:
    for i,b in enumerate(P):
        q=av.Packet(b); q.stream=v; q.time_base=tb; q.pts=(n+R[i])*256; q.dts=(n+i-late)*256; q.duration=256; q.is_keyframe=any(b[z:z+3]==b'\0\0\1' and b[z+3]&31==5 for z in range(0,min(len(b)-4,900))); Q.append((q.dts/256/FPS,q))
    n+=len(P)
for q in a.demux(audio=0):
    if q.dts is not None: q.stream=s; Q.append((float(q.dts*q.time_base),q))
for _,q in sorted(Q,key=lambda z:z[0]): o.mux(q)
o.close(); print(n,'images, reorder',late)
