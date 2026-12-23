#!/bin/bash
# verify1: run scenarios PAR at a time; logs in verify1/logs, one status line each
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
LOGS=ch3c/part9/verify1/logs; mkdir -p $LOGS
run() { local name=$(echo "$*" | tr " /=" "___"); timeout 900 env $ENVX node harness.js $* 2>&1 | grep -v 'GL Driver' > $LOGS/$name.log; local st="${PIPESTATUS[0]} $* : $(grep -E 'RESULT|ALL PASS|FAIL|PAGEERROR|SCENARIO FAILED' $LOGS/$name.log | tail -2 | tr '\n' ' ')"; echo "$st" >> $LOGS/_status.txt; echo "$st"; }
P=${PAR:-3}
i=0
for s in "$@"; do
  ( run $s ) &
  i=$((i+1)); if [ $((i % P)) -eq 0 ]; then wait; fi
done
wait
