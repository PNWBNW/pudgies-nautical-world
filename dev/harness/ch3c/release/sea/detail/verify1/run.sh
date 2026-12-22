#!/bin/bash
# run.sh <mine> [flags]; ON=before|base
cd /tmp/claude-0/s/926375762468/scratchpad; R=$PWD/ch3c/release; case "$ON" in base) export GAME_ROOT=$R/base;; before) export GAME_ROOT=$R/sea/detail/before;; *) export GAME_ROOT=$R/sea/build;; esac
s=$1; shift; timeout 580 node harness.js $R/sea/detail/verify1/$s.js "$@" 2>&1 | grep -v 'GL Driver' | tee $R/sea/detail/verify1/logs/$s${ON:+-$ON}${1:+-m}.log | cut -c1-${W:-900}
