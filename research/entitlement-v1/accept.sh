#!/bin/sh
# Run from a full checkout. P1's historical differential reads a pinned Git object.
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'for f in "$tmp/score" "$tmp/report"; do if [ -f "$f" ]; then unlink "$f"; fi; done; rmdir "$tmp"' EXIT
sh reference-balance/check.sh
(
  cd reference-evaluation
  node --test harness.test.mjs
  node report.mjs > "$tmp/report"
  cmp report.html "$tmp/report"
  python3 -B browser.py
)
REFERENCE_BALANCE="$PWD/reference-balance" sh check.sh
node evaluation/acceptance.mjs > "$tmp/score"
cmp evaluation/acceptance.json "$tmp/score"
echo 'Synthetic RC acceptance passed'
