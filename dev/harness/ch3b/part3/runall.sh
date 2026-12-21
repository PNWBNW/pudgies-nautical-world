#!/bin/bash
# runs part 3's scenarios and the regression set, one log each in ch3b/part3/logs (args: run only these)
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
run() { local name=$(echo "$*" | tr ' /' '__'); timeout 1500 node harness.js "$@" 2>&1 | grep -v 'GL Driver' > ch3b/part3/logs/$name.log; echo "${PIPESTATUS[0]} $*" >> ch3b/part3/logs/_status.txt; }
[ -n "$1" ] && { for s in "$@"; do run $s; done; exit; }
: > ch3b/part3/logs/_status.txt
for s in opening relics replay3 hat titlefit; do run ch3b/part3/$s.js; run ch3b/part3/$s.js --mobile; done
for s in unlock swim bytes edge; do run ch3b/part3/p2/$s.js; done; run ch3b/part3/p2/swim.js --mobile
run t4.js --mobile; run vfy/title.js; run vfy/unlock.js
STRICT=1 run ch2/full.js --mobile; run ch2/resume.js; run ch2merge/replay/replay.js
run vfy/perf-reef.js; run vfy/perf-rime.js
