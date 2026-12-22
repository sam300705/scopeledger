# Completion log

## Recovery · 867f7d7

Frozen install succeeded with pnpm 11.25.0 and Node 24.22.3. SQLite integration passed 37 tests and retrieval passed 2. See REPOSITORY_AUDIT.md for missing history. Resume with organization management. No PR merged.

## Identity checkpoint · a17b3aa and 19c03d6

Two API workflows verified locally in tests/integration.cjs with SQLite and the OIDC fixture. Ownership transfer swaps confirmed membership and owner with an event in one transaction. Session management reports expiry and revokes other sessions for the current account. UI entry points are Team and Account sessions. No database migration needed. See docs/PHASE_2_AUTH.md. Integration 37 passed, TypeScript, targeted lint and production build passed. Browser and live identity checks for these controls remain open.

Resume on feature/scopeledger-ai-foundation. The master goal is the attachment beginning 21f12575 (Sediment file_0000000087208208aed7729547cb9d2f). Recovery tracker commit 42227ae. Continue section 5 account settings, deletion requests, organization settings and archival, then section 6 additive client and project management. Audit remains in progress. Section 13 has an existing optional provider adapter with non-atomic quota checks. No external deployment performed.

## Settings checkpoint · 2b30702 and a673f89

Migration 0005 applied on local D1. Profile display name, pending deletion and cancellation passed SQLite route checks with fixture identity. Organization settings, locked currency, owner-only archive and restore, invitation cancellation and calendar boundary passed. Chromium exercised the monogram and locked currency. 39 integration tests, 2 retrieval tests, 4 browser tests, TypeScript, CI lint scope and production build passed. No hosted account deletion, image logo uploads or live OIDC verification. See PHASE_2_AUTH.md, API_REFERENCE.md and DATA_MODEL.md.

## Client directory · 38aa82e and 54f4b7e

Applied additive migration 0006 on local D1. API, project linkage and contact permissions in app/api/clients and features/clients passed local checks. Migration fixture preserved snapshots across tenants. Client screen persisted a fictional billing contact through reload. See CLIENT_DIRECTORY.md for association rules, legacy snapshots and limits. 41 integration and 5 browser tests passed, 2 retrieval tests passed at the preceding calendar checkpoint. TypeScript, CI lint scope and production build passed. No live external identity or portal verification.

Next continue section 6 project editing, milestones, assignments, search, pagination, archival and restoration. Preserve historical financial amounts and evidence. The new master goal is in /workspace/attachments/21f12575-af2c-4c11-9787-8805a05bc347/Pasted text.txt. Section 5 and 6 gaps are listed in ACCEPTANCE_MATRIX.md. Keep advancing through the remaining sections per section 48. Local dev server used pnpm run dev --host 127.0.0.1 and CHROMIUM_PATH=/usr/bin/chromium. Check whether it is still running before restarting.

## Project and document checkpoint · 08b627a, 06e5884, 47e3446, 63dcb99

Migration 0007 applied on local D1. Projects support revision-checked editing, member assignments, milestones, status, owner archive/restore, search, cursor order and project activity. Historical request rates remain pinned. Archive stops new intake and retains access to historical work. See API_REFERENCE.md and DATA_MODEL.md. Source deletion checks ownership, digest, version references and revision links. Added configurable limits, service adapters and additional extraction suggestions. See EVIDENCE_VAULT.md and DEPLOYMENT_GUIDE.md.

43 integration tests, 6 Chromium tests, 2 retrieval tests, TypeScript, CI lint scope and production build passed. Dev server logged a multiple-renderer warning and Vinext could not statically classify all routes. No hosted scanner or OCR tested.

Resume section 7 of /workspace/attachments/21f12575-af2c-4c11-9787-8805a05bc347/Pasted text.txt. Implement private R2-compatible storage with D1 local fallback, retry-safe background extraction and reconciliation, then section 8 amendment analysis. Remaining goal is much broader. Follow section 48 in order, including research and delivery packages. Check git status and localhost:5173 first. No new remote pushes.

## Storage, scheduled extraction and amendments · 3033f18 and e2a63a0

