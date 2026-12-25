#!/bin/bash
# imgs.sh name... : contact sheet of summary images (sum/img/<name>.jpg) with a 10 % grid, for O x,y,rx,ry
cd ${REPO:-../../..}/efm2/sum/img; python3 - "$@" <<'P'
import sys
from PIL import Image,ImageDraw
W=620;out=[]
for n in sys.argv[1:]:
    im=Image.open(n if '.' in n else n+'.jpg').convert('RGBA'); b=Image.new('RGBA',im.size,'white'); b.alpha_composite(im); im=b.convert('RGB'); w,h=im.size; im=im.resize((W,int(h*W/w))); d=ImageDraw.Draw(im)
    for i in range(1,10):
        x=W*i//10;y=im.height*i//10; d.line([(x,0),(x,im.height)],fill=(255,0,0) if i==5 else (190,190,255)); d.line([(0,y),(W,y)],fill=(255,0,0) if i==5 else (190,190,255))
    c=Image.new('RGB',(W+6,im.height+18),'white'); c.paste(im,(0,16)); ImageDraw.Draw(c).text((2,2),f'{n} {w}x{h}',fill='black'); out.append(c)
rows=[out[i:i+3] for i in range(0,len(out),3)]; H=sum(max(c.height for c in r) for r in rows)
S=Image.new('RGB',((W+6)*3,H),'white'); y=0
for r in rows:
    for i,c in enumerate(r): S.paste(c,(i*(W+6),y))
    y+=max(c.height for c in r)
S.save('imgs.jpg',quality=80)
P
