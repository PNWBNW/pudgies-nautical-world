#!/bin/bash
# items: "ENV=.. path [--mobile]"; all in parallel; logs in verify2/logs/<tag>/
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
LOGS=ch3c/part7c/verify2/logs/${TAG:-r}; mkdir -p $LOGS
run() { local name=$(echo "$*" | tr " /=," "____"); local envs=(); local args=(); for t in $*; do if [[ ${#args[@]} -eq 0 && $t == *=* ]]; then envs+=("$t"); else args+=("$t"); fi; done
  local t0=$(date +%s); timeout ${TMO:-580} env "${envs[@]}" node harness.js "${args[@]}" 2>&1 | grep -v 'GL Driver' > $LOGS/$name.log; local rc=${PIPESTATUS[0]}
  local st="$rc $* ($(( $(date +%s)-t0 ))s) : $(grep -E '^RESULT|ALL PASS|SCENARIO FAILED' $LOGS/$name.log | tail -1)"; echo "$st" >> $LOGS/_status.txt; echo "$st"; }
for s in "$@"; do ( run $s ) & done
wait
