"""Clean slides of the lecture "Immune System Functions": python3 build/immune/slides.py LECTURE.pdf OUT_DIR (needs pymupdf, Pillow). Slide 1 was then repainted by hand (two white boxes in place of the logos)."""
import pymupdf,sys,os
from PIL import Image
d=pymupdf.open(sys.argv[1]); out=sys.argv[2]; os.makedirs(out,exist_ok=True)
for p in d:
    for x in p.get_xobjects():
        if x[1]=='Fm0': d.update_stream(x[0],b' ')
p=d[0]
for r in p.search_for('www.'): p.add_redact_annot(r,fill=False)
p.apply_redactions(images=0,graphics=0)
pm=pymupdf.Pixmap(d,1641); im=Image.frombytes('RGB',(pm.width,pm.height),pm.samples)
im.save('/tmp/im/x1641.png'); W0,H0=im.size
# keep the blue title band, white below (pale arrows, footer with the name of the school)
band=max(y for y in range(200) if im.getpixel((900,y))[2]-im.getpixel((900,y))[0]>60)+1
print('band',band,W0,H0)
new=Image.new('RGB',im.size,'white'); new.paste(im.crop((0,0,W0,band)),(0,0)); new.save('/tmp/im/bg.png')
Image.new('RGB',(8,8),'white').save('/tmp/im/wh.png')
def rep(x,f):
    for p in d:
        if any(i[0]==x for i in p.get_images()): p.replace_image(x,filename=f); return
rep(1641,'/tmp/im/bg.png'); rep(1650,'/tmp/im/wh.png')
pm=pymupdf.Pixmap(d,1649); print(pm); pm.save('/tmp/im/x1649.png')
W=960
for i,p in enumerate(d):
    z=W/p.rect.width; pm=p.get_pixmap(matrix=pymupdf.Matrix(z,z),alpha=False)
    Image.frombytes('RGB',(pm.width,pm.height),pm.samples).save(f'{out}/{i+1}.webp','WEBP',quality=62,method=6)
d.save('/tmp/im/clean.pdf')
