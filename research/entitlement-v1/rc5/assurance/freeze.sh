#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
test "$(node -p 'process.versions.node.split(".")[0]')" = 24
sha256sum -c SHA256SUMS
scratch=$(mktemp -d ./.check-XXXXXXXX)
trap 'rm -rf -- "$scratch"' EXIT
cp author.mjs patterns.txt authored.txt generate.mjs design.mjs "$scratch/"
node "$scratch/generate.mjs"
cmp cases.jsonl "$scratch/cases.jsonl"
node audit.mjs > "$scratch/counts.json"
cmp counts.json "$scratch/counts.json"
node --test design.test.mjs core.test.mjs audit.test.mjs
node mutations.mjs
