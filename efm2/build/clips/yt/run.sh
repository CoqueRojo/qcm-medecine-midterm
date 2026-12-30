#!/bin/bash
# run.sh <key> [key to wait for] : sound, film, file, check, text, thumbnail
cd /tmp/w/yt; source ../v/bin/activate; export NODE_PATH=$(npm root -g); k=$1
[ -n "$2" ] && while [ ! -s out/$2.jpg.ok ]; do sleep 3; done
rm -f out/$k.jpg.ok; python dur.py $k || exit 1; python audio.py $k && node film.js $k && python mux.py $k && python check.py $k > out/$k.chk 2>&1; python ytext.py $k; node thumb.js $k out/$k.jpg; echo ok > out/$k.jpg.ok
