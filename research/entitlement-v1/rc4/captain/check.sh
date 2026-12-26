#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
unset DOCUMENT_ROOT ASSURANCE_ROOT
git diff --exit-code 0d3195726a860308987b5972bfe428d544df398b -- ../../rc3 .. ':!../document' ':!../assurance' ':!./'
git diff --exit-code e9acd4b72cca5bf1d82b052ba467726c15ffa75b -- concepts.mjs rank.mjs release/visible.json
git diff --exit-code 3a04dde3ab34320bcf4e69ceb8dfd2071a84d272 -- ../document
git diff --exit-code 5321c8658f679c1f7a3ad60a1f6cb259e5cdb223 -- ../assurance
node --test tests/*.test.mjs
node ../measure.mjs ./captain/rank.mjs | cmp - release/visible.json
node release/blind.mjs | cmp - release/independent.json
node release/diagnostic.mjs | cmp - release/diagnostic.json
node release/manifest.mjs | cmp - release/manifest.json
python3 -B lab/browser.py
node release/mutations.mjs
bash ../check.sh
bash ../document/verify.sh
BROWSER_CHECK=1 bash ../assurance/verify.sh
echo 'Technical reproduction complete. RC4 replacement gate remains failed.'
