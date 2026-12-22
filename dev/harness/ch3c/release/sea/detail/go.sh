#!/bin/bash
# go.sh <scenario> [flags]: one of these scenarios on the lab copy (ON=before|base for the others)
cd /tmp/claude-0/s/926375762468/scratchpad; D=$PWD/ch3c/release/sea/detail
case "$ON" in before) export GAME_ROOT=$D/before;; base) export GAME_ROOT=$PWD/ch3c/release/base;; *) export GAME_ROOT=$PWD/ch3c/release/sea/build;; esac
s=$1; shift; timeout 560 node harness.js $D/$s.js "$@" 2>&1 | grep -v "GL Driver"
