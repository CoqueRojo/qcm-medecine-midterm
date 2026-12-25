#!/bin/bash
# look1.sh key... : stills + contact sheets out/st/<key>-<n>.jpg (24 stills each)
cd "$(dirname "$0")"; export NODE_PATH=$(npm root -g)
printf '%s\n' "$@" | xargs -P3 -I{} sh -c 'rm -rf out/st/{} out/st/{}-*.jpg; timeout 200 node film.js {} stills </dev/null && cd out/st/{} && montage *.jpg -tile 5x -geometry 384x+2+2 -quality 84 ../{}-0.jpg'
