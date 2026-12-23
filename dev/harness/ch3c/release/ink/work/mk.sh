#!/bin/bash
cd /tmp/claude-0/s/926375762468/scratchpad/ch3c/release/ink; rm -rf build/js; cp -r base/js build/js; python3 -I work/apply.py && for f in hud main fx audio; do cp build/js/$f.js work/$f.mjs; node --check work/$f.mjs || echo BAD $f; rm work/$f.mjs; done
