# ScopeLedger AI • Next account implementation plan

**Status — the read-only preview is implemented locally and tested.** See [the Phase 1 guide](READ-ONLY-PREVIEW.md) and [the evidence register](RECONCILIATION.md). The original planning notes below remain provisional. Results reconciliation and all persistent entitlement work are pending.

Repository [sam300705/scopeledger](https://github.com/sam300705/scopeledger), branch `feature/scopeledger-ai-foundation`. The reviewed GitHub snapshot is `41594a55980d5d4fde7707e0b7bb97977d257d98`. Its application, experiments, tests and schema match engineering checkpoint `709661f6777dd3b5b341c3e7b78b3fdbc886d779`. The later commit added research inputs and archives. Use branch HEAD for recovery. Do not reset the branch to either checkpoint.

## Start here

The proposed contribution is to show **how much of a request is covered by an agreement, using the evidence known at a specified time**. Keep evidence retrieval and human approval. Start with one unambiguous, countable unit such as a revision round. A quantity above the balance is a candidate for review. It never authorizes a charge.

The available eight-page Deep Research V2 PDF provides the recommendation and the names of 13 outputs. Its page 6 links point to the originating session. The results archive `ScopeLedger-Deep-Research-V2.zip` was unavailable for this review. The [input kit](ScopeLedger-Research-Kit-V2.zip) contains the prompt, prior competitor materials and source ZIP only. None of the 13 individual outputs has been reviewed. The map below connects the PDF topics to repository evidence and proposes work pending reconciliation. Do not present these proposals as specifications extracted from missing files.

When the results ZIP is available, inventory the 13 files, verify their provenance and read them as reference material. Record differences, especially between files 04, 05, 09 and 10 and the current branch. Confirm the user's implementation scope before editing code. Keep private reports and agency records outside the public repository.

## Thirteen topics to reconcile

| Expected file from PDF page 6 | Existing evidence | Decision or gap for the next account |
|---|---|---|
| 01_Decision_and_Research_Report.md | [Pilot paper](../study/paper.md) reports 11/20 correct decisions despite perfect top-three retrieval on 16 evidence-bearing requests. | Test whether quantities and dates explain enough real disputes to justify this direction. Avoid assuming the pilot errors were all numerical. |
| 02_Competitor_Evidence.csv | [Earlier comparison](ScopeLedger-competitors.csv) includes public projects with quotas, counterevidence and approvals. | Verify commercial claims separately. Compare partial allocations, concurrent reservations and late corrections against the strongest substitute. |
| 03_Literature_and_Prior_Art.csv | [Methodology](../RESEARCH_METHODOLOGY.md) and the paper document the retrieval baseline. | Check prior work on temporal obligations, contract inference and usage balances before making novelty claims. |
| 04_Repository_Gap_Map.csv | `db/schema.ts` links changes, analyses and estimates to baseline versions. `app/api/baselines/route.ts` tracks publication and effective dates. | There is no application entitlement ledger in that schema. Distinguish the commercial money ledger from unit consumption. |
| 05_Entitlement_and_Temporal_Design.md | `experiments/entitlements.mjs` and `tests/entitlements.test.mjs` cover two time cutoffs, reservation, conflicts and replay in SQLite. | Add reviewed unit definitions, linked reversals, evidence completeness and D1-safe writes in separate stages. |
| 06_Benchmark_and_Annotation_Protocol.md | `bench/README.md` describes 50 synthetic requests across ten families. Published test families have already been inspected. | Keep them for diagnosis. Plan 120–180 atomic decisions across at least 24 independent families, freezing 8–10 families for final testing. Require independent double annotation and adjudication. |
| 07_Experiment_Matrix.csv | `bench/compare.ts`, `bench/classify.ts` and `scripts/check-study.mjs` distinguish comparison and standalone results. | Test provided evidence versus retrieved evidence, then change one factor at a time. Include a spreadsheet and an approved general AI baseline with identical inputs. |
| 08_Agency_Pilot_and_Cost_Model.md | `docs/study/pilot.html` and `tests/pilot-browser.cjs` are fictional rehearsals. | With permission, independently assess 30–40 completed changes across agencies. Count disputes for which units, rules and dates are recoverable. Include setup and review time. |
| 09_Architecture_and_12_Week_Plan.md | Existing Workers, D1, Drizzle, review UI and commercial routes provide the foundation. | Reconcile the provisional stages below with the actual plan. Avoid a new graph database until a measurable need exists. |
| 10_Next_Coding_Agent_Prompt.txt | `features/analysis/domain.ts` treats incremental quantities as unclear when evaluating caps. `features/analysis/panel.tsx` provides the review interface. | Start with the read-only decision below when authorized. Preserve the manual path. Do not turn uncertain findings into price suggestions. |
| 11_References.bib | Existing study references cover several retrieval sources. | Verify source URLs, authors, dates, and attached claims. Distinguish peer-reviewed evidence, official guidance and prototypes. |
| 12_India_EU_Opportunity.md | `app/api/portal/route.ts`, `app/api/ledger/route.ts` and `app/api/export/route.ts` cover related workflows. | Investigate a redacted change record with governing language, translation, approval version, currency, time zone and payment reference. Verify applicable rules at execution time. |
| 13_Economic_Impact_Model.csv | `features/commercial/ledger.ts` and `features/commercial/portfolio.ts` separate financial states. | Model incremental net receipts against a credible comparison. Deduct tool and reviewer costs. Include zero and negative outcomes. Do not treat approved quotes as cash or GDP. |

## First bounded task after authorization

**Weeks 1–2 • Read-only entitlement preview.** First reproduce the current behavior with fictional fixtures. Agree on a reviewed counting rule, obligation identifier, baseline, source anchor, project, unit and period. Use a pure calculation with independently specified effective and recorded cutoffs. Return covered, excess, balance, evidence references, conflicts and the reason for any unknown result. Where reviewed source data is missing, show unknown. Never infer zero prior use. Do not introduce writes, prices, payment actions or automatic approvals in this slice.

The existing experiment sums reversals and releases. Check each against its original event before using a balance. Reject wrong terms, duplicate reversals, incompatible units and over-release. Keep historical evidence pinned. Evaluate server-side permissions using `features/contracts/access.ts` and the role boundaries in `app/api/analyses/route.ts`. Start with owner and reviewer access to the proposed preview. Do not expose internal evidence through public proposal links.

For each compatible reviewed term, calculate allowance as grant plus applicable amendments, consumption net of verified reversals and reservations net of releases. Remaining balance is the nonnegative difference. Covered quantity is the lesser of remaining balance and validated incremental demand. Show any existing deficit separately. Display both supporting evidence and clauses that could weaken a proposed charge.

### Acceptance examples for the next account

| Scenario | Expected behavior |
|---|---|
| Five rounds granted, two added, four consumed, one reserved, four more requested | Two covered and two excess. No persistent change from repeated previews. |
| Release the one reservation | Three covered and one excess on a new preview. Preserve the previous result. |
| The amendment was effective March 1 but recorded March 10. Evaluate March 5 with the reservation still outstanding. | Assuming records then appeared complete, zero covered and four excess as known March 5. With March 10 knowledge, two covered and two excess. Preserve both views. If a gap was known, return unknown. |
| Wrong period, conflicting precedence, missing source, unlinked reversal or unclear definition of a round | Require human review and explain the missing fact. |
| A covered defect accompanies extra revisions | Evaluate the warranty independently and keep it out of the revision count unless the terms explicitly link them. |
| Foreign workspace, unrelated project or revoked reviewer | Deny access without exposing quantities or evidence. |
| Model unavailable | Authorized manual review and existing proposal workflow remain usable. |

## Later stages and stop conditions

- **Weeks 3–5.** If initial evidence supports the use case, propose additive migrations after the latest migration at execution time. Introduce reviewed terms and attributable events with effective and recorded timestamps. Link reservations, releases, consumption and reversals. Preserve earlier versions and avoid backfilling guessed balances.
- **Weeks 6–8.** Test conditional writes with D1 and its emulator. Do not copy interactive SQLite transactions into Workers. A zero-row conditional update is not automatically a failed batch. Prove failed claims cannot append a reservation or success audit. Require expected revision, tenant-scoped idempotency, payload equality and atomic audit. Test two concurrent attempts for the final unit, replay, stale consent and rollback. Retain conflicts for human review.
- **Weeks 9–10.** Add historical comparison and evidence that challenges an extra charge. Trace the exact baseline through review, estimate and issued proposal. Require fresh client consent on material changes. Never rewrite accepted decisions or silently revise paid invoices.
- **Weeks 11–12.** Run frozen evaluation and rehearse the two-date example with and without the classifier. Only if justified, prototype the redacted cross-border evidence export. Defer autonomous negotiation, revenue forecasts, payment processing and trade-compliance claims.

Begin dataset design and permission planning early. Report wrongly proposed extra units among truly covered units alongside decision coverage, missed extras, abstention, exact splits, time correctness, duplicates and reviewer time. Report item and unit denominators separately. If countable disputes are rare or a spreadsheet performs as well with less work, narrow to evidence review and historical explanation.

## Verification and handoff

The [saved checkpoint log](Verification-709661f.txt) records 74 checks plus three benchmark tests. They are historical results. Use the [recovery guide](../study/README.md) for the frozen install, worker dry run and test prerequisites. Before reporting new work, run focused tests, route and browser regression tests, TypeScript and the production build. Keep hosted D1, real identity providers, independent annotations and pilot outcomes distinct from local fixtures.

**Suggested message for the next account**

> Open sam300705/scopeledger on feature/scopeledger-ai-foundation. Read docs/research-v2/NEXT-ACCOUNT.md. Check HEAD and local changes. Reconcile the actual 13-file results archive if attached, recording missing or conflicting evidence. When I authorize coding, start with the read-only entitlement preview and the acceptance examples. Preserve manual fallback, existing approvals and historical evidence. Report tests, changed paths, commit and unresolved risks before proceeding to write operations.
