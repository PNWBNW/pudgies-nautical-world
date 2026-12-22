#!/bin/bash
# one at a time: OUT=build|base ./reg.sh "path [--mobile]" ...
cd /tmp/claude-0/s/926375762468/scratchpad; R=$PWD/ch3c/release; O=${OUT:-build}; [ $O = base ] && export GAME_ROOT=$R/base || export GAME_ROOT=$R/sea/build
D=$R/sea/detail/verify1/logs/reg-$O; mkdir -p $D
for s in "$@"; do n=$(echo "$s"|tr ' /=' '___'); t0=$(date +%s); timeout 600 node harness.js $s 2>&1 | grep -v 'GL Driver' > $D/$n.log; echo "$s ($(( $(date +%s)-t0 ))s): $(grep -E '^RESULT|ALL PASS|SCENARIO FAILED|passed' $D/$n.log|tail -1|cut -c1-120)" | tee -a $D/_status.txt; grep '^FAIL' $D/$n.log | cut -c1-200; done
