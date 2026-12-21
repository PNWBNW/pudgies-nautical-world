#!/bin/bash
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
L=ch3b/part2/verify2/logs
run() { local name=$(echo "$*" | tr ' /' '__'); timeout 1500 node harness.js "$@" > $L/reg_$name.log 2>&1; echo "$? $*" >> $L/_reg_status.txt; }
: > $L/_reg_status.txt
run t4.js --mobile; run vfy/title.js; run vfy/unlock.js
STRICT=1 run ch2/full.js --mobile; run ch2/resume.js; run ch2merge/replay/replay.js
run vfy/perf-reef.js; run vfy/perf-rime.js
echo DONE >> $L/_reg_status.txt
