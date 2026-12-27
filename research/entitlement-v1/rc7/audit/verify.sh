#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
base=0217958b920eb1fe74969a24bdc1c1bca05589b5
pin=3be660726e9ae79e2b45736c39a08b23088c004a
protocol=ac787e6fa883acd507b6d9cb5ef7da764065bf7f
freeze=c1d3f5c4a497f2d03cce409f3c1825d29ef8c038
result=f81747d22bf9d5ddb2a28ca6317ee532d8ef3076
git merge-base --is-ancestor "$base" "$protocol"
git merge-base --is-ancestor "$protocol" "$freeze"
git merge-base --is-ancestor "$freeze" "$result"
git merge-base --is-ancestor "$result" HEAD
git merge-base --is-ancestor "$pin" HEAD
git diff --exit-code "$base" "$result" -- :/ ':(exclude,top)research/entitlement-v1/rc7/assurance/**'
git diff --exit-code "$protocol" "$result" -- assurance/PROTOCOL.md
git diff --exit-code "$freeze" "$result" --diff-filter=MDTR -- assurance ':(exclude)assurance/STATUS.md'
git diff --exit-code "$result" -- assurance
git diff --exit-code "$pin" -- contracts.d.ts evidence lab release retrieval tests verify.sh
echo '8d39996a0e25482370273b3d265825edb1d2d6c7e6ff0c33a63ef57a60ff375b  release/manifest.json' | sha256sum -c -
bash verify.sh
bash assurance/verify-results.sh
node audit/recount.mjs | cmp - audit/counts.json
echo 'RC7 audit reproduced. Decision HOLD.'
