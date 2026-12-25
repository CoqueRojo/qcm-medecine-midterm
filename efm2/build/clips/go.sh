#!/bin/bash
# go.sh key... : new script -> dry run -> stills
cd "$(dirname "$0")"; python3 x.py "$@" && python3 make.py --dry $(printf 'vids/%s.txt ' "$@") 2>&1 | tail -30; ./look1.sh "$@" 2>&1 | grep -v " {}$" | cut -c1-900; for k in "$@"; do ls out/st/$k-*.jpg; done
python3 ick.py "$@"
