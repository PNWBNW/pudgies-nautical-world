#!/bin/bash
# verify2 regressions: args are "ENV=x path [--mobile]" items, PAR at a time; logs in ch3c/part6/verify2/logs
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
LOGS=ch3c/part6/fix2/logs/${RUN:-a}; mkdir -p $LOGS
run() { local name=$(echo "$*" | tr " /=" "___"); timeout 1200 env $* 2>&1 | grep -v 'GL Driver' > $LOGS/$name.log; local st="${PIPESTATUS[0]} $* : $(grep -E '^RESULT|ALL PASS|FAIL|passed' $LOGS/$name.log | tail -1)"; echo "$st" >> $LOGS/_status.txt; echo "$st"; }
P=${PAR:-3}; i=0
for s in "$@"; do
  case "$s" in *=*) a="$s";; *) a="X=1 $s";; esac
  ( run $(echo $a | sed 's#^\([^ ]*\) #\1 node harness.js #') ) &
  i=$((i+1)); if [ $((i % P)) -eq 0 ]; then wait; fi
done
wait
