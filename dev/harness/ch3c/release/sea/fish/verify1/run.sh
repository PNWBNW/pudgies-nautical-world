#!/bin/bash
# run.sh <base|sea> <scenario> [--mobile]
cd /tmp/claude-0/s/926375762468/scratchpad
R=ch3c/release/$1; [ $1 = sea ] && R=$R/build; export GAME_ROOT=$PWD/$R; shift
nice -n 5 timeout ${T:-560} node harness.js "$@" 2>&1 | grep -v 'GL Driver'
