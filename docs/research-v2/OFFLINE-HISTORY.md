# Offline history validation

Base `a27b62e` on `feature/scopeledger-ai-foundation`. Test commit `c0a26b0`. All 13 files in [reconstructed](reconstructed/) were read as reconstructions. Compare any recovered originals and document discrepancies before relying on them.

## What changed

[Fixture adapter](../../tests/fixtures/trusted-history.ts) pairs Phase 1 example rows with synthetic batch identities and verifies them against independent literal March manifests. Each review pins both UTC cutoffs, policy, scope, review revision and the entire visible record set, including source owner, anchor, text, quantity and correction target. Equality is deliberately strict. A new legitimate event also needs a new review. Only visible events enter the existing pure calculator. The fictional March 12 review is retrospective in every case. Its timestamp gives no evidence of earlier human review.

[Preview tests](../../tests/entitlement-preview.test.ts) compare demand four with section 05, check both evidence sides for invariance under withholding, reverse the input order, repeat without mutation and reject changed or incomplete records. [Integration tests](../../tests/integration.cjs) reject history in both modes within the existing database change-count check. No runtime imports, migrations, new endpoints or UI changes. Request mode still returns unknown with null quantities even when published clauses verify.

|March 2026 effective / known at midnight UTC|Allowance|Used|Held|Balance|Covered|Excess|Deficit|
|---|---:|---:|---:|---:|---:|---:|---:|
|5 / 5|5|4|1|0|0|4|0|
|5 / 10|7|4|1|2|2|2|0|
|5 / 11|7|4|1|2|2|2|0|
|11 / 11|7|4|0|3|3|1|0|

The backdated amendment first enters on knowledge day 10. Knowing the cancellation on day 11 cannot release the hold at effective day 5. Excess is a review candidate only.

## Reconciliation by deliverable

|Files|Current evidence and remaining gap|
|---|---|
|01, 02, 03|The preview addresses one countable obligation. Retrieval scores cannot establish arithmetic benefit. Spreadsheet performance, product comparisons and novelty relative to temporal databases and legal NLP remain unverified.|
|04, 05|Scoped published evidence and two-sided arithmetic exist. Only the fictional fixture binds history to exact reviews. Real baseline dates use the current workspace zone. Freeze governing zone, language and rule per version before historical use. Legacy aggregate corrections cannot reconstruct this provenance.|
|06, 07|These paired examples exercise withholding and recording time. They are public regression cases. Keep them separate from held-out families. No new benchmark, ablation, human spreadsheet comparison or bilingual evaluation was run.|
|08|No consented demand sample or reviewer agreement. The proposed consecutive sample of 30–40 changes and one-third feasibility threshold across at least three agencies remain proposals.|
|09, 10|Offline boundary reached. Approval, proposal decisions and cash accounting remain separate. A future D1 experiment needs isolated authorization, tenant checks, concurrent one-winner tests, authorized idempotent replay and rollback evidence before any write claims.|
|11, 12, 13|References and dated market or regulatory leads require primary verification. Defer exports and commercial estimates. Illustrative INR amounts provide no measured benefit.|

## Local verification

Node 24.22.3 with installed dependencies. All commands below exited successfully. The extended suite includes the 66 integration tests, including manual review and client approval. The build reported vinext static route classification limitations. Worker bundling used dry-run only.

```sh
pnpm exec tsx --test tests/entitlement-preview.test.ts  # 7 passed
node --test tests/integration.cjs                     # 66 passed
pnpm exec tsc --noEmit
pnpm run build
pnpm exec wrangler deploy --dry-run --config workers/wrangler.documents.jsonc --outdir "$PWD/outputs/docworker"
CHROMIUM_PATH=/usr/bin/chromium node --test tests/integration.cjs tests/entitlements.test.mjs tests/pilot-browser.cjs tests/restore.cjs tests/document-worker.cjs tests/release-config.mjs  # 74 passed
pnpm exec tsx --test tests/retrieval-bench.test.ts    # 3 passed
pnpm run bench test
pnpm run bench:compare test
pnpm run bench:classify test
node scripts/check-study.mjs                         # G19 verified, 100 questions
```

## Next decision and fictional review worksheet

The register is a test oracle. It cannot discover omitted real sources, authenticate reviewers or establish that completed work met the acceptance trigger. Four synthetic batch IDs supplement one aggregate log entry. Only the four listed horizons are supported. No production operations or external studies were performed.

For each pair above, give independent reviewers only the visible fictional records, without the answer table. Copy this blank row per review. Record the reason for abstaining whenever scope, acceptance, precedence or completeness is uncertain.

|T / K|Reviewer and actual review time|Scope, rule and period|Visible anchors and batch IDs|Missing or conflicting evidence|Complete and why|Covered / excess or unknown|
|---|---|---|---|---|---|---|
| | | | | | | |

Compare independent judgments before adjudication. Resolve whether completion proves acceptance and how to identify re-imported batches. Stop before persistence until reviewers agree on completeness, permissioned evidence demonstrates countable demand and migrations receive explicit approval. Keep real balances unknown and manual decisions available.
