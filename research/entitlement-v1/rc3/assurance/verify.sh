#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
test "$(node -p 'process.versions.node.split(".")[0]')" = 24
sha256sum -c SHA256SUMS
scratch=$(mktemp -d ./.verify-XXXXXXXX)
trap 'rm -rf -- "$scratch"' EXIT
cp generate.mjs families.mjs doubles.test.mjs index.mjs audit.mjs breakdown.mjs "$scratch/"
node "$scratch/generate.mjs"
cmp cases.jsonl "$scratch/cases.jsonl"
node audit.mjs
unset WRITE_DOUBLE_REPORT
node --test freeze.test.mjs doubles.test.mjs
WRITE_DOUBLE_REPORT=1 node --test "$scratch/doubles.test.mjs" >/dev/null
cmp doubles.json "$scratch/doubles.json"
node mutations.mjs
echo 'export const retrieve=()=>[]' > "$scratch/good.mjs"
echo 'export const retrieve=()=>[null]' > "$scratch/bad.mjs"
node run.mjs "$scratch/good.mjs" > "$scratch/good.json"
status=0
node run.mjs "$scratch/bad.mjs" > "$scratch/bad.json" || status=$?
test "$status" = 1
node --input-type=commonjs - "$scratch" <<'JS'
const assert=require('node:assert/strict')
const dir=process.argv[2]
assert.deepEqual(require(dir+'/good.json'),require('./doubles.json').abstain)
const bad=require(dir+'/bad.json')
assert.equal(bad.report.invalidHits,330)
assert.equal(bad.accepted,false)
JS
echo 'Both runner checks passed'
