#!/bin/bash
# a studio scenario on ch3-build (before) against the trial merge (after)
cd /tmp/claude-0/s/926375762468/scratchpad; L=$PWD/ch3c/release/slim/lean
BASE_DIR=/home/user/ch3-build NOW_DIR=$L/merged GAME_ROOT=$L/merged timeout ${T:-290} node harness.js "$@" 2>&1 | grep -v "GL Driver"
