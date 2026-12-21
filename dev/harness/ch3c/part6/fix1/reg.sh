#!/bin/bash
# verify1 regression runner: each arg "path [--mobile]" (prefix STRICT=1: in the arg as "STRICT=1 path"), PAR at a time.
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
LOGS=ch3c/part6/fix1/logs/${RUN:-reg}; mkdir -p $LOGS
one() { local a="$1"; local name=$(echo "$a" | tr ' /=' '___'); local t0=$(date +%s); \
  eval "timeout 580 env $(echo "$a" | sed -E 's/^(STRICT=1 )?/\1node harness.js /')" 2>&1 | grep -v 'GL Driver' > $LOGS/$name.log; local st=${PIPESTATUS[0]}; \
  echo "$st $(( $(date +%s)-t0 ))s $a : $(grep -E '^RESULT|ALL PASS|SCENARIO FAILED' $LOGS/$name.log | tail -1)" | tee -a $LOGS/_status.txt; }
export -f one; export LOGS
printf '%s\n' "$@" | xargs -P ${PAR:-2} -I{} bash -c 'one "{}"'
