#!/bin/bash
# usage: run.sh <build|live> <parallel> "scenario args" ...   (env prefixes like STRICT=1 go inside the quoted string)
cd /tmp/claude-0/s/926375762468/scratchpad
W=$1; P=$2; shift 2
case $W in build) R=/home/user/ch3-build;; live) R=/home/user/deep-dive;; esac
export R W
one() { local name=$(echo "$1" | tr ' /=' '___'); local t0=$(date +%s); env GAME_ROOT=$R bash -c "timeout 900 env $1" > ch3b/regress-final/$W/$name.log 2>&1; local rc=$?; echo "$rc $(( $(date +%s)-t0 ))s $1" | tee -a ch3b/regress-final/$W/_status.txt; }
export -f one
printf '%s\n' "$@" | xargs -P $P -I{} bash -c 'one "{}"'
