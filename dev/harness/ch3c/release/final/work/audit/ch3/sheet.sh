#!/bin/bash
# sheet.sh <out> <from> <to> <glob> [w]
cd /tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work/audit/ch3/shots; montage -label '%f' $(ls $4 | sort -V | sed -n "$2,$3p") -tile 3x -geometry ${5:-640}x+4+4 -quality 80 ../$1.jpg
