#!/bin/bash
# queue.sh key... : record, check every frame, look for flashes, put in the project folder
cd "$(dirname "$0")"; export NODE_PATH=$(npm root -g); D="${OUT:-done}"; mkdir -p "$D"
for k in "$@"; do s=$(date +%s); node film.js $k mp4 </dev/null >> out/film.log 2>&1 && python3 flash.py out/$k.mp4 >> out/film.log 2>&1 && cp out/$k.mp4 "$D/$(node -e "const d=require('./out/$k.json');process.stdout.write('$k'.split('-').pop()+' - '+d.title.replace(/[^\w ,-]/g,''))").mp4"; echo "$k done $(( $(date +%s)-s )) s" >> out/film.log; done
