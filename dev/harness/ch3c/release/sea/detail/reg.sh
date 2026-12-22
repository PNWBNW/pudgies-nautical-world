#!/bin/bash
# the older tests that touch what changed, one at a time: reg.sh <scenario...>  (M=--mobile; ON=base|before for those)
cd /tmp/claude-0/s/926375762468/scratchpad; R=$PWD/ch3c/release; case "$ON" in base) export GAME_ROOT=$R/base;; before) export GAME_ROOT=$R/sea/detail/before;; *) export GAME_ROOT=$R/sea/build;; esac
for s in "$@"; do n=$(echo "$s" | tr '/ ' '__')${ON:+-$ON}$M; timeout 590 node harness.js $s.js $M 2>&1 | grep -v 'GL Driver' > $R/sea/detail/logs/reg/$n.log; echo "$n :: $(tail -1 $R/sea/detail/logs/reg/$n.log | cut -c1-140)"; grep "^FAIL " $R/sea/detail/logs/reg/$n.log | cut -c1-260; done
