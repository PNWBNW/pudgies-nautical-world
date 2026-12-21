#!/bin/bash
# verify3 runner: args are "ENV=x path [--mobile]" items, PAR at a time (foreground; waits for all)
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
LOGS=ch3c/part6/verify3/logs; mkdir -p $LOGS
run() { local name=$(echo "$*" | tr " /=" "___"); local t0=$(date +%s); timeout 1100 env $* 2>&1 | grep -v 'GL Driver' > $LOGS/$name.log; local st="${PIPESTATUS[0]} $(( $(date +%s)-t0 ))s $* : $(grep -E '^RESULT|ALL PASS|FAIL|passed|SCENARIO' $LOGS/$name.log | tail -1)"; echo "$st" >> $LOGS/_status.txt; echo "$st"; }
P=${PAR:-3}; i=0
for s in "$@"; do
  case "$s" in *=*) a="$s";; *) a="X=1 $s";; esac
  ( run $(echo $a | sed 's#^\([^ ]*\) #\1 node harness.js #') ) &
  i=$((i+1)); if [ $((i % P)) -eq 0 ]; then wait; fi
done
wait
