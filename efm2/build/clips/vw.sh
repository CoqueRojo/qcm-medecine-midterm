#!/bin/bash
# vw.sh : makes the voices of out/voice.list, one key at a time (start two of them); END stops
cd "$(dirname "$0")"; export THREADS=${THREADS:-1}
while :; do k=""; exec 9>out/voice.lock; flock 9; for x in $(cat out/voice.list); do [ "$x" = END ] && exit; [ -e out/$x.v1 ] || { k=$x; touch out/$x.v1; break; }; done; flock -u 9
 [ -z "$k" ] && { sleep 3; continue; }
 rm -f out/$k.voiced; ${PY:-python3} make.py vids/$k.txt >> out/make.log 2>&1 && touch out/$k.voiced && ${PY:-python3} listen.py $k 2>/dev/null >> out/listen.log || echo "VOICE FAILED $k" >> out/make.log; done
