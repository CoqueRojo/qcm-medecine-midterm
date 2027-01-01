#!/bin/bash
# vq.sh <key> : voice, when no other voice is being made
cd /tmp/w/yt; while pgrep -f "make.py vids/" >/dev/null; do sleep 2; done; ./voice.sh $1 > out/$1.v 2>&1; source ../v/bin/activate; python cues.py $1 > out/$1.cues
