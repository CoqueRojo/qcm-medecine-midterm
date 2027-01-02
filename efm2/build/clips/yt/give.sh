#!/bin/bash
# give.sh <key> <number> <name of the thumbnail> : copies to the project folder. mp4 name = title without the part after |
cd /tmp/w/yt; D="/mnt/project-files/site-revision/videos-youtube/a-poster/"; T=$(head -1 vids/$1.yt | sed 's/ *|.*//;s/[:?\/]//g'); G="$4"
cp out/$1.mp4 "$D$T - $G.mp4"; cp out/$1.jpg "${D}miniature $2 - $3.jpg"; cp out/$1.md "${D}texte $2 - $3.md"; ls -la "$D$T - $G.mp4"
