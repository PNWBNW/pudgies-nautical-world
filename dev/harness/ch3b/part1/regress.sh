#!/bin/bash
# usage: regress.sh <outdir>   the part-1 regression set against /home/user/ch3-build
cd /tmp/claude-0/s/926375762468/scratchpad
T=$1; mkdir -p $T
export GAME_ROOT=/home/user/ch3-build
run() { n=$(echo "$1" | tr '/ ' '__'); timeout 900 node harness.js $1 > $T/$n.log 2>&1; echo "$1 exit=$?" ; }
export -f run; export T
printf '%s\n' "t4.js --mobile" "vfy/title.js" "vfy/unlock.js" "ch2/resume.js" "ch2merge/replay/replay.js" | xargs -P 5 -I{} bash -c 'run "{}"'
STRICT=1 run "ch2/full.js --mobile"
run "vfy/perf-reef.js"; run "vfy/perf-rime.js"
