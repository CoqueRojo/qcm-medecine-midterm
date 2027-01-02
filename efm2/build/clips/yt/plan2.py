"""Videos 63-99 (Semiology 1, Clinical Biochemistry): title and text from a-poster, playlist and order of the lessons -> thumbs/pub.json."""
import json,re,glob
D="/mnt/project-files/site-revision/videos-youtube/a-poster/";S=" | Semiology 1"
PL=[("Endocrine Semiology"+S,[67,63,65,64,68,66,69]),("Respiratory Semiology"+S,[70,71,72]),("Cardiovascular Semiology"+S,list(range(73,79))),("Digestive Semiology"+S,list(range(79,90))),("Clinical Biochemistry",list(range(90,100)))]
o=json.load(open("thumbs/pub.json"));N=max(e["o"] for k,e in o.items() if int(k)<63)+1;miss=[]
for name,v in PL:
    for n in v:
        f=glob.glob(D+f"texte {n} - *.md")
        if not f: miss.append(n); N+=1; continue
        s=open(f[0]).read(); t=re.search(r"\*\*Title\*\*\s+(.+)",s)[1].strip(); d=s.split("**Description**",1)[1].strip()
        assert len(t)<=100,(n,len(t),t); assert len(d)<5000 and not re.search(r"[<>]|\*\*",d),n; assert "Course:" in d and "PDF:" in d and "UM6" not in d,n
        o[str(n)]={"t":t,"d":d,"old":t,"pl":name,"o":N}; print(n,N,len(t),t); N+=1
json.dump(o,open("thumbs/pub.json","w"),ensure_ascii=False);print("missing",miss)
