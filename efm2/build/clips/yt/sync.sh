#!/bin/bash
# sync.sh "<message>" : copies texts, drawings and tools to the repo, commits, pushes the branch
R=/home/user/qcm-medecine-midterm; D=$R/efm2/build/clips/yt; cd /tmp/w/yt
cp src/*.js src/*.html $D/src/; cp vids/*.txt vids/*.fx vids/*.yt $D/vids/ 2>/dev/null; cp *.sh *.py *.js $D/ 2>/dev/null
cd $R; git add efm2/build/clips/yt; git commit -qm "$1

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01PLJLSHaga38UeKr4vG1TQV" && git push -q -u origin claude/project-thread-5tp340; git status -sb | head -3; git log --oneline -1
