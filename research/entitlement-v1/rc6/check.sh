#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
unset PYTHONOPTIMIZE
git diff --exit-code e3c383c05fe5e9947754cc99bdf8148fc7112441 -- evidence
git diff --exit-code 6f787480b1444e8fff0fa200f7d3bd9e4c829ee2 -- ../rc{2,3,4,5}
node release/manifest.mjs | cmp - release/manifest.json
node --test tests/*.test.mjs release/*.test.mjs
bash evidence/verify.sh
node release/development.mjs
node lab/build.mjs | sha256sum | cmp - release/review.sha256
python3 -B lab/browser.py
node release/profile.mjs
node release/manifest.mjs | cmp - release/manifest.json
echo 'RC6 synthetic development checks passed. Independent review required.'
