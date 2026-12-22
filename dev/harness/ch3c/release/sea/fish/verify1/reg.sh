#!/bin/bash
# reg.sh <base|sea> <scenario [--mobile]>...   one at a time
cd /tmp/claude-0/s/926375762468/scratchpad; B=$1; shift; mkdir -p ch3c/release/sea/fish/verify1/logs/reg
R=ch3c/release/$B; [ $B = sea ] && R=$R/build; export GAME_ROOT=$PWD/$R
for s in "$@"; do n=$B-$(echo "$s" | tr '/ ' '__'); F=ch3c/release/sea/fish/verify1/logs/reg/$n.log; t=$(date +%s); timeout 420 node harness.js $s 2>&1 | grep -v 'GL Driver' > $F; echo "$B $s ($(($(date +%s)-t))s) pass $(grep -cE '^ *PASS|^ok ' $F) fail $(grep -cE '^ *FAIL|SCENARIO|PAGEERROR' $F) :: $(tail -1 $F | cut -c1-140)" | tee -a ch3c/release/sea/fish/verify1/logs/reg/_status.txt; done
