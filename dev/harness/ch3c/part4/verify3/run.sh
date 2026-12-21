#!/bin/bash
# verify3 runner: each argument is one scenario line (quoted; may start with VAR=val), run in parallel, a log each.
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
LOGS=ch3c/part4/verify3/logs
run() { local name=$(echo "$*" | tr ' /=' '___'); local t0=$(date +%s); timeout 590 env GAME_ROOT=$GAME_ROOT $(echo "$*" | grep -o '^[A-Z]*=[^ ]*') node harness.js $(echo "$*" | sed 's/^[A-Z]*=[^ ]* //') 2>&1 | grep -v 'GL Driver' > $LOGS/$name.log; echo "${PIPESTATUS[0]} $* ($(( $(date +%s) - t0 ))s): $(grep -E '^RESULT|ALL PASS|passed|WORST|worst|FAIL' $LOGS/$name.log | tail -3 | tr '\n' ' ')" >> $LOGS/_status.txt; }
for s in "$@"; do run $s & done
wait
tail -n $# $LOGS/_status.txt
