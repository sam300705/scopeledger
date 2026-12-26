#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
git diff --exit-code af22b7f29b5b7159de8c66847845f26c9f40819f -- ../rc3
git diff --exit-code 1260fe70431b8a9bd2d5579b0300e5c655707735 -- challenge.mjs PROTOCOL.md baseline.json measure.mjs
git diff --exit-code 89e2cb1b4b3173137c44c525e875ca8aa3adb96f -- first.mjs retrieve.mjs stress.mjs gate.test.mjs
node measure.mjs | cmp - baseline.json
node measure.mjs ./first.mjs | cmp - first.json
node measure.mjs ./retrieve.mjs | cmp - candidate.json
node --test gate.test.mjs
python3 -B browser.py
node report.mjs | sha256sum | grep -q '^4fcafd5644892fc92880d5fa07a53dc5f18d889a87fcb9802ce68b0bd293b482 '
