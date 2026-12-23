#!/bin/bash
# run.sh <scenario> <log name> [--mobile]   (one at a time; the log in logs/)
S=/tmp/claude-0/s/926375762468/scratchpad; D=$S/ch3c/release/final/work/audit/ch3; mkdir -p $D/logs; cd $S
GAME_ROOT=${GAME:-$S/ch3c/release/final/build} timeout ${T:-585} node harness.js $D/$1 $3 > $D/logs/$2.log 2>&1; echo "rc=$?"; grep -v "GL Driver" $D/logs/$2.log | cut -c1-${W:-1100}