Applied 0008 on local D1. Private storage stages bytes until digest verification, supports local D1 records, leased background work, retry and cleanup. Owner inventory checks stored object links and malformed extracted records. See DEPLOYMENT_GUIDE.md for private bindings and disposable emulator command. No actual cloud resources provisioned. Amendment review highlights wording, simple amounts and quantities, with potential conflict pairs. Reviewers decide precedence. See EVIDENCE_VAULT.md.

45 integration, 6 Chromium, 2 retrieval and 1 Miniflare D1/R2 scheduled-worker test passed. TypeScript, CI lint and production build passed. The worker default export warning was fixed and its lint, bundle and emulator test rerun. No remote push or deployment this checkpoint.

Continue sections 9–13 of /workspace/attachments/21f12575-af2c-4c11-9787-8805a05bc347/Pasted text.txt. Read the detailed constraints in those sections, especially train/dev/test independence. Hugging Face returned 403, npm accessible via npm --cache=/tmp/scopeledger-npm. Python sklearn and numpy present. Existing MiniLM runs locally. Prioritize atomic request decomposition, structured quantities, commercial guidance, real learned reranking and provider boundaries including atomic usage limits. Follow section 48 for subsequent work. Check localhost:5173 and current Git branch first.

## Analysis and commercial estimates · Phase 6 in progress

- 99d191e adds atomic provider reservations, limits, cancellation and cost records. Hosted inference remains unverified.
- feb5b6b adds list decomposition, quantity extraction and review guidance. Complex language and units still require human checks.
- 37708a5 compares five retrieval methods. See RESEARCH_METHODOLOGY.md for the pilot limitations.
- 44a8e86 and a1101f3 implement versioned internal estimates and the scenario editor. See COMMERCIAL.md. Migrations 0009 and 0010 were applied locally only.

### Prompt for the next account

Continue ScopeLedger on sam300705/scopeledger branch feature/scopeledger-ai-foundation. Read docs/MASTER_COMPLETION_STATUS.md, docs/ACCEPTANCE_MATRIX.md and docs/COMMERCIAL.md. Check git status, migrations and tests before editing. Resume Phase 6 at section 14. Add a currency-safe ledger for invoices, partial receipts, credit notes, cancellations, refunds, corrections and reversals. Reconcile balances, overdue status and historical totals. Keep approved value separate from cash received. Preserve integer minor units and server authority. Then implement section 15 versioned proposals with client-safe PDFs and section 16 verified recipient access and decisions. Test tenant boundaries, stale revisions, redaction and arithmetic. Record evidence and limitations in the tracker. Use local fixtures and avoid production changes. The original master prompt is a separate attachment and may need to be attached again.

## Phase 6 · transaction history · b52549a and 5653992

Migration 0011 applied locally. Owners can record an invoice for an approved or delivered request, partial payments, refunds, credits, linked reversals and cancellation. Each write checks the prior sequence and records an event atomically. The contract browser flow verifies overdue state and a 5.00 remaining balance after receiving 2.50 against 7.50.

This supersedes the ledger task in the earlier handoff. Continue section 14 with project and organization reconciliation grouped by currency, historical reporting and schedule analysis. Then proceed to sections 15 and 16. The request fee remains the authority for manual approvals. Keep internal estimates separate until an issued proposal can bind an exact client decision. See COMMERCIAL.md for operator instructions.

## Phase 6 · portfolio reconciliation · 12b87f7 and c096ce4

Owner Overview now includes Commercial report. Current budget, requests and separate schedule estimates accompany a date-filtered transaction ledger. One currency per organization. Conflicting currencies stop reconciliation. See COMMERCIAL.md for historical limits.

Continue section 15 of the master attachment with client-safe proposal snapshots, draft revision history, human confirmation and downloadable PDFs, then section 16 recipient access. Inspect analysis_reviews.decisions, client contact bindings and the existing manual change decision endpoint. Preserve exact accepted amounts for ledger reconciliation.

## Section 15 · draft proposals · a8d2b44 and 2c0e27a

Migration 0012 applied locally. Owner and editor drafts preserve a versioned public projection of a reviewed estimate. Saved versions support preview, reuse of terms and branded PDF export. See COMMERCIAL.md for limitations. No external delivery.

Continue section 15 with version comparisons and owner issuance. Require explicit verification of all client-facing text, resolved review labels, a current estimate and a project-linked recipient authorized to decide. Protect issuance, withdrawal, expiration and supersession against races with manual decisions. Then implement section 16 account binding and approval. Preserve the exact issued amount, currency and history through invoicing.

