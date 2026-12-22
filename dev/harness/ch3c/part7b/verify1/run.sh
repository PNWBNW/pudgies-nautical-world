#!/bin/bash
# verify1: run scenarios ("path [--mobile]" args), PAR at a time; logs in verify1/logs, a line each in _status.txt
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=${GAME_ROOT:-/home/user/ch3-build}
LOGS=ch3c/part7b/verify1/logs
run() { local name=$(echo "$*" | tr " /" "__"); local t0=$(date +%s); timeout ${TMO:-560} node harness.js $* > $LOGS/$name.log 2>&1; local rc=$?; local st="$rc $* ($(( $(date +%s) - t0 ))s): $(grep -E '^RESULT|ALL PASS|passed|PASS|FAIL' $LOGS/$name.log | grep -v GL | tail -1)"; echo "$st" >> $LOGS/_status.txt; echo "$st"; }
P=${PAR:-3}; i=0
for s in "$@"; do ( run $s ) & i=$((i+1)); if [ $((i % P)) -eq 0 ]; then wait; fi; done
wait
