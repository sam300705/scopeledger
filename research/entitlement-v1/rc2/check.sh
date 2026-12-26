#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
case "${1:-}" in ''|--full) ;; *) echo "Usage: bash check.sh [--full]" >&2; exit 2;; esac
sh typecheck.sh
node --test authority/*.test.mjs security/*.test.mjs accounting/*.test.mjs assurance/tests.mjs
node benchmarks/mutations.mjs
node benchmarks/search.mjs | cmp - benchmarks/search.jsonl
node integration/compare.mjs
node assurance/audit.mjs
python3 -B dashboard/check.py
node integration/assess.mjs | cmp - release/assessment.json
node release/manifest.mjs | cmp - release/manifest.json
if [[ ${1:-} == --full ]]; then
  node accounting/compatibility.mjs
  node accounting/properties.mjs
  node accounting/mutation.mjs
  bash assurance/verify.sh
  sh ../accept.sh
fi
echo "RC2 synthetic regression checks passed with documented assessment exceptions"
