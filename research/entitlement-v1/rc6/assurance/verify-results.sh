#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
bash verify.sh
(cd results && sha256sum -c SHA256SUMS)
for port in rc3 rc5 rc6; do cmp results/"$port".{1,2}.json; done
node report.mjs results | cmp - results/report.json
python3 crosscheck.py
if [[ ${LIVE_REPLAY:-0} == 1 ]]; then
  temp=$(mktemp -d "$PWD/.live.XXXXXXXX")
  trap 'rm -rf -- "$temp"' EXIT
  bash replay.sh "$temp/results"
  cmp results/SHA256SUMS "$temp/results/SHA256SUMS"
  mkdir "$temp/port"
  git -C ../../../.. archive 951405045f0d46ccf28b0c87db0e108b776789b3:research/entitlement-v1 rc6/retrieval rc6/evidence rc3/core | tar -x -C "$temp/port"
  node reasons.mjs "$temp/port/rc6/retrieval/index.mjs" "$temp/results/rc6.1.json" | cmp - reasons.json
fi
