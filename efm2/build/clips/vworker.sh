#!/bin/bash
# voices, in the order of out/voice.list (keys are added at the end while it runs)
cd "$(dirname "$0")"; i=1
while :; do k=$(sed -n "${i}p" out/voice.list); [ "$k" = END ] && break; [ -z "$k" ] && { sleep 3; continue; }
 ${PY:-python3} make.py vids/$k.txt >> out/make.log 2>&1 && touch out/$k.voiced || echo "VOICE FAILED $k" >> out/make.log; i=$((i+1)); done
