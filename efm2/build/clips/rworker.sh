#!/bin/bash
# recordings, in the order of out/rec.list; checks every frame, looks for flashes, copies to the project folder
cd "$(dirname "$0")"; export NODE_PATH=$(npm root -g); i=1
while :; do k=$(sed -n "${i}p" out/rec.list); [ "$k" = END ] && break; [ -z "$k" ] && { sleep 3; continue; }
 case $k in vf-*) D=fonctions-vitales;; phy2-*) D=physiologie-2;; sem1-*) D=semiologie-1;; bioc-*) D=biochimie;; hist-*) D=histoire;; *) D=autres;; esac
 D=${OUT:-done}/$D; mkdir -p $D; s=$(date +%s)
 node film.js $k mp4 </dev/null >> out/film.log 2>&1 && python3 flash.py out/$k.mp4 >> out/film.log 2>&1 && cp out/$k.mp4 "$D/$(node -e "const d=require('./out/$k.json');process.stdout.write('$k'.split('-').pop()+' - '+d.title.replace(/[^\w ,-]/g,''))").mp4" && touch out/$k.done && echo "$k done $(( $(date +%s)-s )) s" >> out/film.log || echo "RECORD FAILED $k" >> out/film.log; i=$((i+1)); done
