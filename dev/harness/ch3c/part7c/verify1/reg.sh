#!/bin/bash
# full regression: items like "STRICT=1 ch2/full.js --mobile"; PAR at a time; logs in ch3c/regress/logs/${TAG}
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=${GAME_ROOT:-/home/user/ch3-build}
LOGS=ch3c/part7c/verify1/logs/${TAG:-r}; mkdir -p $LOGS
run() { local name=$(echo "$*" | tr " /=" "___"); local envs=(); local args=(); for t in $*; do if [[ ${#args[@]} -eq 0 && $t == *=* ]]; then envs+=("$t"); else args+=("$t"); fi; done
  local t0=$(date +%s); timeout 900 env "${envs[@]}" node harness.js "${args[@]}" 2>&1 | grep -v 'GL Driver' > $LOGS/$name.log; local rc=${PIPESTATUS[0]}
  local st="$rc $* ($(( $(date +%s)-t0 ))s) : $(grep -E '^RESULT|ALL PASS|passed|PASS|FAIL|SCENARIO FAILED' $LOGS/$name.log | tail -1)"; echo "$st" >> $LOGS/_status.txt; echo "$st"; }
P=${PAR:-3}; i=0
for s in "$@"; do ( run $s ) & i=$((i+1)); if [ $((i % P)) -eq 0 ]; then wait; fi; done
wait