## Section 15 · issuance and comparison · 0f0aeee and 7d87d45

Applied 0013 locally. Owner issuance matches a verified OIDC account ID and authorized contact email. Latest issued sequence determines supersession. Manual decisions require revocation of the latest issue. Staff can compare versions and download status-aware copies. See COMMERCIAL.md for limits.

Next implement section 16 external portal. Enforce the frozen proposal_issues recipient ID and active contact rights on every read and write. Preserve the exact proposal route through OIDC login. Support decisions, comments, atomic audit and exact approved total for the ledger. Reuse the independent proposal integration fixture. No live OIDC provider or deployment verified.

## Section 16 · recipient portal

Applied 0014 locally. 8044450 added OIDC return binding, recipient history and atomic decisions. The portal supports version comparisons, responses, feedback and downloadable records. Agency users see feedback from the corresponding issue. See COMMERCIAL.md and TEST_REPORT.md. No live OIDC deployment, automated delivery or signature certification.

Continue section 17 of /workspace/attachments/21f12575-af2c-4c11-9787-8805a05bc347/Pasted text.txt. Inspect the scheduled document worker before adding notification processing and durable retry handling. Preserve recipient isolation and audit consistency. Follow subsequent sections in order and keep the acceptance matrix current.

## Section 17 · notification outbox and monitoring

Applied 0015 locally. 703c2a3 added outbox triggers, queue leases, reminders and a private transport adapter. The owner dashboard includes notification controls and monitoring. See NOTIFICATIONS.md for limits. Live mode is disabled by default. No real messages sent or service provisioned.

Continue section 18 of /workspace/attachments/21f12575-af2c-4c11-9787-8805a05bc347/Pasted text.txt. Inspect activity history and existing exports, identify missing evidence categories, then implement privacy controls and evidence reconstruction. Continue subsequent sections in order.

## Section 18 · filtered timeline, exports and preservation

Applied 0016 and 0017 locally. e98773a and 8710392 add event filters, owner project bundles, removed-source identifiers, authenticated proposal access logging and filtered exports. Project document holds protect source and draft removal and saved review decisions. See EVIDENCE_HISTORY.md for limits.

Continue section 18 of /workspace/attachments/21f12575-af2c-4c11-9787-8805a05bc347/Pasted text.txt with privacy access and deletion case management, retention, authentication administration history and backup reconciliation. Preserve historical agreements and commercial decisions. Follow subsequent sections in order.

## Section 18 · account privacy and restoration checks

Applied 0018 locally. 29cea15 added account-scoped activity and personal exports plus verified local closure for eligible OIDC principals. d1c40eb added read-only SQLite restoration comparisons. See PRIVACY_MODEL.md for preserved references, external identity and backup limitations.

Continue section 18 of /workspace/attachments/21f12575-af2c-4c11-9787-8805a05bc347/Pasted text.txt with organization deletion safeguards, retention and verification of derived data cleanup. Protect published and commercial records. Follow sections 19 onward for product polish and subsequent requirements. No production changes.

## Sections 18–20 · retention, responsive layouts and client access

Migration 0019 was applied locally. c95c240 and 69317a0 implement minimum document age, storage deletion checks and owner closure of empty archived organizations. Audit references survive closure. See PRIVACY_MODEL.md.

6de2423 and 1a33adc cover mobile navigation, table layout and the public interactive example. See RESPONSIVE_AUDIT.md. Pilot pricing remains hypothetical. The client inbox at /portal uses the existing independent recipient permissions across agencies. Integration checks use local SQLite and simulated OIDC. Browser checks use fictional data.

Continue section 20 of the master request with the human review queue, usage controls and remaining screen gaps before advanced analytics in section 21. No production migrations or deployment.

## Section 20 · review queues and usage visibility

3b181e0 adds Human review and Clarification filters to Change requests via features/requests/queries.ts and app/workspace-app.tsx. features/analysis/panel.tsx refreshes the register on save. The latest run determines queue membership, so a prior correction cannot hide a newer unreviewed analysis. Requests without a run remain in the pending register.

77b004a adds app/api/usage and features/analysis/usage-panel.tsx under Team access. Owners can inspect deployment limits and rolling classifier consumption without viewing individual records. Unpriced reservations are separated from reported costs. Configuration changes still require the deployment administrator. No migration or live provider call.

