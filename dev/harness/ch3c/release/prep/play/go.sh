#!/bin/bash
# go.sh <log> <game: M|L|N|B> <scenario> [--mobile]: one run, log in play/logs
S=/tmp/claude-0/s/926375762468/scratchpad; R=$S/ch3c/release; P=$R/prep/play; cd $S
case $2 in M) G=$R/merged/build;; L) G=/home/user/deep-dive;; N) G=$R/now;; B) G=$R/base;; *) G=$2;; esac
n=$1; s=$3; shift 3; t0=$(date +%s)
GAME_ROOT=$G timeout ${T:-560} node harness.js $s "$@" 2>&1 | grep -v 'GL Driver' > $P/logs/$n.log; rc=${PIPESTATUS[0]}
echo "== $n rc $rc $(( $(date +%s)-t0 ))s load $(cut -d' ' -f1 /proc/loadavg)"
grep -E '^(FAIL|CONSOLE|PAGEERROR|SCENARIO|RESULT|WARN)|ALL PASS|errors?:|passed|failed' $P/logs/$n.log | cut -c1-300 | tail -${TL:-12}
