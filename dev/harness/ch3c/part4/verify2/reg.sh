#!/bin/bash
# verify2 regression runner: each argument one scenario (quoted, with flags); run in parallel; a log each in reg/.
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
LOGS=ch3c/part4/verify2/reg
run() { local name=$(echo "$*" | tr ' /' '__'); local t0=$(date +%s); timeout 590 node harness.js $* 2>&1 | grep -v 'GL Driver' > $LOGS/$name.log; echo "${PIPESTATUS[0]} ${STRICT:+STRICT=1 }$* ($(( $(date +%s) - t0 ))s): $(grep -E '^RESULT|ALL PASS|passed|WORST|FAIL|PAGEERROR|SCENARIO FAILED' $LOGS/$name.log | tail -3 | tr '\n' ' ')" >> $LOGS/_status.txt; }
for s in "$@"; do run $s & done
wait
tail -n $# $LOGS/_status.txt
