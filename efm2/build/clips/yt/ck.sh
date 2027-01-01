#!/bin/bash
# ck.sh <key> : syntax, double names, quick errors
cd /tmp/w/yt; sed -i 's/}\]\],\[\[/}],[[/g' src/$1.js; cp src/$1.js /tmp/w/c.js; node --check /tmp/w/c.js 2>&1 | python3 -c "
import sys
L=sys.stdin.read().split('\n');i=next((i for i,l in enumerate(L) if l.strip().startswith('^')),None)
if i: p=L[i].index('^');print(L[0],L[i-1][max(0,p-130):p+60],L[i+2])"
node dups.js $1
