#!/bin/bash
# s.sh "ENV=.. path.js --mobile" ... one at a time; logs/suite
cd /tmp/claude-0/s/926375762468/scratchpad; V=$PWD/ch3c/release/derbyfix/work/verify1; export GAME_ROOT=${GAME_ROOT:-$PWD/ch3c/release/derbyfix/build}; O=$V/logs/${TAG:-suite}; mkdir -p $O
for s in "$@"; do n=$(echo "$s" | tr ' /=' '___'); e=(); a=(); for t in $s; do if [[ ${#a[@]} -eq 0 && $t == *=* ]]; then e+=("$t"); else a+=("$t"); fi; done; t0=$(date +%s)
timeout ${TO:-400} env "${e[@]}" node harness.js "${a[@]}" 2>&1 | grep -v "GL D" > $O/$n.log; echo "${PIPESTATUS[0]} $s ($(( $(date +%s)-t0 ))s) $(grep -E '^RESULT|SCENARIO FAILED|passed' $O/$n.log | tail -1)"; grep -E '^FAIL|PAGEERROR' $O/$n.log | cut -c1-260; done
