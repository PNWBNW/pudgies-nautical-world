#!/bin/bash
# verify1 runner: args "path [--mobile]", PAR at a time; logs in ch3c/part7/verify1/logs, a line each in _status.txt
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=${GAME_ROOT:-/home/user/ch3-build}
LOGS=ch3c/part7/verify1/logs; mkdir -p $LOGS
run() { local name=$(echo "$*" | tr " /" "__"); timeout 1200 node harness.js $* 2>&1 | grep -v 'GL Driver' > $LOGS/$name.log; local st="${PIPESTATUS[0]} $* : $(grep -E 'RESULT|passed|PASS|FAIL' $LOGS/$name.log | tail -1)"; echo "$st" >> $LOGS/_status.txt; echo "$st"; }
P=${PAR:-3}; i=0
for s in "$@"; do ( run $s ) & i=$((i+1)); if [ $((i % P)) -eq 0 ]; then wait; fi; done
wait
