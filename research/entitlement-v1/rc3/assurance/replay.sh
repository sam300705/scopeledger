#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sha=8d3574910489d2f63be463bdb4e043c74591d854
git cat-file -e "$sha^{commit}"
dir=$(mktemp -d ./.replay-XXXXXXXX)
trap 'rm -rf -- "$dir"' EXIT
for file in rc3/retrieval/index.mjs rc3/core/intake.mjs rc2/retrieval/terms.json; do
  mkdir -p "$dir/${file%/*}"
  git show "$sha:research/entitlement-v1/$file" > "$dir/$file"
done
node run.mjs "$dir/rc3/retrieval/index.mjs" > "$dir/report.json"
cmp candidate.json "$dir/report.json"
echo 'Pinned candidate report reproduced'
