#!/bin/bash
# reg.sh [TAG=now|base] "<scenario> [--mobile]" ... : one at a time, stops starting new ones after LIM seconds
cd "$(dirname "$0")"; s0=$SECONDS
for it in "$@"; do set -- $it; f=$1; m=$2; if [ $((SECONDS-s0)) -gt ${LIM:-420} ]; then echo "-- not started: $it"; continue; fi
 o=logs/${TAG:-now}-$(echo $f | tr '/' '-' | sed 's/.js$//')$m${STEPS:+-$STEPS}.out; s=$SECONDS
 OLD=$f T=$((590-(SECONDS-s0))) bash run.sh ch3c/release/slim/slim/verify1/old.js $m > $o 2>&1
 echo "== ${TAG:-now} $f $m $((SECONDS-s))s: $(grep -E '^RESULT|passed|ALL PASS|DONE|done' $o | tail -1 | cut -c1-140)"; grep -E "^FAIL|SCENARIO FAILED|PAGEERROR|CONSOLE error" $o | cut -c1-240 | head -8; done
