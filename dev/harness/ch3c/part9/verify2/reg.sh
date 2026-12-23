#!/bin/bash
# verify2: run scenarios in parallel (PAR, default 3), each capped at 540 s; logs in verify2/logs
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
LOGS=ch3c/part9/verify2/logs; mkdir -p $LOGS
run() { local name=$(echo "$*" | tr " /" "__"); local t0=$(date +%s); timeout 540 node harness.js $* 2>&1 | grep -v 'GL Driver' > $LOGS/$name.log; local rc=${PIPESTATUS[0]}; local st="$rc $* ($(( $(date +%s)-t0 ))s): $(grep -E '^RESULT|ALL PASS|SCENARIO FAILED|PAGEERROR' $LOGS/$name.log | tail -2 | tr '\n' ' ')"; echo "$st" >> $LOGS/_status.txt; echo "$st"; }
P=${PAR:-3}; i=0
for s in "$@"; do ( run $s ) & i=$((i+1)); if [ $((i % P)) -eq 0 ]; then wait; fi; done
wait
