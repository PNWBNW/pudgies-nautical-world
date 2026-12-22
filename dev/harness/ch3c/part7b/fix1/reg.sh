#!/bin/bash
# part 7b fix1: run scenarios (args: "path [--mobile]" items), PAR at a time (default 3); logs in ch3c/part7b/logs/reg,
# a line each in _status.txt. Perf scenarios: run them alone (PAR=1).
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=${GAME_ROOT:-/home/user/ch3-build}
LOGS=ch3c/part7b/fix1/logs; mkdir -p $LOGS
run() { local name=${TAG}$(echo "$*" | tr " /" "__"); timeout 900 node harness.js $* 2>&1 | grep -v 'GL Driver' > $LOGS/$name.log; local st="${PIPESTATUS[0]} $* ($SECONDS s): $(grep -E '^RESULT|ALL PASS|passed|PASS|FAIL' $LOGS/$name.log | tail -1)"; echo "$st" >> $LOGS/_status.txt; echo "$st"; }
P=${PAR:-3}
i=0
for s in "$@"; do
  ( run $s ) &
  i=$((i+1)); if [ $((i % P)) -eq 0 ]; then wait; fi
done
wait
