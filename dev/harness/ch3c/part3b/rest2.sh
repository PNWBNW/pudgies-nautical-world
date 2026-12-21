#!/bin/bash
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
D=ch3c/part3b/logs
run() { local name=$(echo "$*" | tr ' /' '__'); timeout 1500 node harness.js "$@" 2>&1 | grep -v 'GL Driver' > $D/$name.log; echo "${PIPESTATUS[0]} $* :: $(grep -E 'RESULT|ALL PASS|SCENARIO FAILED' $D/$name.log | tail -1)" >> $D/_status.txt; }
run ch2merge/replay/replay.js
for g in b c d e; do ./ch3c/part3b/rest1.sh $g; done
echo DONE >> $D/_status.txt
