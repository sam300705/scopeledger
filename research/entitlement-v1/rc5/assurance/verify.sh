#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
bash freeze.sh
sha256sum -c RESULTS.sha256
node --test results.test.mjs
node render.mjs
if [[ ${BROWSER_CHECK:-0} == 1 ]]; then node browser.cjs; fi
if [[ ${LIVE_REPLAY:-0} == 1 ]]; then
  test -f .lab/model/deps/.ready || { echo 'Run bash prepare.sh --install first'; exit 1; }
  bash prepare.sh
  node run.mjs replay
fi
