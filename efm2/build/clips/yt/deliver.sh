#!/bin/bash
# deliver.sh <key> <number> "<name>" : check, copy, decode
cd /tmp/w/yt; cat out/$1.chk; ./give.sh $1 $2 "$3" "$([ $2 -ge 90 ] && echo Clinical Biochemistry || echo Semiology 1)" | tail -1 | sed 's/.*a-poster/a-poster/'
P=/mnt/project-files/site-revision/videos-youtube/a-poster; f="$(ls -t $P/*.mp4 | head -1)"; ffmpeg -v error -xerror -i "$f" -f null - && echo "decode ok"; ls "$P" | grep -E " $2 - "; cp out/$1.jpg /home/user/qcm-medecine-midterm/efm2/build/clips/yt/thumbs/t$2.jpg
