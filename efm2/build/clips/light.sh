#!/bin/bash
# A finished clip (60 frames per second, 9 to 16 MB) made light for the site (SAM, 24 Dec 2026: "allège, mais que ça soit fluide").
# Every second picture is kept, so the movement stays even: 1080p, 30 frames per second, voice in mono. About a third of the size.
# Then each picture of the light file is compared with the picture it comes from: a lost, late or mixed-up one shows as a low score.
# Usage: light.sh <clip.mp4> <light.mp4>     prints: name, bytes before, bytes after, frames expected, frames found, lowest score, mean score
set -eo pipefail
in=$1; out=$2; tmp=$out.tmp.mp4; st=$out.ssim
ffmpeg -v error -threads 1 -i "$in" -vf "select='not(mod(n,2))',setpts=N/30/TB" -r 30 -c:v libx264 -threads 1 -preset slow -tune animation -crf 32 -profile:v high -level 4.1 \
  -pix_fmt yuv420p -g 120 -c:a aac -b:a 64k -ac 1 -movflags +faststart -y "$tmp"
ffmpeg -v error -threads 1 -i "$tmp" -threads 1 -i "$in" -lavfi "[0:v]scale=960:-2,setpts=N/30/TB[a];[1:v]select='not(mod(n,2))',scale=960:-2,setpts=N/30/TB[b];[a][b]ssim=stats_file=$st" -an -f null -
n0=$(ffprobe -v error -select_streams v -show_entries stream=nb_frames -of csv=p=0 "$in")
n1=$(ffprobe -v error -select_streams v -show_entries stream=nb_frames -of csv=p=0 "$tmp")
mv "$tmp" "$out"
echo "$(basename "$in" .mp4) $(stat -c %s "$in") $(stat -c %s "$out") $(( (n0 + 1) / 2 )) $n1 $(awk '{split($5,a,":");v=a[2];s+=v;if(m==""||v<m)m=v}END{printf "%.4f %.4f",m,s/NR}' "$st")"
rm -f "$st"
