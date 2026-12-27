#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node --test tests/*.test.mjs
node --input-type=module <<'JS'
import {retrieve} from './retrieval/index.mjs'
import {checkRecovery} from './tests/recovery.mjs'
const outcome=checkRecovery(retrieve)
console.log(outcome)
if (!outcome.pass) throw Error('End-to-end recovery required before freeze')
JS
