#!/bin/bash
# olds.sh <--mobile|-> <scenario>...  : one after the other, a line of result each
m=$1; shift; [ "$m" = - ] && m=
for f in "$@"; do o=old/$(echo $f | tr '/' '-' | sed 's/.js$//')$m${BASE:+-base}.out; s=$SECONDS
 OLD=$f bash "$(dirname "$0")/run.sh" ch3c/release/slim/lean/verify1/old.js $m > "$(dirname "$0")/$o" 2>&1
 echo "== $f $m $((SECONDS-s))s: $(grep -E '^RESULT|passed' "$(dirname "$0")/$o" | tail -1)"; grep -E "^FAIL|SCENARIO FAILED|PAGEERROR" "$(dirname "$0")/$o" | cut -c1-260 | head -8; done
