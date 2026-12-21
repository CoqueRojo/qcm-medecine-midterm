"""Work folder: /tmp/lab. solved.json + crops -> final images (cut, painted), boxes in fractions of the final image, review sheets"""
import json,os,sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image,ImageDraw,ImageFont
OUT='/tmp/lab/out';os.makedirs(OUT,exist_ok=True);os.makedirs(OUT+'/t',exist_ok=True)
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',15)
F2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
def fig(g):
    k=g['k'];im=Image.open(f'/tmp/lab/crop/{k}.png').convert('RGB');W,H=im.size;d=ImageDraw.Draw(im)
    for p in g['paint']:
        px=(p[0]*W,p[1]*H,p[2]*W,p[3]*H);d.rectangle(px,fill='white')
    if g.get('flood'):
        for p in ((2,2),(W-3,2),(2,H-3),(W-3,H-3),(W-3,int(H*.2)),(W-3,int(H*.5)),(2,int(H*.3))):
            if max(im.getpixel(p))<40: ImageDraw.floodfill(im,p,(255,255,255),thresh=60)
    c=g['cut'];C=(c[0]*W,c[1]*H,c[2]*W,c[3]*H);w,h=C[2]-C[0],C[3]-C[1]
    B=[]
    for l in g['labs']:
        if not l['box']: raise SystemExit((k,l['s']))
        x0,y0,x1,y1=l['box'];x0*=W;x1*=W;y0*=H;y1*=H
        n=max(1,round((y1-y0)/(H*.03)))
        pad=.004*max(W,H)+(0 if l.get('how')=='man' else .002*max(W,H))
        b=[x0-pad*1.3-C[0],y0-pad-C[1],x1+pad*1.3-C[0],y1+pad-C[1]]
        B.append(b)
    # neighbours must not cover each other
    for i,a in enumerate(B):
        for b in B[i+1:]:
            ox=min(a[2],b[2])-max(a[0],b[0]);oy=min(a[3],b[3])-max(a[1],b[1])
            if ox>0 and oy>0 and k!='N12k':
                if oy<=ox:
                    u,v=(a,b) if a[1]+a[3]<b[1]+b[3] else (b,a);m=(u[3]+v[1])/2;u[3]=m;v[1]=m
                else:
                    u,v=(a,b) if a[0]+a[2]<b[0]+b[2] else (b,a);m=(u[2]+v[0])/2;u[2]=m;v[0]=m
    B=[[max(0,b[0]/w),max(0,b[1]/h),min(1,b[2]/w),min(1,b[3]/h)] for b in B]
    fin=im.crop([round(v) for v in C])
    s=min(1300/w,1300/h,1);fw=fin.resize((round(w*s),round(h*s)),Image.LANCZOS)
    fw.save(f'{OUT}/{k}.webp',quality=74,method=6)
    # thumbnail with the labels covered
    t=fin.resize((round(w*(q:=min(300/w,260/h))),round(h*q)),Image.LANCZOS);dt=ImageDraw.Draw(t)
    for b in B: dt.rectangle((b[0]*t.width,b[1]*t.height,b[2]*t.width,b[3]*t.height),fill=(21,128,182))
    t.save(f'{OUT}/t/{k}.webp',quality=70,method=6)
    # order: top to bottom
    o=sorted(range(len(B)),key=lambda i:(B[i][1]+B[i][3])/2)
    return {'k':k,'t':g['t'],'w':fw.width,'h':fw.height,'b':[B[i] for i in o],'a':[g['labs'][i]['a'] for i in o],'s':[g['labs'][i]['s'] for i in o],'hide':[g['labs'][i]['hide'] for i in o]}
def sheet(a):
    i,gs=a;CW,CH=1000,800;S=Image.new('RGB',(CW*2,CH*2),'white');d=ImageDraw.Draw(S)
    for j,g in enumerate(gs):
        x,y=j%2*CW,j//2*CH;d.rectangle((x,y,x+CW-2,y+CH-2),outline='#999')
        im=Image.open(f"{OUT}/{g['k']}.webp");im.thumbnail((715,770),Image.LANCZOS);S.paste(im,(x+4,y+26))
        d.text((x+6,y+4),g['k']+' · '+g['t'],fill='black',font=F)
        for n,(b,t) in enumerate(zip(g['b'],g['a'])):
            r=(x+4+b[0]*im.width,y+26+b[1]*im.height,x+4+b[2]*im.width,y+26+b[3]*im.height)
            col='#888' if g['hide'][n] else ['#e00000','#0040e0','#008030','#b000b0'][n%4]
            d.rectangle(r,outline=col,width=1);s=str(n+1);d.rectangle((r[2]-2,r[1],r[2]+len(s)*9+1,r[1]+14),fill=col);d.text((r[2],r[1]-1),s,fill='white',font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',12))
            z=n*(min(36,750/len(g['b'])));tt=f'{n+1} {t}'
            f=F2;yy=y+28+z
            for q in range(0,len(tt),34): d.text((x+724,yy),tt[q:q+34],fill=col,font=f);yy+=15
    S.save(f'/tmp/lab/R_{i:02d}.png')
if __name__=='__main__':
    G=json.load(open('/tmp/lab/solved.json'));only=sys.argv[1].split(',') if len(sys.argv)>1 else None
    G=[g for g in G if not only or g['k'] in only]
    for g in G:
        for l in g['labs']:
            if l['box'] and l.get('how') is None: l['how']='man'
    with ProcessPoolExecutor(4) as e:
        D=list(e.map(fig,G));list(e.map(sheet,[(i//4,D[i:i+4]) for i in range(0,len(D),4)]))
    if not only: json.dump(D,open('/tmp/lab/final.json','w'))
    print(len(D),sum(len(d['a']) for d in D))
