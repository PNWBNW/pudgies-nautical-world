#!/bin/bash
# run.sh <name> <scenario path from scratchpad> [--mobile]: one run on the fixed build; its fails and its last lines
S=/tmp/claude-0/s/926375762468/scratchpad; cd $S; n=$1; s=$2; shift 2; mkdir -p $S/ch3c/release/prep/fix/logs; t0=$(date +%s)
GAME_ROOT=${G:-$S/ch3c/release/merged/build} timeout ${T:-560} node harness.js $s "$@" 2>&1 | grep -v 'GL Driver' > $S/ch3c/release/prep/fix/logs/$n.log; rc=${PIPESTATUS[0]}
echo "== $n rc $rc $(( $(date +%s)-t0 ))s"; grep -aE '^(FAIL|CONSOLE|PAGEERROR|SCENARIO|RESULT|WARN|ERROR)|ALL PASS|errors?:' $S/ch3c/release/prep/fix/logs/$n.log | cut -c1-260 | tail -${TL:-10}
