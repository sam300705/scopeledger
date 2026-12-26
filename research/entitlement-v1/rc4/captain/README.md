# RC4 captain handoff

**Keep RC3 as the research baseline. The RC4 replacement failed its independent evaluation.** These are synthetic experiments. No release to production, approval of real decisions or human pilot is implied.

PLAN.md lists the 70 work items and STATUS.md records the checkpoints. The original RC4 candidate remains at ../retrieve.mjs. The captain successor is rank.mjs. The additional experiment in explore.mjs used the exposed benchmark and must not be described as blind. All three are separate from RC3. Run no searches against private documents.

## Reproduction

Use a full Git checkout on Linux. Tested with Node 24.22.3, Python 3.12, jsonschema 4.26, pypdf 6.21.4, Chromium at /usr/bin/chromium, Python Playwright and Node Playwright. The inherited full run additionally uses TypeScript 5.9.3 and Node types. From research/entitlement-v1/rc4/captain run

```sh
bash check.sh
node lab/build.mjs > ../RC4-review.html
node release/profile.mjs
bash ../../rc3/check.sh --full
```

Use a writable filename of your choice. Open the HTML offline. Results compares aggregate metrics. Passages selects a run, family and question. Pick a passage to locate its exact UTF-8 span and inspect the surrounding record. Conflicts compares two knowledge dates and exports hashes. This file contains public benchmark labels. Do not show it to future blind evaluators before they freeze their cases.

The check script compares partner trees and historical candidate code to their commits. It runs tests, reproduces all measurements, verifies hashes, checks the dashboard, runs mutations and replays both partner packages. A successful run proves reproduction, including the expected failure of the substitution criteria. The separate inherited command reruns older research suites.

## Evidence boundaries

1. Use only reviewed public fixtures from RC3 ingestion. The analysis adapter expects an already validated Document. Its child validates the local schema and rejects duplicate JSON keys. The parent checks document identity, both supplied hashes, every block and every cited byte range. A parsed document alone cannot establish that original bytes are authentic. Retain RC3 validation against the original wire.
2. The authority field is always false. Review recognizes simple explicit actor, action and item clauses, single conditions and named document relations. It highlights opposing evidence even when a source asserts replacement. Missing predecessors, cycles, ambiguity and unresolved conditions require clarification. Revision language in a search result is not proof of priority.
3. The optional original-file DOCX sidecar remains outside the integrated path. Its original-byte assumptions require separate validation. Retain warnings and uncertain proposals for review. No automated eligibility, pricing, transaction or balance is derived from this analysis.
4. Use workspace(path, scope, read) from workspace.mjs for local SQLite experiments. A trusted callback supplies a user, matching tenant/project/contract, roles, allowed flag and epoch. Read is required for all operations, edit for append/history/version, export for hash bundles. Supply canonical millisecond UTC strings. Only records visible under both effective and recorded cutoffs enter analysis and search. The access snapshot is checked again at completion.
5. One database stores multiple logical scopes. The journal rejects duplicate identities, conflicts and stale writes. Hash chaining and update/delete triggers detect some accidental edits. This local experiment trusts the process, callbacks, fixture inputs and filesystem. It provides no authentication, key custody, tamper-proof storage, distributed recovery or general parser sandbox. Exported hashes may be linkable. Journal reads replay all stored rows and are bounded to 64 records per scope. The review cap is 500 blocks. Use disposable synthetic data.

See release/REVIEW.md for metrics, limitations and next evaluation requirements.
