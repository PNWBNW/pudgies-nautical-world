#!/bin/bash
# one harness at a time; items like "HELP=1 ch3c/part8/decent.js --mobile"; logs in work/logs/$TAG
cd /tmp/claude-0/s/926375762468/scratchpad
R=ch3c/release/derbyfix; export GAME_ROOT=${GAME_ROOT:-$PWD/$R/build}
LOGS=$R/work/logs/${TAG:-run}; mkdir -p $LOGS
for s in "$@"; do
  name=$(echo "$s" | tr " /=" "___"); envs=(); args=()
  for t in $s; do if [[ ${#args[@]} -eq 0 && $t == *=* ]]; then envs+=("$t"); elif [[ ${#args[@]} -eq 0 ]]; then args+=("$PWD/$R/work/t/$t"); else args+=("$t"); fi; done
  t0=$(date +%s); timeout ${TO:-560} env "${envs[@]}" node harness.js "${args[@]}" 2>&1 | grep -v 'GL Driver' > $LOGS/$name.log; rc=${PIPESTATUS[0]}
  st="$rc $s ($(( $(date +%s)-t0 ))s) : $(grep -E '^RESULT|ALL PASS|passed|PASS|FAIL|SCENARIO FAILED' $LOGS/$name.log | tail -1)"; echo "$st" >> $LOGS/_status.txt; echo "$st"
done
