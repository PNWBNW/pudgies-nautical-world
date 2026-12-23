#!/bin/bash
# run.sh <log> <M|L|B|F|dir> <scenario from scratchpad> [--mobile]
S=/tmp/claude-0/s/926375762468/scratchpad; R=$S/ch3c/release; V=$R/prep/verify1; cd $S
case $2 in M) G=$R/merged/build;; L) G=/home/user/deep-dive;; B) G=$R/base;; F) G=$R/prep/fix/before;; *) G=$2;; esac
n=$1; s=$3; shift 3; export TAG=${TAG:-v1}
P=$R/prep/play; mkdir -p $P/shots/ch2-$TAG $P/shots/$TAG/{shots,story,next/snorkel,next/unlock,next/cave,vfy,adv/shots,e5/verify,ch2merge/replay/shots}
t0=$(date +%s)
GAME_ROOT=$G timeout ${T:-560} node harness.js $s "$@" 2>&1 | grep -v 'GL Driver' > $V/logs/$n.log; rc=${PIPESTATUS[0]}
echo "== $n rc $rc $(( $(date +%s)-t0 ))s load $(cut -d' ' -f1 /proc/loadavg)"
grep -aE '^(FAIL|CONSOLE|PAGEERROR|SCENARIO|RESULT|WARN|ERROR)|ALL PASS|errors?:|passed|failed' $V/logs/$n.log | cut -c1-280 | tail -${TL:-12}