All 59 integration checks passed including queue transitions, owner access and accounting. The initial local browser run timed out during workspace startup. The isolated retry and subsequent two-test Chromium run passed (request pagination and filters, owner usage and team workflow). TypeScript, targeted ESLint and the production build passed. See API_REFERENCE.md for scope.

Continue with section 21 executive analytics and track remaining section 20 onboarding and help gaps. Keep unreviewed analyses separate from requests with no analysis, and exclude superseded and revoked offers from pending approvals.

## Section 21 · executive commercial report

4285c13 extends app/api/portfolio and features/commercial/{portfolio,report,executive} with client and project filters, current review and proposal drill-downs, invoice reconciliation, overdue details, recent postings, portal approval elapsed time and monthly trends. Open Commercial report on the owner overview. The previous pending total could not distinguish issued quotes from estimates. The new pipeline uses only the latest active issue and keeps zero quotes distinct. Historical dates apply to ledger activity only. No migration or production change.

See API_REFERENCE.md and TEST_REPORT.md for metric definitions and verification. 60 integration tests, two local browser workflows, TypeScript, targeted lint and production build passed. Remaining gaps include multi-month visual verification and historical pipeline snapshots.

Continue section 22 of /workspace/attachments/21f12575-af2c-4c11-9787-8805a05bc347/Pasted text.txt with the three-pane evidence and human review workspace in features/analysis/panel.tsx. Preserve the existing manual path and pinned evidence. Keep onboarding and help gaps tracked.

## Section 22 · scope intelligence workspace

91e30fb updates features/analysis/panel.tsx and evidence.tsx, app/globals.css and the baseline context API. Reviewers can search the pinned version even when a newer amendment exists, inspect verified extracted text with its neighbors, navigate three panes by keyboard on mobile, and open an estimate after saving the latest review when their role allows. Estimates remain available from request details. Search is literal. Original documents download separately and visual PDF highlighting remains open.

60 integration tests and the Chromium contract workflow passed. TypeScript, targeted ESLint and the production build passed. No migration, deployment or paid service use. See TEST_REPORT.md.

Continue section 23 of /workspace/attachments/21f12575-af2c-4c11-9787-8805a05bc347/Pasted text.txt with guided onboarding and a resumable fictional demonstration. The current How it works view in app/workspace-app.tsx is static. Keep customer data separate and avoid destructive resets.

## Section 23 · guided onboarding

cae316e replaces the static How it works cards with role-aware guidance, saved organization milestones and routes into the existing workflows. See features/onboarding/guide.tsx, app/api/onboarding/route.ts and UNIVERSITY_DEMO.md. Pre-existing fictional requests have no published baseline, so the walkthrough supplies an agreement and explains how to submit a linked request. Restart creates an isolated demo using an organization slot and retains previous records. No migration or deployment.

61 integration tests passed, including owner permissions, demo isolation and independent portal milestones with simulated identity. Local Chromium checked the guide, agreement download, cancelled restart, navigation and progress on return, including 320 px layout. Targeted ESLint, TypeScript and build passed. The ten-minute script has not been timed end to end. Portal decisions require independent test identities and the dashboard shows organization-wide activity rather than a single request timeline.

Continue with defensive engineering and documentation in section 24 of /workspace/attachments/21f12575-af2c-4c11-9787-8805a05bc347/Pasted text.txt. Record verified coverage and external limitations. Preserve local-only test boundaries.

## Section 24 · defensive engineering

8a8bba8 bounds JSON stream decoding in lib/server.ts and adds explicit HTML response policies in next.config.ts. tests/local-headers.cjs checks the built Worker after a wildcard rule missed the root page. See SECURITY_AUDIT.md, SECURITY_TEST_RESULTS.md, THREAT_MODEL.md, PRIVACY_MODEL.md and INCIDENT_RESPONSE.md. 64 integration and restore tests and two local HTTP checks passed. TypeScript, targeted ESLint and production build passed. No migration or deployment. Live provider, infrastructure and backup controls require separate evidence.

Continue section 25 of /workspace/attachments/21f12575-af2c-4c11-9787-8805a05bc347/Pasted text.txt. Prepare environment separation and deployment readiness without provisioning services, changing production, publishing a site or incurring costs.

