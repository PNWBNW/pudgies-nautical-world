#!/bin/bash
# part 5's scenarios, desktop and --mobile; a line per run, logs in logs/. Usage: bash runall.sh [names...]
cd "$(dirname "$0")/../.." || exit 1
export GAME_ROOT=${GAME_ROOT:-/home/user/ch3-build}
names=${@:-"smoke careful rush creep grapes-test drop stick herd perf5"}
for n in $names; do
  for m in "" "--mobile"; do
    log=ch3c/part5/logs/$n${m:+-m}.log
    node harness.js ch3c/part5/$n.js $m > "$log" 2>&1
    echo "$n ${m:-desktop}: $(grep -E '^RESULT' "$log" | tail -1)"
  done
done
