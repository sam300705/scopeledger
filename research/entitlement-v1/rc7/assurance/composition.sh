#!/usr/bin/env bash
# Additional diagnostic only. Frozen inspection endpoint remains evidence/index.mjs.
set -euo pipefail
cd "$(dirname "$0")"
out=${1:?new diagnostic directory required}
work=$(mktemp -d "$PWD/.composition.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT
git -C "$(git rev-parse --show-toplevel)" archive 3be660726e9ae79e2b45736c39a08b23088c004a:research/entitlement-v1 rc{3,6,7} | tar -x -C "$work"
node "$work/rc7/release/manifest.mjs" | cmp - "$work/rc7/release/manifest.json"
mkdir "$out"
node probes.mjs "$work/lists"
for i in 1 2; do
  node runner.mjs "$work/rc7/retrieval/inspection.mjs" inspect "$out/composed.$i.json" "$work/lists"
done
(cd "$out" && sha256sum *.json > SHA256SUMS)
