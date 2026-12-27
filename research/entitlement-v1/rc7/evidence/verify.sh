#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node --version
node --test ./*.test.mjs
first=$(node score.mjs)
second=$(node score.mjs)
printf '%s\n' "$first"
test "$first" = "$second"
echo 'Independent process reports match'
