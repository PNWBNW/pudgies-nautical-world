#!/bin/bash
# fix1 runner (a copy of verify1/vreg.sh): args are "path [--mobile]" items, all run in parallel and waited for (foreground). Logs in verify1/logs.
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
LOGS=ch3c/part10/fix1/logs; mkdir -p $LOGS
run() { local name=${TAG}$(echo "$*" | tr " /" "__"); local t0=$(date +%s); timeout ${TMO:-570} node harness.js $* 2>&1 | grep -v 'GL Driver' > $LOGS/$name.log; local rc=${PIPESTATUS[0]}; local st="$rc $* ($(( $(date +%s)-t0 ))s): $(grep -E '^RESULT|ALL PASS|passed|PASS|FAIL' $LOGS/$name.log | tail -1)"; echo "$st" >> $LOGS/_status.txt; echo "$st"; }
for s in "$@"; do ( run $s ) & done
wait
