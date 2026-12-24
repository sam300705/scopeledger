#!/bin/sh
set -eu
cd "$(dirname "$0")"
node --test evaluation/*.test.mjs
sh typecheck.sh
python3 -B dashboard/check.py
dir=$(mktemp -d)
trap 'unlink "$dir/report.json"; rmdir "$dir"' EXIT
node evaluation/manifest.mjs > "$dir/report.json"
cmp evaluation/preview.json "$dir/report.json"
if [ -n "${REFERENCE_BALANCE:-}" ]; then
  node evaluation/crosscheck.mjs "$REFERENCE_BALANCE" --seeded
else
  echo 'No external projector selected. This run covers the lead preview only.'
fi
