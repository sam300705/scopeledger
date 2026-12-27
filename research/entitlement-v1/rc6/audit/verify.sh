#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
dispatch=9b3707546d90759868dfd5c0910dca733babd8dd
candidate=951405045f0d46ccf28b0c87db0e108b776789b3
study=1309a2b36a9d79f1367594fdb65ebf32ac2b5ef8
results=dc0a9a01dd13db2fe9bbe4cbd0461ebfd9889a6b
test "$(git merge-base "$study" "$candidate")" = "$dispatch"
git merge-base --is-ancestor "$study" "$results"
git diff --exit-code "$results" -- assurance
git diff --exit-code "$candidate" -- retrieval evidence tests lab check.sh release ':!release/REVIEW.md'
git diff --exit-code "$study" -- assurance/SHA256SUMS
(cd assurance && git diff --exit-code "$study" -- $(awk '{print $2}' SHA256SUMS))
node release/manifest.mjs | cmp - release/manifest.json
bash assurance/verify-results.sh
node audit/recount.mjs | cmp - audit/counts.json
echo 'RC6 audit reproduced. Candidate 1 remains on hold.'
