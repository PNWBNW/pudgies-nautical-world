#!/bin/bash
S=/tmp/claude-0/s/926375762468/scratchpad; F=$S/ch3c/release/final; cd $S
GAME_ROOT=$F/build timeout ${T:-580} node harness.js $F/work/fix1/look/$1 $2 2>&1 | grep -v "GL Driver" | cut -c1-600; echo rc=${PIPESTATUS[0]}
