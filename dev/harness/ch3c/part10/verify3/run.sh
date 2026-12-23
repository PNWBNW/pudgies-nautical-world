#!/bin/bash
# verify3 runner: args are "path [--mobile]" items, PAR at a time, in the foreground; logs in verify3/logs
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
LOGS=ch3c/part10/verify3/logs; mkdir -p $LOGS
run() { local name=${TAG}$(echo "$*" | tr " /" "__"); local t0=$(date +%s); timeout ${TMO:-580} node harness.js $* 2>&1 | grep -v 'GL Driver' > $LOGS/$name.log; local rc=${PIPESTATUS[0]}; local st="$rc $* ($(( $(date +%s)-t0 ))s): $(grep -cE 'PAGEERROR|CONSOLE error' $LOGS/$name.log) errs | $(grep -E '^RESULT|ALL PASS|passed|PASS|FAIL|SCENARIO FAILED' $LOGS/$name.log | tail -1)"; echo "$st" >> $LOGS/_status.txt; echo "$st"; }
P=${PAR:-2}; i=0
for s in "$@"; do ( run $s ) & i=$((i+1)); if [ $((i % P)) -eq 0 ]; then wait; fi; done
wait
