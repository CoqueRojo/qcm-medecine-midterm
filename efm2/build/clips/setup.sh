#!/bin/bash
# setup.sh <work folder> : copy the clip tools out of the site and link the pictures they use
set -e; here="$(cd "$(dirname "$0")" && pwd)"; site="$(cd "$here/../.." && pwd)"; W="$1"; mkdir -p "$W/out" "$W/sf" "$W/img"
cp -r "$here"/{make.py,film.js,enc.js,smooth.js,listen.py,flash.py,cut.js,grid.py,sheet.py,sf.js,svg2png.js,dry.sh,queue.sh,vworker.sh,rworker.sh,look1.sh,src,vids,tools} "$W/"
ln -sfn "$site" "$W/ef"; ln -sfn "$site/labels" "$W/labels"; ln -sfn "$site/sum/img/mx" "$W/mx"; ln -sfn "$site/build/labels/boxes.json" "$W/boxes.json"
for f in kokoro-v1.0.onnx voices-v1.0.bin; do [ -e "$W/$f" ] || echo "missing: $W/$f (Kokoro 82M, github.com/thewh1teagle/kokoro-onnx releases)"; done
