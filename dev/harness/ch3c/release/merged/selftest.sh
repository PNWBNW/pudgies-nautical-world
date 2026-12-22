#!/bin/bash
# merge.sh must stop, and leave the output alone, in each of these; and must go through when only new things come in
H=$(cd "$(dirname "$0")" && pwd); R=$(dirname "$H"); T=$(mktemp -d "$H/.self-XXXX"); trap 'rm -rf "$T"' EXIT; ok=0; bad=0
want() { if [ "$2" = "$3" ]; then echo "PASS $1"; ok=$((ok+1)); else echo "FAIL $1 (rc $2)"; tail -5 "$T/log"; bad=$((bad+1)); fi; }
fresh() { rm -rf "$T/m"; cp -rL "$R/now" "$T/m"; }
go() { bash "$H/merge.sh" "$T/m" "$T/o" > "$T/log" 2>&1; }
S0=$(cat $(find "$R"/{base,now,sea/build,slim/build} -type f | sort) | sha256sum)
fresh; go; want "a first merge goes through" $? 0
go; want "the same again over its own output" $? 0
echo "// hand edit" >> "$T/o/js/util.js"; go; want "stops: the output was edited by hand" $? 1
grep -q "hand edit" "$T/o/js/util.js"; want "  and left it alone" $? 0
OVERWRITE=1 go; want "OVERWRITE=1 replaces it" $? 0
B=$(cat "$T/o.merge.txt" | sha256sum)
fresh; sed -i 's/const TWIST/const TWIST_/; 0,/wide: 0.88/s//wide: 0.86/' "$T/m/js/cowboys.js"; go; want "stops: Jinx's width changed in the main build" $? 1
fresh; sed -i "s/^const TIE.*//; s/m.onBeforeCompile = tpl.onBeforeCompile; m.customProgramCacheKey/m.onBeforeCompile = other; m.customProgramCacheKey/" "$T/m/js/cowboys.js"; go; want "stops: an unknown conflict in cowboys.js" $? 1; grep -q "no recorded answer" "$T/log"; want "  and says so" $? 0
fresh; sed -i 's/^const TUNE/const TUNE2/; $a syntax error here (' "$T/m/js/util.js"; go; want "stops: a file that doesn't parse" $? 1
fresh; rm "$T/m/js/fish.js"; go; want "stops: a file the lanes changed is gone" $? 1
[ "$B" = "$(cat "$T/o.merge.txt" | sha256sum)" ]; want "  and the output is still the last good one" $? 0
bash "$H/merge.sh" "$R/now" "$R/slim/build" > "$T/log" 2>&1; want "stops: the output is an input" $? 1
fresh; sed -i "/^  derby: \['/a\\  snails: ['./snails.js', 'createSnails'],         // part 9\n  finish: ['./finish.js', 'createFinish'],         // part 10" "$T/m/js/chapter3.js"
echo 'export function createSnails() { return {}; }' > "$T/m/js/snails.js"; echo 'export function createFinish() { return {}; }' > "$T/m/js/finish.js"
go; want "new parts (snails, ending) after the derby go through" $? 0
grep -A4 "^  derby: \['" "$T/o/js/chapter3.js" | grep -o "^  [a-z]*:" | tr -d ' \n' | grep -qx "derby:snails:finish:life:"; want "  with life last" $? 0
[ "$S0" = "$(cat $(find "$R"/{base,now,sea/build,slim/build} -type f | sort) | sha256sum)" ]; want "no input was written to" $? 0
echo "$ok passed, $bad failed"
