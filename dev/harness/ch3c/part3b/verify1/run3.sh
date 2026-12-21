#!/bin/bash
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
D=ch3c/part3b/verify1/logs
run() { local name=$(echo "$*" | tr ' /' '__'); timeout 1500 node harness.js "$@" 2>&1 | grep -v 'GL Driver' > $D/$name.log; echo "${PIPESTATUS[0]} $*" >> $D/_status3.txt; }
: > $D/_status3.txt
run ch3c/part3b/verify1/jr.js --mobile; run ch3c/part3b/verify1/jr.js
run ch2merge/replay/replay.js
run vfy/perf-reef.js; run vfy/perf-rime.js; run ch3c/part3b/perf-waterville.js
for s in opening relics replay3 hat titlefit; do run ch3b/part3/$s.js; run ch3b/part3/$s.js --mobile; done
for s in unlock swim bytes edge spike; do run ch3b/part3/p2/$s.js; done; run ch3b/part3/p2/swim.js --mobile
run ch3c/part3b/titlefit.js; run ch3c/part3b/titlefit.js --mobile; run ch3c/part3b/cutscene.js --mobile
echo DONE >> $D/_status3.txt
