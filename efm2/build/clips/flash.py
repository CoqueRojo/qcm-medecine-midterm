"""single wrong frames: the picture leaves and comes straight back"""
import subprocess,numpy as np,sys
for f in sys.argv[1:]:
    W,H=240,135;p=subprocess.Popen(['ffmpeg','-v','error','-i',f,'-an','-vf',f'scale={W}:{H}','-f','rawvideo','-pix_fmt','gray','-'],stdout=subprocess.PIPE);F=[];out=[];n=0
    while 1:
        b=p.stdout.read(W*H)
        if len(b)<W*H:break
        F.append(np.frombuffer(b,np.uint8).astype(np.int16));n+=1
        if len(F)>4:F.pop(0)
        if len(F)==4:
            a,b1,c,d=F; e=np.abs(b1-a); j=e.mean()
            if j>.6 and e.max()>8 and (np.abs(c-a).mean()<.35*j or np.abs(d-a).mean()<.35*j): out.append((n-3)/30)
    print(f.split('/')[-1],n,'frames, flashes:',len(out),[round(x,2) for x in out[:20]])
