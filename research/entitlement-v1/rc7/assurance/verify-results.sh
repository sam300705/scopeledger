#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
bash verify.sh
for d in results diagnostic; do (cd "$d" && sha256sum -c SHA256SUMS); done
for mode in rc3 rc5 rc6 rc7 trace inspect; do cmp results/"$mode".{1,2}.json; done
for i in 1 2; do cmp diagnostic/composed."$i".json results/inspect."$i".json; done
node report.mjs results | cmp - results/report.json
python3 crosscheck.py | cmp - COUNTS.md
if [[ ${LIVE_REPLAY:-0} == 1 ]]; then
  work=$(mktemp -d "$PWD/.live.XXXXXXXX")
  trap 'rm -rf -- "$work"' EXIT
  bash replay.sh "$work/results"
  bash composition.sh "$work/diagnostic"
  for d in results diagnostic; do cmp "$d/SHA256SUMS" "$work/$d/SHA256SUMS"; done
fi
