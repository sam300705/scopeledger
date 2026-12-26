#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
case ${1:-} in ''|--full) ;; *) exit 2;; esac
git diff --exit-code daa05c88516e2e7e07657e4e419c2ee228a8e13e -- ../rc2 contracts
git diff --exit-code 9a6ea1fcc64a7429af2d6556c9fc205511184256 -- ingestion
git diff --exit-code 8e25764f8d0d41d0c5fb4627376125872d8eae1f -- assurance
git diff --exit-code 8d3574910489d2f63be463bdb4e043c74591d854 -- retrieval core/intake.mjs
node --test tests/*.test.mjs
node retrieval/dev.mjs | cmp - retrieval/dev.jsonl
bash ingestion/verify.sh
bash assurance/verify.sh
bash assurance/replay.sh
node release/score.mjs | cmp - release/first.json
python3 -B lab/browser.py
node release/manifest.mjs | cmp - release/manifest.json
if [[ ${1:-} == --full ]]; then
  tsc --noEmit --strict --target es2024 --module nodenext contracts/index.d.ts
  bash ../rc2/check.sh --full
fi
echo 'RC3 synthetic regression gate passed. See release/RETRIEVAL.md for observed misses.'
