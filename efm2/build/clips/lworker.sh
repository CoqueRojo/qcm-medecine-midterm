#!/bin/bash
# reads back every new voice (keys of out/voice.list) and notes the sentences that sound different in out/listen.log
cd "$(dirname "$0")"
for k in $(sed -n '1,$p' out/voice.list); do until [ -e out/$k.voiced ]; do sleep 5; done
 echo "== $k" >> out/listen.log; ${PY:-python3} listen.py $k >> out/listen.log 2>/dev/null; touch out/$k.heard; done
