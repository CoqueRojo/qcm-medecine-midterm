# python3 sheet.py out.jpg W cols img ... : contact sheet with a grid of tenths and names
import sys
from PIL import Image,ImageDraw,ImageFont
o,W,C=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); fo=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',12); T=[]
for f in sys.argv[4:]:
    im=Image.open(f).convert('RGB'); s=min(W/im.width,W*.8/im.height); im=im.resize((max(1,int(im.width*s)),max(1,int(im.height*s))))
    c=Image.new('RGB',(W,im.height+15),'#ddd'); c.paste(im,(0,15)); d=ImageDraw.Draw(c); d.text((2,1),f.replace('ef/','').replace('.webp','')[-60:],fill=(0,0,0),font=fo)
    T.append(c)
R=[T[i:i+C] for i in range(0,len(T),C)]; O=Image.new('RGB',(C*(W+5),sum(max(c.height for c in r)+5 for r in R)),'black'); y=0
for r in R:
    for j,c in enumerate(r): O.paste(c,(j*(W+5),y))
    y+=max(c.height for c in r)+5
O.save(o,quality=85); print(O.size)
