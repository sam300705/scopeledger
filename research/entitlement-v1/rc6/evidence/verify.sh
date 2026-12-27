#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node --version
node --test ./*.test.mjs
first=$(node replay.mjs)
second=$(node replay.mjs)
printf '%s\n' "$first"
test "$first" = "$second"
echo "Fresh-process replay matched"
