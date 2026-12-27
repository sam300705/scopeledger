#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
unset PYTHONOPTIMIZE
git diff --exit-code 58a8cf9d37b197508c1074d4ba237e18695e1677 -- evidence
git diff --exit-code 54d89b215172b4fdb29130c1d67910e20e6c7e55 -- ../rc{2,3,4,5,6}
node release/manifest.mjs | cmp - release/manifest.json
node --test tests/*.test.mjs
node --input-type=module <<'JS'
import {retrieve} from './retrieval/index.mjs'
import {checkRecovery} from './tests/recovery.mjs'
const outcome=checkRecovery(retrieve)
console.log(outcome)
if (!outcome.pass) throw Error('End-to-end recovery required before freeze')
JS
bash evidence/verify.sh
node release/partner.mjs
node release/development.mjs | cmp - release/development.jsonl
node lab/build.mjs | sha256sum | cmp - release/review.sha256
python3 -B lab/browser.py
node release/profile.mjs
node release/manifest.mjs | cmp - release/manifest.json
echo 'RC7 public development checks passed. Independent evaluation pending.'
