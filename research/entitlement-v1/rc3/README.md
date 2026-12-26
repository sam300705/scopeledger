# ScopeLedger RC3 · Synthetic evidence review

This research branch connects document extraction to reviewed synthetic decisions. Start with the offline dashboard or run the checks below. The dashboard embeds five public snapshots across two projects. Do not include private sources in a build. The project has no production endpoint, user login, commercial approval or human study.

## Reproduce

Use a full clone with Git history for the pinned replay scripts. Tested on Linux with Node 24.22.3 (node:sqlite), Python 3.12.14, pypdf 6.21.4, Playwright and /usr/bin/chromium. Install ingestion/requirements.txt in a Python environment with Playwright. The full inherited regression also needs TypeScript 5.9.3 on PATH and TYPE_ROOTS set to the directory containing the Node type package, e.g. node_modules/@types using an absolute path.

From research/entitlement-v1/rc3 run

```sh
bash check.sh
bash check.sh --full
node release/profile.mjs
node lab/build.mjs > ../ScopeLedger-RC3.html
```

Open the generated HTML locally. Decision shows the selected snapshot. Select an evidence button to highlight its exact source block. The Evidence tab separates search suggestions and extracted proposals from the decision. Compare opens independently reviewed March 17 and March 18 knowledge states. The second includes a conflicting supplement and suppresses quantities. Imports lists verified examples and the empty-source failure. The what-if input changes only requested demand. Export downloads hashes and cutoff metadata without text or balances.

## Run one synthetic review

```js
import {open} from './core/store.mjs';
import {binding,decide} from './core/decision.mjs';
import {retrieve} from './retrieval/index.mjs';
import {scope,start,config,input} from './lab/examples.mjs';

const access={...scope,epoch:1,allowed:true,editor:true};
const db=open(':memory:',scope,()=>access);
try {
  const version=db.publish(input(),start,start,0);
  const {T,K}=config;
  // Explicit synthetic editor attestation over exactly this fixture and policy.
  const token=db.approve(T,K,binding(config),version);
  console.log(db.search(T,K,binding(config),token,retrieve,'reserve rounds'));
  console.log(decide(db,config,token,5).decision.amounts);
} finally {
  db.close();
}
```

Expected available 3, covered 3, excessForReview 2. No search hit is consumed as authority. The full authorization decision requires an editor-approved snapshot. The fixed dashboard builder supplies a synthetic attestation for its known examples only. Do not automatically approve arbitrary imports.

## Structure

- contracts/ freezes protocol 1. ingestion/ and assurance/ are unchanged partner submissions.
- core/intake.mjs limits worker transport, checks hashes and joins, and resolves extracted byte ranges. Binary PDF and DOCX layout fidelity requires separate review.
- core/store.mjs keeps the original wire and parsed record in separate SQLite tables. One transaction publishes both or neither. Conflicting revisions under the same identity fail. A valid repair can clear a queued import. Use a disposable database and a separate authenticated access provider in any future integration.
- core/decision.mjs recognizes a controlled grammar. It binds source citations to the RC2 resolver and compares RC2 replay to accounting-2 allocation. It returns no numeric decision on failure.
- retrieval/ contains the unchanged measured candidate. See release/RETRIEVAL.md before interpreting results.
- release/manifest.json pins executable inputs and the generated dashboard. After intentional reviewed changes stage new files before regenerating with node release/manifest.mjs. Never replace release/first.json with a later score.
- release/REVIEW.md describes the boundaries, open decisions and readiness checks.
