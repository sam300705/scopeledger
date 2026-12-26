#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node --test *.test.mjs
node --test ../../evaluation/*.test.mjs ../../reference-balance/*.test.mjs
node compatibility.mjs
node properties.mjs
node mutation.mjs
if [[ ${1:-} == --bench ]]; then
  node --expose-gc --max-old-space-size=8192 benchmark.mjs
fi
