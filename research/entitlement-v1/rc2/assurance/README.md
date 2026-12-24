# ScopeLedger RC2 independent assurance

Historical RC1 resolver at 430b9d32007844572cfa287bf565610125328b5e. The candidate has not been evaluated. This directory does not change shared code or install dependencies. Use Node 24 and a full clone. Offline browser checks require Python Playwright and /usr/bin/chromium.

From research/entitlement-v1/rc2/assurance run:

```bash
bash verify.sh
node summary.mjs
node run.mjs survival-missing-notice
node run.mjs retry 0
node followup.mjs
node correction.mjs
```

Verification checks pinned source differences and reproduces all outputs byte for byte. Success means evidence reproduced, even when the underlying candidate disagrees. The Python check uses the HTML contents directly. Open report.html locally in a compatible offline viewer. No server is required.

## Captain integration

Check base ancestry, verify dedicated paths, retain reference-evaluation/{fixtures,index,cases}.mjs and the unchanged independent freeze. Import the synchronous named export from this directory with the candidate ResolveV2. The harness copies access and envelope for each invocation and never sends labels through the loader.

```js
import {runV2} from './index.mjs'
import {resolveV2} from '../../v2/resolve.mjs'
const measured = runV2(resolveV2)
console.log(JSON.stringify(measured, null, 2))
```

On the integrated candidate, preserve its SHA separately and run `node run.mjs > candidate.json` in a disposable comparison checkout. Never overwrite results.json. Run the separate followup and correction scripts on that candidate as well. The historical gate intentionally rejects changed engine code. Report strata and flags separately. Each property lists passes, invalid base indices and failed indices with errors. Reproduce a pair with `node run.mjs PROPERTY INDEX`. Retain old artifacts and add revised policy interpretations as a new version. The report generator and summary load pinned results.json.

See EVALUATION-V2.md for interpretation, catalog.mjs for stable labels and input deltas, QA.md for denominators, INDEPENDENT-REVIEW.md for triage and STATUS.md for provenance.
