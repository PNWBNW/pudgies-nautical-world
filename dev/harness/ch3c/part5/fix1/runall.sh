#!/bin/bash
# fix1: part 5's own scenarios (../NAME.js), desktop and --mobile; logs in fix1/logs. Usage: bash runall.sh [names...]
cd "$(dirname "$0")/../../.." || exit 1
export GAME_ROOT=${GAME_ROOT:-/home/user/ch3-build}
mkdir -p ch3c/part5/fix1/logs
names=${@:-"smoke careful rush creep grapes-test drop stick herd perf5"}
for n in $names; do
  for m in "" "--mobile"; do
    log=ch3c/part5/fix1/logs/p5-$n${m:+-m}.log
    timeout 1500 node harness.js ch3c/part5/$n.js $m > "$log" 2>&1
    echo "$n ${m:-desktop}: $(grep -E '^RESULT' "$log" | tail -1)"
  done
done
