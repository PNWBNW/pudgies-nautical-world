#!/bin/bash
cd /tmp/claude-0/s/926375762468/scratchpad
R=ch3c/release/slim/build; [ -n "$BASE" ] && R=ch3c/release/base
GAME_ROOT=$PWD/$R timeout ${TO:-590} node harness.js "$@" 2>&1 | grep -v "GL Driver"
