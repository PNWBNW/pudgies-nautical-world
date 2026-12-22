#!/bin/bash
# part 8's scenarios on --mobile (logs in ch3c/part8/logs/)
cd /tmp/claude-0/s/926375762468/scratchpad
for s in full tired still perf8 shots calm done; do
  GAME_ROOT=/home/user/ch3-build timeout 1200 node harness.js ch3c/part8/$s.js --mobile > ch3c/part8/logs/$s-mobile.log 2>&1
done
HELP=0 GAME_ROOT=/home/user/ch3-build timeout 1200 node harness.js ch3c/part8/full.js --mobile > ch3c/part8/logs/full-rideon-mobile.log 2>&1
