#!/bin/bash
# look.sh <key> [step=3.6] : the whole video on sheets of 28 pictures, out/look/<key>-N.jpg ; prints OUT / OVER / errors
cd /tmp/w/yt; export NODE_PATH=$(npm root -g); mkdir -p out/look; rm -f out/look/$1-*; st=${2:-3.6}
python3 - $1 $st <<'P' > /tmp/w/look.txt
import json,sys;T=json.load(open(f'out/{sys.argv[1]}.tl.json'));s=float(sys.argv[2]);d=T['dur'];ts=[];
for i,S in enumerate(T['S']):
    e=T['S'][i+1]['t'] if i+1<len(T['S']) else d; n=max(2,round((e-S['t']-2)/s)); a=S['t']+(3.4 if 'part' in S['c'] else 1.8); b=e-.35
    ts+=[round(a+(b-a)*j/(n-1),2) for j in range(n)]
for i in range(0,len(ts),28): print(*ts[i:i+28])
P
n=0; while read -r l; do n=$((n+1)); (node still.js $1 out/look/$1-$n.jpg 4 $l > out/look/$1-$n.txt 2>&1) & done < /tmp/w/look.txt; wait
cat out/look/$1-*.txt | awk '{k=$1; $2=""} !s[$0]++' | head -${3:-40}; ls out/look/$1-*.jpg
