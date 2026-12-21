#!/bin/bash
# fix1: the regression set asked for (args: run only these); a log each in fix1/logs/reg, a line each in _status.txt
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
LOGS=ch3c/part5/fix1/logs/reg; mkdir -p $LOGS
run() { local name=$(echo "$*" | tr ' /' '__'); timeout 1500 node harness.js "$@" 2>&1 | grep -v 'GL Driver' > $LOGS/$name.log; local st="${PIPESTATUS[0]} $* : $(grep -E '^RESULT|ALL PASS|passed' $LOGS/$name.log | tail -1)"; echo "$st" >> $LOGS/_status.txt; echo "$st"; }
if [ -n "$1" ]; then for s in "$@"; do run $s; done; exit; fi
run t4.js --mobile; run vfy/title.js; run vfy/unlock.js
STRICT=1 run ch2/full.js --mobile; run ch2/resume.js; run ch2merge/replay/replay.js
run vfy/perf-reef.js; run vfy/perf-rime.js
