#!/bin/bash
# runs part 2's scenarios and the regression set, one log each in ch3b/part2/logs
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
run() { local name=$(echo "$*" | tr ' /' '__'); timeout 1500 node harness.js "$@" > ch3b/part2/logs/$name.log 2>&1; echo "$? $*" >> ch3b/part2/logs/_status.txt; }
: > ch3b/part2/logs/_status.txt
[ -n "$1" ] && { for s in "$@"; do run $s; done; exit; }
for s in unlock swim bytes edge spike perf-waterville; do run ch3b/part2/$s.js; run ch3b/part2/$s.js --mobile; done
run t4.js --mobile; run vfy/title.js; run vfy/unlock.js
STRICT=1 run ch2/full.js --mobile; run ch2/resume.js; run ch2merge/replay/replay.js
run vfy/perf-reef.js; run vfy/perf-rime.js
