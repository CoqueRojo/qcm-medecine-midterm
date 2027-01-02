"""Titles and descriptions of all the videos -> thumbs/pub.json, read by the YouTube Studio page (see README)."""
import glob,re,json
D="/mnt/project-files/site-revision/videos-youtube/a-poster/"
o={}
for f in glob.glob(D+"texte *.md"):
    n=int(re.search(r"texte (\d+)",f)[1]); s=open(f).read()
    t=re.search(r"\*\*Title\*\*\s+(.+)",s)[1].strip().replace("| The eye ","| The Eye ")
    if len(t)>100: t=t.replace(" made simple",""); print("shorter:",n,len(t),t)
    d=s.split("**Description**",1)[1].strip()
    assert "**" not in d,(n,d[-300:]); assert len(t)<=100,(n,len(t)); assert len(d)<5000 and "<" not in d and ">" not in d,n
    if n>=9: assert "Course:" in d and "PDF:" in d,n
    o[n]={"t":t,"d":d}
json.dump(o,open("thumbs/pub.json","w"),ensure_ascii=False); print(len(o),max(len(v["t"]) for v in o.values()))
