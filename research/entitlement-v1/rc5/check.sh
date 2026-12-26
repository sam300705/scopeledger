#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
unset PYTHONOPTIMIZE
git diff --exit-code 4d5f49319b569b01f8123e51ebc3a9f71e667cfa -- retrieval
git diff --exit-code 3ac5be47908994b6ae81acd34bc9f01ab3f09aa6 -- knowledge
git diff --exit-code 8f28bd59ed2896a4558c4a255c99c94000f12db2 -- assurance
git diff --exit-code 2668bb6eebe4f1ebdec7dc6800a249723b348272 -- contracts ../rc{1,2,3,4}
sha256sum -c release/candidate.sha256
node release/manifest.mjs | cmp - release/manifest.json
node --test tests/*.test.mjs
node release/dev.mjs | cmp - release/dev.json
python3 -B lab/browser.py
bash knowledge/verify.sh
BROWSER_CHECK=1 bash assurance/verify.sh
if [[ ${1:-} == --full ]]; then
  bash ../rc4/captain/check.sh
  bash ../rc3/check.sh --full
fi
node release/manifest.mjs | cmp - release/manifest.json
echo 'RC5 reproducibility checks passed. Substitution remains on hold.'
