#!/bin/bash
# look1.sh key... : stills + contact sheet out/st/<key>.jpg, 3 at once
cd "$(dirname "$0")"; export NODE_PATH=$(npm root -g)
printf '%s\n' "$@" | xargs -P3 -I{} sh -c 'rm -rf out/st/{}; timeout 100 node film.js {} stills </dev/null && cd out/st/{} && montage *.jpg -tile 5x -geometry 400x+2+2 -quality 82 ../{}.jpg'
