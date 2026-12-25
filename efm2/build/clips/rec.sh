#!/bin/bash
# rec.sh key : record, compare every frame, look for flashes
cd "$(dirname "$0")"; export NODE_PATH=$(npm root -g); s=$(date +%s)
node film.js $1 mp4 </dev/null && python3 flash.py out/$1.mp4 && ls -l out/$1.mp4 | awk '{print $5/1e6" MB"}'; echo "$1 $(( $(date +%s)-s )) s"
