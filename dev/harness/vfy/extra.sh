#!/bin/bash
cd /tmp/claude-0/s/926375762468/scratchpad
for R in base new; do
  ROOT=/home/user/deep-dive; [ $R = base ] && ROOT=/home/user/pudgies-nautical-world
  for f in sq/b1 sq/b2 sq/b3 sq/c1 sq/g1 sq/i1 sq/n1 sq/o1 sq/p1 sq/s1 vv/bot vv/camo vv/hint vv/ink vv/jcheck vv/jdot vv/jdot2 vv/roam vv/weights; do
    [ -f $f.js ] || continue
    GAME_ROOT=$ROOT timeout 600 node harness.js $f.js 2>&1 | grep -v ReadPixels > vfy/x-$R-$(echo $f | tr / _).txt
  done
done
echo done
