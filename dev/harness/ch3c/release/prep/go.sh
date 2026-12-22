#!/bin/bash
# go.sh <log name> <scenario under prep/> [--mobile]: one test on the merged build, log in prep/logs. G=<game> for another copy.
P=/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/prep; cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=${G:-$P/sea/build}; n=$1; s=$2; shift 2; t0=$(date +%s)
timeout ${T:-580} node harness.js $P/$s.js "$@" 2>&1 | grep -v 'GL Driver' > $P/logs/$n.log; rc=${PIPESTATUS[0]}
echo "$n rc $rc $(( $(date +%s)-t0 ))s :: pass $(grep -c '^PASS' $P/logs/$n.log) fail $(grep -c '^FAIL' $P/logs/$n.log) console $(grep -cE '^(CONSOLE|PAGEERROR)' $P/logs/$n.log) :: $(tail -1 $P/logs/$n.log | cut -c1-160)"
grep -E '^(FAIL|CONSOLE|PAGEERROR|SCENARIO)' $P/logs/$n.log | sort | uniq -c | cut -c1-400 | head -12
