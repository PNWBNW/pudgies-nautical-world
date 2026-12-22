#!/bin/bash
# bash run.sh <file in verify2> [--mobile]
cd /tmp/claude-0/s/926375762468/scratchpad
R=ch3c/release/slim/build; [ -n "$BASE" ] && R=ch3c/release/base
f=$1; shift
GAME_ROOT=$PWD/$R timeout 580 node harness.js ch3c/release/slim/lean/verify2/$f "$@" 2>&1 | grep -v "GL Driver"
