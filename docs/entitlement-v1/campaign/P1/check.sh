#!/bin/sh
set -eu
cd "$(dirname "$0")"
python3 -B -m unittest test_verify
python3 -B assurance.py
python3 -B ../B1/test_timing.py
python3 -B ../../pilot/B1/test_preflight.py
python3 -B ../../pilot/B1/preflight.py
node --test temporal.mjs recovery.mjs ../../../../tests/entitlements.test.mjs
node --import ./resolve.mjs --test ../../../../tests/entitlement-preview.test.ts
python3 -B browser.py
python3 -B verify.py