## Section 25 · infrastructure checkpoint in progress

Queue wake-ups use a generic drain message with scheduled fallback. Added health and readiness endpoints, .env.example and scripts/release-config.mjs. Local integration checks (64) and document Worker test (1) passed. The staging example web configuration completed a Wrangler dry run against the existing build. No live resources were provisioned. Resume by rebuilding the app with these changes, validating generated profiles and completing the section 25 setup, recovery and cost documentation.

## Section 25 · local release verification after fb2fc98 and handoff 9a68cdf

The active master is ScopeLedger-Continuation.txt in this branch. Clean initial checkout, Node 24.22.3 and pinned pnpm 11.25.0. All ten original CI verification commands after install and before build passed. Fresh build passed. Added release input guards, scanner and storage readiness checks, deployment runbooks and isolated profile verification. No migration edits. 65 integration and two config checks passed. All eight example dry runs, migrations 0000–0019, built health and ready, anonymous denial and two header tests passed. Separate restore and document Worker fixtures passed. Remote service configuration, backups and live rollback remain unverified. Section 26 follows up on browser failures in fresh history search and logout plus full lint.

## Section 26 handoff audit of e76a638

Read ScopeLedger-Continuation.txt at the repository root. Its updated opening includes branch history, verified commands, implementation map, remaining release checks, research evidence and a prioritized Section 26 plan. The original 49 sections are intact.

Local rerun passed 68 combined integration, restore and configuration checks, three benchmark tests, type checking, the production build, eight profile dry runs and five HTTP checks. The five-method pilot comparison reproduced all 100 saved prediction objects on 20 previously examined cases. Independent research remains open.

Two targeted Chromium workflows failed on a fresh portable demo. The activity filter expected Project created before creating a fixture. The portable development server rejected a null Origin during logout. Tracked-source lint reported 57 errors and two warnings. Start with those issues. Preserve origin checks. This audit made no application changes and performed no live deployment.

## V2 phase 1 from a831e3d

1172f72 adds a deterministic two-cutoff preview and acceptance tests. f4898c3 adds the owner/reviewer endpoint and scope review panel with verified pinned clauses and a separate fictional exercise. Real usage remains unknown until reviewed histories exist. No schema, money ledger, client authorization, historical experiments or benchmark labels changed. See [verification](TEST_REPORT.md), [the walkthrough](research-v2/READ-ONLY-PREVIEW.md) and [the pending research inputs](research-v2/RECONCILIATION.md). Hosted verification, independent evaluation, agency permissions and bilingual adjudication remain outstanding.

## Goal 1 • Offline independent reviewer toolkit

Implementation 181472c follows 6b91fb4. [Rehearsal and verification](research-v2/GOAL-1.md) covers 12 fictional scenarios per reviewer, isolated forms and validated local collection. The benchmark replay also passed scripts/check-study.mjs. No participant evidence, storage permission or real project balances were added. The [Goal 2 handoff](research-v2/GOAL-2-PROMPT.txt) assigns scoring and agreement analysis to the next account.

## Goal 2 • Offline scoring and agreement

Implementation 166fa95 adds validated scenario pairing, missingness, agreement and harm accounting, plus separate blinded adjudication and reconciliation. See the [guide](research-v2/GOAL-2.md), [coordinator toolkit](research-v2/Goal-2-Toolkit.zip), [SIMULATED reports](research-v2/Goal-2-SIMULATED-reports.zip) and [Goal 3 handoff](research-v2/GOAL-3-PROMPT.txt). A clean ZIP extraction passed eight tests and reproduced all four reports byte for byte. No human evaluation, migration or customer entitlement storage occurred.

## Goal 3 — Offline spreadsheet baseline

[Coordinator guide and downloads](research-v2/GOAL-3.md). Completed a simulated comparison of 24 workbook returns across 12 fictional cases and two slots. Evidence remains insufficient to choose a workflow. Independent review, observed demand, actual effort and migration approval remain open.

## Goal 4 — ScopeChangeBench V2 design

[Protocol and public rehearsal](research-v2/GOAL-4.md). Six public practice decisions, a metadata checker and five design tests are available. The proposed 24-family study has zero admitted families and no independent results. Keep evaluation records private. No change to approval gates.

## Goals 5 and 6 • Offline public benchmark rehearsal

