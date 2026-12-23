#!/bin/bash
# one scenario, its log in work/logs/<tag>.log; prints the lines that matter.  r.sh <tag> <scenario> [--mobile]   (GAME=<copy> to change the game)
S=/tmp/claude-0/s/926375762468/scratchpad; F=$S/ch3c/release/final; cd $S
tag=$1; shift; t0=$(date +%s)
GAME_ROOT=${GAME:-$F/build} timeout ${T:-560} node harness.js "$@" > $F/work/logs/$tag.log 2>&1; rc=$?
echo "== $tag rc=$rc $(( $(date +%s) - t0 ))s: $*"
grep -E "FAIL|✗|fail|PAGEERROR|SCENARIO|passed|ALL PASS|[0-9]+/[0-9]+|pageerror|errors" $F/work/logs/$tag.log | tail -${N:-14} | cut -c1-300
