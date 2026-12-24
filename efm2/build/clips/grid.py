import sys,json,subprocess
from PIL import Image,ImageDraw,ImageFont
B={f['k']:f for f in json.load(open('boxes.json'))}
ks=sys.argv[2:]; W=880; fo=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',13); T=[]
for k in ks:
    im=Image.open(f'labels/{k}.webp' if '/' not in k else k).convert('RGB'); s=min(W/im.width,660/im.height); im=im.resize((int(im.width*s),int(im.height*s))); d=ImageDraw.Draw(im)
    for i in range(1,10):
        x=im.width*i//10; y=im.height*i//10; d.line([(x,0),(x,im.height)],fill=(90,140,255) if i!=5 else (255,0,120),width=1); d.line([(0,y),(im.width,y)],fill=(90,140,255) if i!=5 else (255,0,120),width=1)
        d.text((x+1,0),f'.{i}',fill=(255,0,0),font=fo); d.text((0,y),f'.{i}',fill=(255,0,0),font=fo)
    c=Image.new('RGB',(W,im.height+18),'white'); c.paste(im,(0,18)); ImageDraw.Draw(c).text((3,1),k,fill=(0,0,0),font=fo); T.append(c)
    if k in B: print(k,'|',B[k]['t'],'|','; '.join(l['s'] for l in B[k]['labs']))
rows=[T[i:i+2] for i in range(0,len(T),2)]; H=sum(max(c.height for c in r)+6 for r in rows); o=Image.new('RGB',(W*2+8,H),'black'); y=0
for r in rows:
    for j,c in enumerate(r): o.paste(c,(j*(W+8),y))
    y+=max(c.height for c in r)+6
o.save(sys.argv[1],quality=85); print(o.size)
