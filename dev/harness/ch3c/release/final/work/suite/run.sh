#!/bin/bash
# The tests that should pass on the finished game, one at a time (4 cores are shared).
#   run.sh core            the short set, before every release
#   run.sh more | slow     the rest
#   run.sh <id> [<id>...]  by name (list.txt)
#   GAME=<copy> run.sh ... another copy of the game (a plain absolute path: no '..' in it)
# A line for each: the time, the exit code and its last result; a log each in logs/. RESUME=1 skips what has passed.
S=/tmp/claude-0/s/926375762468/scratchpad; F=$S/ch3c/release/final; H=$F/work/suite; G=${GAME:-$F/build}; LOG=${LOG:-$H/logs}; mkdir -p $LOG; cd $S
one() { IFS='|' read -r id path flags env set <<< "$1"; [ -n "$RESUME" ] && [ -f $LOG/$id.ok ] && return
  rm -f $LOG/$id.ok; t0=$(date +%s)
  if [ "$id" = syntax ]; then rc=0; for f in $G/js/*.js; do node --check --input-type=module < $f > $LOG/syntax.log 2>&1 || { rc=1; echo "  $f"; }; done; last="$(ls $G/js/*.js | wc -l) files"
  else p=${path/#suite/$H}; env $env GAME_ROOT=$G TAG=suite timeout ${T:-585} node harness.js $p $flags 2>&1 | grep -v 'GL Driver' > $LOG/$id.log; rc=${PIPESTATUS[0]}; last=$(grep -E '^RESULT|passed|ALL|errors' $LOG/$id.log | tail -1 | cut -c1-150); fi
  bad=$(grep -cE '^ *(FAIL|not ok)|SCENARIO FAILED|PAGEERROR' $LOG/$id.log); [ $rc = 0 ] && [ "$bad" = 0 ] && touch $LOG/$id.ok && w=ok || w=BAD
  echo "$w $id rc=$rc fails=$bad $(( $(date +%s) - t0 ))s  $last" | tee -a $LOG/_status.txt; [ $w = BAD ] && grep -E '^ *(FAIL|not ok)|SCENARIO FAILED|PAGEERROR' $LOG/$id.log | head -6 | cut -c1-300; }
for a in "$@"; do while read -r l; do case "$l" in '#'*|'') continue;; esac; id=${l%%|*}; set=${l##*|}; [ "$a" = "$id" ] || [ "$a" = "$set" ] || continue; one "$l" < /dev/null; done < $H/list.txt; done
exit 0
