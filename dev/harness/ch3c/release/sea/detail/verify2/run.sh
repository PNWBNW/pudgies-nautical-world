#!/bin/bash
# run.sh <mine> [--mobile]; ON=base|before (default: the lab build)
cd /tmp/claude-0/s/926375762468/scratchpad; R=$PWD/ch3c/release; case "$ON" in base) export GAME_ROOT=$R/base;; before) export GAME_ROOT=$R/sea/detail/before;; *) export GAME_ROOT=$R/sea/build;; esac
s=$1; shift; timeout 590 node harness.js $R/sea/detail/verify2/$s.js "$@" 2>&1 | grep -v 'GL Driver' > $R/sea/detail/verify2/logs/$s${ON:+-$ON}${TAG}${1:+-m}.log; cut -c1-${W:-1500} $R/sea/detail/verify2/logs/$s${ON:+-$ON}${TAG}${1:+-m}.log
