#!/bin/bash
# Snapshot the chapter 3 work in progress to the chapter3-build branch of pudgies-nautical-world.
# The game build goes at the branch root (playable as is); dev/ holds the test harness, the builders'
# brief and notes, the stallion and penguin lab notes, and the workflow scripts with their args.
# main (the live GitHub Pages site) is never touched.
set -euo pipefail
S=/tmp/claude-0/s/926375762468/scratchpad
REPO=/home/user/pudgies-nautical-world
WT=/home/user/pnw-ch3-branch
WF=/root/.claude/projects/-home-user/d1ee88eb-49fc-5a35-b75a-55b06a96f7dc/workflows
BR=chapter3-build

cd "$REPO"
if [ ! -d "$WT" ]; then
  if git ls-remote --exit-code --heads origin $BR >/dev/null 2>&1; then
    git fetch -q origin $BR && git worktree add -q "$WT" -B $BR FETCH_HEAD
  else
    git worktree add -q "$WT" -b $BR main
  fi
fi
cd "$WT"

# 1. the game build (keep dev/ and docs/ of this branch)
find "$WT" -mindepth 1 -maxdepth 1 ! -name .git ! -name dev ! -name docs -exec rm -rf {} +
GAME=/home/user/ch3-build; [ -d "$S/ch3c/release/final/build" ] && GAME="$S/ch3c/release/final/build"   # the merged release candidate, once there is one
cp -a "$GAME"/. "$WT"/ && rm -rf "$WT"/.git.ch3 2>/dev/null || true
# docs come from main's working copy (the design is written there)
DOCS="$REPO"/docs; [ -d "$S/ch3c/release/final/repo/docs" ] && DOCS="$S/ch3c/release/final/repo/docs"
rm -rf "$WT"/docs && cp -a "$DOCS" "$WT"/docs

# 2. dev/: tests, notes, lab notes, workflow scripts
D="$WT"/dev; mkdir -p "$D"
rm -rf "$D"/harness "$D"/labs "$D"/workflows
cd "$S"
{
  ls harness.js t4.js 2>/dev/null
  for r in vfy ch2 ch2merge/replay ch3 ch3b ch3c; do
    [ -d "$r" ] && find "$r" \( -name 'part4-pre' -o -name 'oldbuild' -o -name 'nop5' -o -name 'game' -o -name 'js' -o -name 'shots' -o -name 'logs' -o -name 'sim*' \) -prune -o -type f \( -name '*.js' -o -name '*.md' -o -name '*.sh' -o -name '*.py' -o -name '*.json' \) -size -300k -print
  done
} | grep -v '\.before\|before-\|\.pre\.\|-pre\.' > "$S"/bk-files.txt
mkdir -p "$D"/harness && tar -C "$S" -cf - -T "$S"/bk-files.txt | tar -C "$D"/harness -xf -
mkdir -p "$D"/labs/stallion "$D"/labs/penguin
for f in stallion.js NOTES.md INTEGRATION.md viewer.html shots.js check.js; do [ -f stallion-lab/FINAL/$f ] && cp stallion-lab/FINAL/$f "$D"/labs/stallion/; done
for f in STUDY.md FINAL/MERGE.md FINAL/NOTES.md FINAL2/NOTES.md; do [ -f penguin-lab/$f ] && cp penguin-lab/$f "$D"/labs/penguin/$(echo $f | tr / -); done
mkdir -p "$D"/workflows
for f in ch3-build-wave-wf_1ac1b94a-e51.js stallion-lab-wf_464ab316-80f.js stallion-polish-wf_04b7aa0b-61f.js stallion-penguin-pass-wf_19cbff07-69e.js stallion-blink-fix-wf_170759b5-7ae.js pudgy-penguin-wf_41b4a336-897.js chapter3-design-wf_1807d75e-fa5.js; do cp "$WF"/scripts/$f "$D"/workflows/; done
python3 -I -c "
import json,sys
d=json.load(open('$WF/wf_badf0ed1-894.json'))
json.dump(d['args'],open('$D/workflows/ch3-build-wave.args.json','w'),indent=1)
import os
w3='$WF/wf_82b2a8b4-19c.json'
if os.path.exists(w3): json.dump(json.load(open(w3))['args'],open('$D/workflows/ch3-build-wave3.args.json','w'),indent=1)
"
cp "$S"/backup-ch3.sh "$D"/backup-ch3.sh
# the release labs (copies of the build): what each changed, as a patch against their frozen base
mkdir -p "$D"/labs/release
for l in slim sea; do
  if [ -d "$S/ch3c/release/$l/build" ]; then (cd "$S/ch3c/release" && diff -ruN base "$l/build" > "$D/labs/release/$l.patch" || true); fi
done
# the trial merge and its fixes, against the build it was frozen from; the prep notes
if [ -d "$S/ch3c/release/merged/build" ]; then (cd "$S/ch3c/release" && diff -ruN now merged/build > "$D/labs/release/merged.patch" || true); fi
if [ -d "$S/ch3c/release/derbyfix/build" ]; then (cd "$S/ch3c/release" && diff -ruN now derbyfix/build > "$D/labs/release/derbyfix.patch" || true); fi
if [ -d "$S/ch3c/release/ink/build" ]; then (cd "$S/ch3c/release" && diff -ruN ink/base ink/build > "$D/labs/release/ink.patch" || true); fi
if [ -d "$S/preview" ]; then mkdir -p "$D"/labs/preview && cp "$S"/preview/build/js/preview.js "$S"/preview/build/index.html "$S"/preview/*.js "$D"/labs/preview/; fi
for f in "$S"/ch3c/release/merged/merge.sh "$S"/ch3c/release/prep/*.md; do [ -f "$f" ] && cp "$f" "$D"/labs/release/; done
for f in "$WF"/scripts/ch3-release-*.js "$WF"/scripts/ch3-final-*.js; do [ -f "$f" ] && cp "$f" "$D"/workflows/; done
[ -f "$S"/STATUS.md ] && cp "$S"/STATUS.md "$D"/STATUS.md

# 3. privacy and secrets scan: refuse to push if anything turns up
cd "$WT"
if grep -rIl --exclude-dir=.git --exclude=backup-ch3.sh -E '[A-Za-z0-9._%+-]+@gmail\.com|claude\.ai/code/session|APrivateKey1|AViewKey1|BEGIN [A-Z ]*PRIVATE KEY|ghp_[A-Za-z0-9]{20}|github_pat_' . ; then
  echo "SCAN FAILED: not pushing"; exit 1
fi

# 4. commit and push
git add -A
if git diff --cached --quiet; then echo "nothing new"; exit 0; fi
git -c user.name="$(git -C "$REPO" config user.name)" -c user.email="$(git -C "$REPO" config user.email)" commit -q -m "wip: chapter 3 build snapshot ($(date -u +%Y-%m-%d\ %H:%M) UTC)

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
for i in 1 2 3 4; do git -c push.negotiate=true push -q -u origin $BR && break || sleep $((i*4)); done
git log --oneline -1
