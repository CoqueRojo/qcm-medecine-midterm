#!/bin/bash
# w.sh <key> <n> <name> : wait, check, copy, print links
cd /tmp/w/yt; for i in $(seq 95); do [ -f out/$1.jpg.ok ] && break; sleep 6; done
[ -f out/$1.jpg.ok ] || { tail -1 out/$1.log; echo NOT YET; exit; }
./deliver.sh $1 $2 "$3" > out/$1.dl; grep -E "^cuts|^flash|^still|^jump|^images|decode|a-poster" out/$1.dl
python3 - "$1" "$2" "$3" <<'P'
import sys,glob,urllib.parse,os
P='/mnt/project-files/site-revision/videos-youtube/a-poster/'
m=max(glob.glob(P+'*.mp4'),key=os.path.getmtime);k,n,nm=sys.argv[1:]
for t,f in(('Vidéo',m),('Miniature',P+f'miniature {n} - {nm}.jpg'),('Texte',P+f'texte {n} - {nm}.md')): print(f'- [{t}]({urllib.parse.quote(f,safe="/,")})',os.path.exists(f))
P
