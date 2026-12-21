#!/bin/bash
# part 3b: its own scenarios, then the regression set, one log each in ch3c/part3b/logs (args: run only these)
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
D=ch3c/part3b/logs
run() { local name=$(echo "$*" | tr ' /' '__'); timeout 1500 node harness.js "$@" 2>&1 | grep -v 'GL Driver' > $D/$name.log; echo "${PIPESTATUS[0]} $*" >> $D/_status.txt; }
[ -n "$1" ] && { for s in "$@"; do run $s; done; exit; }
: > $D/_status.txt
run ch3c/part3b/titlefit.js; run ch3c/part3b/titlefit.js --mobile
run ch3c/part3b/verify1/jr.js; run ch3c/part3b/verify1/jr.js --mobile
run ch3c/part3b/cutscene.js; run ch3c/part3b/cutscene.js --mobile
run ch3b/part1/art3/stills-perf.js --mobile
run ch3b/part1/stills-play.js --mobile; run ch3b/part1/stills-skip.js; run ch3b/part1/stills-reduced.js
for s in opening relics replay3 hat titlefit; do run ch3b/part3/$s.js; run ch3b/part3/$s.js --mobile; done
for s in unlock swim bytes edge spike; do run ch3b/part3/p2/$s.js; done; run ch3b/part3/p2/swim.js --mobile
run ch3c/part3b/perf-waterville.js   # (a copy: Dive in plays the opening now, so it starts the dive as ch3b/part3/p2 does)
run t4.js --mobile; run vfy/title.js; run vfy/unlock.js
STRICT=1 run ch2/full.js --mobile; run ch2/resume.js; run ch2merge/replay/replay.js
run vfy/perf-reef.js; run vfy/perf-rime.js
