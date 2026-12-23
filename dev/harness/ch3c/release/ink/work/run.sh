#!/bin/bash
# run.sh base|build scenario.js [--mobile] (env passes through)
R=/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/ink; cd /tmp/claude-0/s/926375762468/scratchpad
GAME_ROOT=$R/$1 timeout ${LIMIT:-280} node harness.js $R/work/$2 $3
