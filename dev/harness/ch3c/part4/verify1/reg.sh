#!/bin/bash
# verify1 runner: each arg list is one scenario; log in ch3c/part4/verify1/logs, status line in _status.txt
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
LOGS=ch3c/part4/verify1/logs
name=$(echo "$*" | tr ' /' '__')
start=$(date +%s)
timeout 590 node harness.js "$@" 2>&1 | grep -v 'GL Driver' > $LOGS/$name.log
code=${PIPESTATUS[0]}
echo "$code ${STRICT:+STRICT=1 }$* ($(( $(date +%s) - start ))s): $(grep -E 'RESULT|ALL PASS|FAIL|WORST|worst' $LOGS/$name.log | tail -2 | tr '\n' ' ')" >> $LOGS/_status.txt
tail -1 $LOGS/_status.txt
