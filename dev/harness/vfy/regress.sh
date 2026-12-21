#!/bin/bash
# runs reef regression scenarios on ROOT ($1) tag ($2)
cd /tmp/claude-0/s/926375762468/scratchpad
R=$1; T=$2
for spec in "t4 --mobile" "t4b --mobile" "t5 --mobile" "t8" "t8 --mobile" "t9 --mobile" "t10 --mobile" "t11" "t12" "t13" "t16 --mobile" "t1" "t14" "t15" "t6 --mobile" "t7 --mobile"; do
  set -- $spec; n=$1; f=${n%b}; shift
  GAME_ROOT=$R timeout 900 node harness.js $f.js "$@" 2>&1 | grep -v ReadPixels > vfy/out-$T-$n$(echo "$@"|tr -d ' -').txt
  echo "$n $@ done: $(grep -cE 'PAGEERROR|CONSOLE error|SCENARIO FAILED' vfy/out-$T-$n$(echo "$@"|tr -d ' -').txt) errs"
done
