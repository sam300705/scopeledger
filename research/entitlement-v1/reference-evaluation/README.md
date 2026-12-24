# ScopeLedger • independent resolver evaluation

Node 24, public synthetic records only. Open report.html in an offline HTML viewer for the pinned summary. See INDEPENDENT-REVIEW.md for disagreements, QA.md for coverage and STATUS.md for checkpoint history.

## Reproduce from this directory

Use a fresh comparison directory. The archive is a disposable copy under this directory, excluded by .gitignore. No branch switch or merge is needed.

```bash
set -eo pipefail
lead=e6d04969fc035a48d634f7ab4ae517445673fe5a
git fetch origin refs/heads/research/sl-engine-lead
git merge-base --is-ancestor "$lead" FETCH_HEAD
mkdir .comparison
git -C ../../.. archive "$lead" research/entitlement-v1 | tar -xC .comparison --strip-components=2
node --test harness.test.mjs
node compare.mjs | cmp - results.json
node compare.mjs authority-project
node compare.mjs scope-order
node report.mjs | cmp - report.html
python -B browser.py
```

Browser checks use existing Python Playwright and /usr/bin/chromium. The resolver, scorer and generator need only Node. To regenerate pinned outputs use `node compare.mjs > results.json` and `node report.mjs > report.html`. Keep new candidate outputs separate. Report narrative and metadata are specific to this comparison.

## Captain integration

Verify remote tip and ancestry from c62d3d5b7a8430963e517517c70edaf5ac5bc244 and check all paths under research/entitlement-v1/reference-evaluation before importing. From this directory pass a synchronous frozen Resolve function to the named export. No labels enter the loader.

```js
import {run} from './index.mjs'
import {resolve} from '../integration/resolve.mjs' // after captain integration
const measured = run(resolve)
console.log(measured.counts, measured.normative, measured.errors)
```

Each result retains its ID, family and class. Executed rows include expectations, observed disposition, amounts, reason and multiple flags. Severity counts are exclusive. Error counts overlap. Property failures list zero-based iteration numbers, reproducible via pairs() with seed 20260320. Use score(resolve, c) with a case from cases.mjs to isolate one mismatch. Do not import the disposable implementation into the application.
