#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
test "$(node -p 'process.versions.node.split(".")[0]')" = 24
sha256sum -c SHA256SUMS
sha256sum -c RESULTS.sha256
scratch=$(mktemp -d ./.regen-XXXXXX)
trap 'rm -rf -- "$scratch"' EXIT
cp scenarios.mjs bespoke.mjs generate.mjs "$scratch/"
node "$scratch/generate.mjs"
cmp cases.jsonl "$scratch/cases.jsonl"
node audit.mjs
node --test *.test.mjs
node run.mjs
node report.mjs
node mutations.mjs
if [[ "${BROWSER_CHECK:-0}" == 1 ]]; then node browser.cjs; fi
