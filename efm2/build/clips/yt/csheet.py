from PIL import Image;import glob
f=sorted(glob.glob('/tmp/w/yt/out/cover/c*.jpg'));W=Image.new('RGB',(4*480,4*270))
for x in f:
    i=int(x[-6:-4])-1;W.paste(Image.open(x).resize((474,266)),(i%4*480,i//4*270))
W.save('/tmp/w/cov.jpg',quality=88)