Starting branch 50170fa included the combined instructions after design checkpoint 9de29a0. Goal 5 commit 382cc8c implemented [independent annotation and adjudication](research-v2/GOAL-5.md). Goal 6 commit f9f7325 added [matched evaluation and verification](research-v2/GOAL-6.md). All 134 local checks passed. [Scripted results](research-v2/GOAL-6-SIMULATED.md) support software checks only. No human study, customer demand or commercial evidence was acquired. No schema, product or deployment changes. The three gates remain open. [Next account proposal](research-v2/GOALS-7-8-PROMPT.txt) covers local retrieval adapters and controlled failure analysis.

Coordinator downloads include [annotation](research-v2/Goal-5-Annotation-Toolkit.zip), [evaluation](research-v2/Goal-6-Evaluation-Toolkit.zip) and [combined continuation](research-v2/Goal-5-6-Continuation-Package.zip). Rebuild with `python3 scripts/package-training.py` from the repository root. The packager reads pinned implementation sources, current named guides and fresh simulations only. In docs/research-v2 verify with `sha256sum -c GOALS-5-6-SHA256SUMS`. In each extracted root verify SHA256SUMS. Clean extracts passed 10, 30 and 30 bundled tests respectively and reproduced their simulated reports byte for byte. These are reruns of existing checks.

## Goals 7 and 8 — Local retrieval and failure analysis

[Local run](research-v2/GOAL-7.md) and [controlled comparisons](research-v2/GOAL-8.md) on public fictional evidence only. More relevant retrieval did not change decisions. The warranty check deferred both repairs. No changes to production behavior or study admission. Keep approval gates open.

## Goals 9 and 10 • Public contractual reasoning

Branch checkpoint 7a9c561, protocol 0b0eb7c, [structured accounting](research-v2/GOAL-9.md) 66cc178, frozen English rules 32c3208 and [matched comparison](research-v2/GOAL-10.md) 3ef4c34. All 150 local tests passed. Both CLI reruns matched deterministic artifacts. [Results](research-v2/GOAL-10-SIMULATED.md) compare local computations on public inputs only. A11 matched 12 labels but missed five signed evidence matches. No generalization or commercial finding. [Reports](research-v2/Goals-9-10-Reports.zip) and [proposed continuation](research-v2/GOALS-11-12-PROMPT.txt). No product, migration, permission or billing changes.

## Goals 11 and 12 • Public challenges and controlled abstention

Starting checkpoint 80b6bf5. [Goal 11](research-v2/GOAL-11.md) froze five linked fictional families and isolated extraction, retrieval and assisted arithmetic. [Goal 12](research-v2/GOAL-12.md) tested signed evidence, completeness and selective refusal. Seven of ten scheduled challenge labels matched A11. Citation roles improved signed matches from 13/21 to 15/21. The completeness veto prevented one erroneous exclusion. Broader refusal lost two correct decisions. The partial release remained unresolved. All 166 checks passed plus TypeScript, production build and frozen verification. No independent admissions or production changes. [Next proposed work](research-v2/GOALS-13-14-PROMPT.txt) covers linked evidence, supersession and action scope.

## Goals 13 and 14 • Linked records and governing terms

[Goal 13](research-v2/GOAL-13.md) found a previously missing booking release but lacked authority to apply it. [Goal 14](research-v2/GOAL-14.md) resolved the superseding invoice schedule, preserved active sibling requests and held back two unsafe controls. Integrated correct labels / scheduled on exposed cohorts were 12/12, 8/10 and 14/16. In the latter cohort the remaining two were expected refusals. All 183 tests passed, along with G19, TypeScript, production build and deterministic replay. No independent study or production changes. [Proposed Goals 15–16](research-v2/GOALS-15-16-PROMPT.txt) cover delegated authority and evidence-preserving clarification.

## Goal 15A • local stability at 2cf72da

[Stability report](GOAL-15A-STABILITY-REPORT.md) from a636a3c. Package and tracked lint each went from 72 errors to zero errors and warnings. TypeScript and production build passed. 71 Node tests and 5 distinct Chromium tests passed. Both fresh and reused demo runs verified history/export and logout through refresh. Local fixtures only. Hosted identity and production readiness remain open. See [next-account instructions](../handoff/After-Goal-15A.txt).
