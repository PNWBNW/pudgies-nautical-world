#!/bin/bash
# verify2 runner: args are "path [--mobile]" items, run PAR at a time in this foreground call; logs in verify2/logs
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
LOGS=ch3c/part10/verify2/logs; mkdir -p $LOGS
run() { local name=${TAG}$(echo "$*" | tr " /" "__"); local t0=$(date +%s); timeout ${TMO:-560} node harness.js $* 2>&1 | grep -v 'GL Driver' > $LOGS/$name.log; local rc=${PIPESTATUS[0]}; local st="$rc $* ($(( $(date +%s)-t0 ))s): $(grep -E '^RESULT|ALL PASS|passed|PASS|FAIL' $LOGS/$name.log | tail -1)"; echo "$st" >> $LOGS/_status.txt; echo "$st"; }
P=${PAR:-2}; i=0
for s in "$@"; do ( run $s ) & i=$((i+1)); if [ $((i % P)) -eq 0 ]; then wait; fi; done
wait
