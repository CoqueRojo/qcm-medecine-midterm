#!/bin/bash
# waitq.sh <n> : waits until queue.log has n lines (max 590 s), then shows the new checks
cd /tmp/w/yt; e=$((SECONDS+585)); while [ $(wc -l < queue.log) -lt $1 ] && [ $SECONDS -lt $e ]; do sleep 5; done
date +%H:%M; tail -2 queue.log; for k in $(tail -2 queue.log | cut -d' ' -f1); do echo "== $k"; cat out/$k.chk; tail -3 out/$k.dl; done
