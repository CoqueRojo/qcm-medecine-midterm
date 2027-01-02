#!/bin/bash
# new.sh <key> : page of a semiology video (all the kits + semo.js + extra + key)
cd /tmp/w/yt/src; k=$1; shift; X="semo.js"; for e in "$@" $k; do X="$X><\/script><script src=$e.js"; done; X=${X/%.js.js/.js}
sed "s/stres\.js/$X/" stres.html > $k.html
