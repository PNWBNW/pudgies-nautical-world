#!/bin/bash
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
L=ch3b/part2/verify2/logs
r() { local n=$1; shift; timeout 2400 node harness.js "$@" > $L/$n.log 2>&1; echo "$? $n" >> $L/_rest_status.txt; }
: > $L/_rest_status.txt
r v2-perf ch3b/part2/verify2/v2-perf.js
LAND=1 r v2-perf-mL ch3b/part2/verify2/v2-perf.js --mobile
LAND=1 r v2-spike-mL ch3b/part2/verify2/v2-spike.js --mobile
r v2-spike ch3b/part2/verify2/v2-spike.js
r v2-unlock ch3b/part2/verify2/v2-unlock.js
r v2-unlock-m ch3b/part2/verify2/v2-unlock.js --mobile
r v2-bytes ch3b/part2/verify2/v2-bytes.js
r v2-bytes-m ch3b/part2/verify2/v2-bytes.js --mobile
echo DONE >> $L/_rest_status.txt
