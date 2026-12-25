#!/bin/bash
# rw.sh : records every key that has its voice, in the order of out/voice.list; END stops when all is done
cd "$(dirname "$0")"; export NODE_PATH=$(npm root -g)
while :; do k=""; n=0; for x in $(cat out/voice.list); do [ "$x" = END ] && { [ $n = 0 ] && exit; break; }; [ -e out/$x.r1 ] && continue; n=1; [ -e out/$x.voiced ] && { k=$x; break; }; done
 [ -z "$k" ] && { sleep 3; continue; }; touch out/$k.r1; s=$(date +%s)
 node film.js $k mp4 </dev/null >> out/film.log 2>&1 && python3 flash.py out/$k.mp4 >> out/film.log 2>&1 && touch out/$k.done && echo "$k done $(( $(date +%s)-s )) s $(stat -c %s out/$k.mp4)" >> out/film.log || echo "RECORD FAILED $k" >> out/film.log; done
