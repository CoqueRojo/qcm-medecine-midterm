#!/bin/bash
# redo.sh <key> <key to wait for, or -> <chunk ...> : film some parts again (15 s each), then file, check, text, thumbnail
cd /tmp/w/yt; source ../v/bin/activate; export NODE_PATH=$(npm root -g); k=$1; w=$2; shift 2
[ "$w" != - ] && while [ ! -s out/$w.jpg.ok ]; do sleep 3; done
rm -f out/$k.jpg.ok; node film.js $k $* && python mux.py $k && python check.py $k > out/$k.chk 2>&1; python ytext.py $k; node thumb.js $k out/$k.jpg; echo ok > out/$k.jpg.ok
