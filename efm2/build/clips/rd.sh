#!/bin/bash
# rd.sh key [summary keys] : everything needed to write a long video
k=$1; shift; s="$@"; [ -z "$s" ] && s=$(awk -F'\t' -v k=$k '$1==k{print $5}' ${REPO:-../../..}/efm2/build/videos/clips.tsv | tr -d ',' | tr ' ' '\n' | while read x; do [ -e ${REPO:-../../..}/efm2/sum/$x.js ] && echo $x; done)
echo "== BASE $k"; cat -n base/$k.txt | sed 's/^ *//'; python3 txt3.py $s | grep -v '^›$'
grep -F "$k" pics.txt | sed "s/^/PIC ef\//"
