#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
git diff --exit-code 430b9d32007844572cfa287bf565610125328b5e -- ../../{v2,authority,integration,balance,contracts,reference-evaluation}
git diff --exit-code e922cd26b09a2da029422c0b41734611c0e1e65f -- catalog.mjs fixtures.mjs properties.mjs index.mjs tests.mjs audit.mjs EVALUATION-V2.md
node audit.mjs
node --test tests.mjs
node run.mjs | cmp - results.json
node followup.mjs | cmp - followup.jsonl
node correction.mjs | cmp - correction.json
node report.mjs | cmp - report.html
python -B browser.py
echo "Historical assurance checks passed"
