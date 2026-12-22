#!/bin/bash
# one scenario through the harness on this copy (or BASE=1: on the base): bash run.sh <scenario.js> [--mobile]
cd /tmp/claude-0/s/926375762468/scratchpad
R=ch3c/release/slim/build; [ -n "$BASE" ] && R=ch3c/release/base
GAME_ROOT=$PWD/$R timeout 590 node harness.js "$@" 2>&1 | grep -v "GL Driver"
