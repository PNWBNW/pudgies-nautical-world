#!/bin/bash
# the older tests that touch what changed, one at a time: reg.sh <scenario...>
cd /tmp/claude-0/s/926375762468/scratchpad; export GAME_ROOT=${GAME_ROOT:-$PWD/ch3c/release/sea/build}; L=ch3c/release/sea/fish/logs/reg
for s in "$@"; do n=$(echo "$s" | tr '/ ' '__'); timeout 540 node harness.js $s 2>&1 | grep -v 'GL Driver' > $L/$n.log; echo "$s :: $(grep -cE '^PASS' $L/$n.log) pass, $(grep -cE 'FAIL ' $L/$n.log) fail :: $(tail -1 $L/$n.log | cut -c1-160)"; done
