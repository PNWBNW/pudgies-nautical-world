#!/bin/bash
cd /tmp/claude-0/s/926375762468/scratchpad
export GAME_ROOT=/home/user/ch3-build
D=ch3c/part3b/verify2/logs
for a in "$@"; do
  name=$(echo "$a" | tr ' /' '__')
  s=$(date +%s)
  if [[ "$a" == STRICT* ]]; then STRICT=1 timeout 1200 node harness.js ${a#STRICT } 2>&1 | grep -v 'GL Driver' > $D/$name.log; rc=${PIPESTATUS[0]}
  else timeout 1200 node harness.js $a 2>&1 | grep -v 'GL Driver' > $D/$name.log; rc=${PIPESTATUS[0]}; fi
  echo "$rc $a ($(( $(date +%s) - s ))s) :: $(grep -c 'FAIL\|PAGEERROR\|CONSOLE error' $D/$name.log) bad lines :: $(grep -E 'RESULT|ALL PASS|pass, ' $D/$name.log | tail -1)" | tee -a $D/_status.txt
done
