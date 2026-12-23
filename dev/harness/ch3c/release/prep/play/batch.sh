#!/bin/bash
# batch.sh <M|L|N> item... : an item is "name[:m]" (m = --mobile), one at a time
g=$1; shift; P=/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/prep/play
for i in "$@"; do n=${i%:m}; m=; [ "$n" != "$i" ] && m=--mobile; t=$(echo $n | tr / _); TAG=$g${m:+m}; export TAG; mkdir -p $P/shots/$TAG/{shots,story,next/snorkel,next/unlock,next/cave,vfy,adv/shots,e5/verify,ch2merge/replay/shots}; bash $P/go.sh $t-$TAG $g $P/$n.js $m; done
