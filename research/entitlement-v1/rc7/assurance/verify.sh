#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
[[ $(node -p 'process.versions.node.split(".")[0]') == 24 ]]
sha256sum -c SHA256SUMS
work=$(mktemp -d "$PWD/.verify.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT
cp build.mjs "$work/"
(cd "$work" && node build.mjs)
for f in queries labels sources; do cmp "$f.json" "$work/$f.json"; done
node audit.mjs | cmp - leakage.json
node test.mjs "$work"
