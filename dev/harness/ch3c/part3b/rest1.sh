#!/bin/bash
# fix round 1: the rest of the regression set (args: which group)
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
D=ch3c/part3b/logs
run() { local name=$(echo "$*" | tr ' /' '__'); timeout 1500 node harness.js "$@" 2>&1 | grep -v 'GL Driver' > $D/$name.log; echo "${PIPESTATUS[0]} $* :: $(grep -E 'RESULT|ALL PASS|SCENARIO FAILED' $D/$name.log | tail -1)" >> $D/_status.txt; }
case $1 in
a) run t4.js --mobile; run vfy/title.js; run vfy/unlock.js; run ch2/resume.js; run ch2merge/replay/replay.js;;
b) STRICT=1 run ch2/full.js --mobile; run vfy/perf-reef.js; run vfy/perf-rime.js; run ch3c/part3b/perf-waterville.js;;
c) run ch3b/part1/art3/stills-perf.js --mobile; for s in unlock swim bytes edge spike; do run ch3b/part3/p2/$s.js; done; run ch3b/part3/p2/swim.js --mobile;;
d) for s in opening relics replay3 hat titlefit; do run ch3b/part3/$s.js --mobile; done; run ch3c/part3b/cutscene.js --mobile; run ch3c/part3b/verify1/jr.js --mobile;;
e) run ch3b/part1/stills-play.js --mobile; run ch3b/part1/stills-skip.js; run ch3b/part1/stills-reduced.js; run ch3c/part3b/verify1/fit.js;;
esac
