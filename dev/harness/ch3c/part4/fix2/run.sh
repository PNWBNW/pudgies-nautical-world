#!/bin/bash
# fix2 runner: each argument is one scenario (quoted, with its flags); run in parallel, a log each in ch3c/part4/fix2/logs,
# one status line each in _status.txt. STRICT=1 in the environment is passed on.
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
LOGS=ch3c/part4/fix2/logs
run() { local name=$(echo "$*" | tr ' /' '__'); local t0=$(date +%s); timeout 580 node harness.js $* 2>&1 | grep -v 'GL Driver' > $LOGS/$name.log; echo "${PIPESTATUS[0]} ${STRICT:+STRICT=1 }$* ($(( $(date +%s) - t0 ))s): $(grep -E '^RESULT|ALL PASS|passed|WORST|worst' $LOGS/$name.log | tail -2 | tr '\n' ' ')" >> $LOGS/_status.txt; }
for s in "$@"; do run $s & done
wait
tail -n $# $LOGS/_status.txt
