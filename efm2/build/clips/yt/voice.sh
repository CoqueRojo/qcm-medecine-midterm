#!/bin/bash
# voice.sh <key> : text -> voice -> time of each word
cd /tmp/w/yt; source ../v/bin/activate; python make.py vids/$1.txt 2>&1 | tail -4 && python align.py $1 2>&1 | tail -4; python - $1 <<'P'
import json,sys;T=json.load(open(f'out/{sys.argv[1]}.tl.json'));print(round(T['dur']),' '.join(f"{s['id']}:{s['t']:.0f}" for s in T['S']))
P
