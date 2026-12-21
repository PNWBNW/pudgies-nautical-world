#!/bin/bash
# part 4's scenarios (desktop and --mobile) and the regression set, one log each in ch3c/part4/logs (args: run only these)
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
LOGS=ch3c/part4/logs
run() { local name=$(echo "$*" | tr ' /' '__'); timeout 1500 node harness.js "$@" 2>&1 | grep -v 'GL Driver' > $LOGS/$name.log; echo "${PIPESTATUS[0]} $* : $(grep -E '^RESULT|ALL PASS|passed' $LOGS/$name.log | tail -1)" >> $LOGS/_status.txt; }
[ -n "$1" ] && { for s in "$@"; do run $s; done; exit; }
: > $LOGS/_status.txt
if [ -z "$SKIP_OWN" ]; then
for s in talk quiet air steps bytes fit; do run ch3c/part4/$s.js; run ch3c/part4/$s.js --mobile; done
run ch3c/part4/copy.js; run ch3c/part4/perf.js
fi
run t4.js --mobile; run vfy/title.js; run vfy/unlock.js
STRICT=1 run ch2/full.js --mobile; run ch2/resume.js; run ch2merge/replay/replay.js
run vfy/perf-reef.js; run vfy/perf-rime.js
for s in opening relics replay3 hat titlefit; do run ch3b/part3/$s.js; run ch3b/part3/$s.js --mobile; done
for s in unlock swim bytes edge spike; do run ch3b/part3/p2/$s.js; done; run ch3b/part3/p2/swim.js --mobile
run ch3b/part1/art3/stills-perf.js --mobile
run ch3c/part3b/perf-waterville.js; run ch3c/part3b/titlefit.js; run ch3c/part3b/cutscene.js
