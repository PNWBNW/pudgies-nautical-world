#!/bin/bash
# series.sh <tag> <HELP> <RINGS> <BRUSHES> <REACT> [--mobile]: seeds 1..10, 3 at a time
cd /tmp/claude-0/s/926375762468/scratchpad
tag=$1; export HELP=$2 RINGS=$3 BRUSHES=$4 REACT=$5; mob=$6
seq 1 10 | xargs -P 3 -I{} bash -c "SEED={} GAME_ROOT=/home/user/ch3-build timeout 500 node harness.js ch3c/part8/verify1/one.js $mob > ch3c/part8/verify1/logs/$tag-{}.log 2>&1"
for s in $(seq 1 10); do echo "$tag seed $s: $(grep -h '^RACE\|RESULT\|PAGEERROR\|SCENARIO FAILED' ch3c/part8/verify1/logs/$tag-$s.log | tr '\n' ' ')"; done
