#!/bin/bash
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
D=ch3c/part3b/verify1/logs
run() { local name=$(echo "$*" | tr ' /' '__'); timeout 1500 node harness.js "$@" 2>&1 | grep -v 'GL Driver' > $D/$name.log; echo "${PIPESTATUS[0]} $*" >> $D/_status.txt; }
for s in "$@"; do eval "run $s"; done
echo DONE >> $D/_status.txt
