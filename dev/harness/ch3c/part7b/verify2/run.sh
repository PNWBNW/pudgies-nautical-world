#!/bin/bash
# verify2: run "ENV... path [--mobile]" jobs in parallel (all at once), logs in verify2/logs, status line each
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
LOGS=ch3c/part7b/verify2/logs; mkdir -p $LOGS
run() { local name=$(echo "$*" | tr " /=" "___"); local t0=$(date +%s); timeout ${TMO:-590} env $(echo "$*" | grep -o '[A-Z_]*=[^ ]*' | tr '\n' ' ') node harness.js $(echo "$*" | sed 's/[A-Z_]*=[^ ]* //g') 2>&1 | grep -v 'GL Driver' > $LOGS/$name.log; local st="${PIPESTATUS[0]} $* ($(( $(date +%s) - t0 ))s): $(grep -E '^RESULT|ALL PASS|passed|PASS|FAIL' $LOGS/$name.log | tail -1)"; echo "$st" >> $LOGS/_status.txt; echo "$st"; }
for s in "$@"; do ( run $s ) & done
wait
