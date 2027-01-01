#!/bin/bash
# vall.sh k1 k2 … : voices one after the other (one lock)
cd /tmp/w/yt; exec 9>/tmp/w/voice.lock; flock 9; for k in "$@"; do ./vq.sh $k 9>&-; done
