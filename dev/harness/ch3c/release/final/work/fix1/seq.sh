#!/bin/bash
cd /tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work; export LOG=$PWD/fix1/logs
for i in "$@"; do [ -f $LOG/$i.ok ] && continue; [ $SECONDS -gt 430 ] && echo skip $i && continue; T=$((580-SECONDS)) suite/run.sh $i; done
