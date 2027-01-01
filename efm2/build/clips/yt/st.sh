#!/bin/bash
# st.sh <key> "<marks>" : planche, supprime l'ancienne d'abord
rm -f s2.jpg; node still.js $1 /tmp/w/yt/s2.jpg ${3:-6} $2 2>&1 | grep -v "^ms" | grep -v "^$" | head -${4:-14}; ls s2.jpg 2>&1
