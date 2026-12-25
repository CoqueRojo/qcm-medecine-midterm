#!/bin/bash
# dry.sh key... : quick look (no voice), stills + sheet
cd "$(dirname "$0")"; python3 make.py --dry $(printf 'vids/%s.txt ' "$@") 2>&1 | tail -20; bash look1.sh "$@" 2>&1 | grep -v " {}$"
