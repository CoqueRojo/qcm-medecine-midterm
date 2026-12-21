import json,sys,os
from concurrent.futures import ProcessPoolExecutor
from PIL import Image,ImageDraw,ImageFont
import pymupdf
I={(d,n):b for c,d,n,r,b in json.load(open('/tmp/lab/imgs.json'))}
def one(l):
    k,ch,d,n,c=l.split();n=int(n)
    r=[float(x) for x in c.split(',')] if ',' in c else I[d,n][int(c)][:4]
    p=pymupdf.open(f'/tmp/pdf/{d}.pdf')[n-1];W,H=p.rect.width,p.rect.height
    R=pymupdf.Rect(r[0]*W,r[1]*H,r[2]*W,r[3]*H)
    z=min(2400/R.width,2400/R.height)
    p.get_pixmap(matrix=pymupdf.Matrix(z,z),clip=R,alpha=False).save(f'/tmp/lab/crop/{k}.png')
    json.dump({'k':k,'ch':ch,'d':d,'n':n,'r':r},open(f'/tmp/lab/crop/{k}.json','w'))
    return k
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',24)
def mont(a):
    i,ks=a;W,H=970,760;im=Image.new('RGB',(W*2,H*2),'#777');dr=ImageDraw.Draw(im)
    for j,k in enumerate(ks):
        s=Image.open(f'/tmp/lab/crop/{k}.png');s.thumbnail((W-6,H-6),Image.LANCZOS);x,y=j%2*W,j//2*H
        im.paste(s,(x+3,y+3));dr.rectangle((x+W-80,y,x+W,y+30),fill='yellow');dr.text((x+W-76,y),k,fill='black',font=F)
    im.save(f'/tmp/lab/m{sys.argv[2]}_{i:02d}.jpg',quality=88)
if __name__=='__main__':
    os.makedirs('/tmp/lab/crop',exist_ok=True)
    L=[l for l in open(sys.argv[1]).read().strip().split('\n') if l]
    with ProcessPoolExecutor(4) as e:
        ks=list(e.map(one,L));list(e.map(mont,[(i//4,ks[i:i+4]) for i in range(0,len(ks),4)]))
    print(len(ks))
