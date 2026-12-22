# Local evidence · 14 December 2026

Baseline 6ab8cda, Node 24.22.3 (CI targets 22), pnpm 11.25.0. Frozen install passed twice. node --test tests/integration.cjs passed 20/20 using SQLite and simulated identity. TypeScript --noEmit and pnpm run build passed with Vinext route classification advisory. Local Wrangler applied 0000 then reported no pending migration. Portable dev returned ScopeLedger HTML, anonymous workspace 401 and a workspace array after local mock sign-in. No hosted acceptance implied.

## Foundation branch

- node --test tests/integration.cjs passed 25/25, zero skipped. Added a 505-event tied timestamp fixture with concurrent insertion, tenant and entity isolation, invalid inputs, revoked access, reference-only logging, totals, all 100 role/from/to combinations, rounding and hosted identity normalization.
- pnpm exec eslint features/activity features/requests app/api/events lib/identity.ts and node node_modules/typescript/bin/tsc --noEmit passed. CI lints the feature directories and events handler. Full-repository lint was not run.
- pnpm run build passed. Vinext still reports static route classification limitations.
- CHROMIUM_PATH=/usr/bin/chromium node --test tests/activity-browser.cjs passed 1/1 using environment Playwright and Chromium with a labelled local sample workspace. The script requires Playwright available to Node and the portable dev server. It requests two rows per page from real local D1, moves forward and back by keyboard and checks document width at 390px. Early exploratory attempts acted before hydration. The saved test waits for workspace loading. Browser tooling is not pinned in this repo.

No hosted dispatcher, external client, cloud D1, performance SLA, accessibility audit, backup restore or production rollout verified.

## Register, roster and export follow-up

- 30/30 Node tests passed. The 125-request case compares every ID, project count and commercial totals with the original calculation. Tests cover literal wildcards, client filters, empty results, rejected cursors, tied timestamps, unauthorized reads, roster boundaries, CSV continuity and interruption after access loss.
- At the pilot limit of 2,000 synthetic pending requests for one project with 1,000-character descriptions, raw JSON was 2,871,284 bytes for the full response and 8,881 bytes for dashboard mode. One run of 20 in-process SQLite dashboard reads measured p50 2.22 ms and p95 4.95 ms. Only the payload reduction is asserted. These measurements exclude network and hosted D1 overhead.
- Local Playwright and Chromium passed 2/2 checks using the fictional workspace. Coverage includes Team access, keyboard pagination, 390px activity layout, request search and details, and CSV download. Browser paging uses a two-row page size against local D1.
- Targeted CI ESLint, TypeScript no-emit and production build passed. Vinext repeated its route classification advisory. No staging deployment or external sign-in was exercised.

## Phase 2

33/33 integration checks passed. The independent flow uses real oauth4webapi validation against synthetic discovery, token and JWKS responses with an ephemeral RSA signing key. Checks include verified email, PKCE, organization creation and switching, account separation, invite acceptance/decline/revocation/expiry, roles, removal, sign-out, session expiry, verified address changes and configuration failure. A separate SQLite migration test preserves prior project terms and membership. Local Wrangler applied 0001 once and found no remaining migrations.

3/3 Chromium tests passed on the portable Sites fixture including owner sign-in, invitation creation and revocation, and sign-out. Frozen pnpm install, targeted CI ESLint, TypeScript and production build passed. No live OIDC, staging, recovery, transactional email or public deployment was tested.

## Phase 3

34/34 integration checks passed. Tests use synthetic PDF, DOCX and TXT files and cover anchors, digest reuse, download, invalid and oversized files, tracked changes, stale revisions, review completeness, roles, cross-project and organization reads, immutable history, request links and a future amendment. Local Wrangler applied 0002 and 0003 and subsequently found no pending migrations.

4/4 Chromium tests passed with local D1 using the portable identity fixture. The new flow posts DOCX and PDF through the Worker, uploads TXT through the UI, publishes two versions with an explicit replacement, checks the historical request link and verifies a 390px viewport. An initial browser run navigated before hydration. The test now waits for workspace data and the overview heading. Frozen dependency install, CI-targeted ESLint, TypeScript no-emit and production build passed. Vinext retains its route classification advisory. No real customer documents or hosted staging were used.

## Phase 4

35/35 Node integration checks, 2/2 benchmark checks and 4/4 local Chromium workflows passed. Coverage includes duplicate and tied ranks, stale or altered evidence, draft denial, cross-project reads, model inference, historical switching and explicitly blocked model downloads. The first worker test uncovered a missing ONNX runtime module. Adding that same-origin module resolved loading. Frozen installation, targeted ESLint, TypeScript and production build passed. Verified model files in dist/client/retrieval-v1.

The 20-case synthetic test split produced 80 rankings across E0–E3. An independent rerun in the same environment reproduced all 80 rankings. See [reference results and failure analysis](../bench/README.md). No hosted deployment, independent human annotation or downstream classification evaluation occurred.

## Phase 5 · Scope analysis

Local verification passed 37 integration, 2 benchmark and 4 Chromium tests, frozen install, targeted ESLint, TypeScript and production build. Development macro-F1 was 0.600 (15 cases). Test macro-F1 was 0.535 (20 cases), citation precision 82.4% and recall 58.3%. Ten test predictions were insufficient evidence against four gold examples. Provider tests used a fixture. Live inference and staging were skipped because no service was configured.

## Phase 6 estimate editor · a1101f3

Local runs passed 49 integration tests, 3 retrieval tests, 1 document worker emulator test and 6 Chromium tests. The contract flow saved an itemized estimate, checked a 52.25 total and revisited a prior version. TypeScript, the CI ESLint selection, worker dry run, all three dev benchmark commands and production build passed. Vinext still warns about route classification. Hosted services and production migrations were outside these checks.

## Invoice ledger · 5653992

50 integration tests passed including concurrent submissions, role and tenant isolation, cancellation, partial receipts, reversals, refunds, credit notes and currency mismatch. The modified Chromium contract test passed after reopening the request following approval. TypeScript, commercial and ledger ESLint checks and production build passed with the existing Vinext classification advisory. Only the modified browser flow was rerun for this checkpoint.

## Portfolio reconciliation · c096ce4

51 integration tests passed including local midnight, currency conflict, separate overlapping delays, partial receipts, credit and historical balance checks. The Chromium contract flow selected a single project at 390px, confirmed the remaining 5.00 and checked zero before issuance. TypeScript, targeted commercial and portfolio ESLint and production build passed with the existing route advisory.

## Proposal drafts · 2c0e27a

52 integration tests passed, including draft revision conflicts, review freshness, role checks and exclusion of internal fields. Chromium downloaded and parsed a multipage PDF with a 1,500-character continuous field, 52.25 total and final instructions. A first-use Vite reload interrupted the initial run. Pre-optimizing pdf-lib and waiting for server startup resolved it. The full contract flow passed after restart. Inspected a rendered sample and tightened spacing. TypeScript, proposal ESLint and production build passed with the existing Vinext route advisory.

## Issuance and comparison · 7d87d45

53 local integration tests passed. Simulated independent sessions covered missing contact rights, a second account with the same mailbox, duplicate issuance, supersession, revocation, audit counts and the manual-decision lock. Chromium exercised version comparison and draft PDF download in Sites mode. Issuance controls were unavailable in that mode as intended. TypeScript, targeted ESLint and production build passed with the existing Vinext advisory. Live identity and issued PDF rendering remain unverified.

## Section 16 portal

55 integration tests passed including simulated OIDC proposal return, inactive contacts, same-mailbox account mismatch, expiry, revocation, stale versions, concurrent duplicate decisions, comment history and exact approved ledger balance. The contract Chromium workflow passed. A separate 390px Chromium test with intercepted portal responses verified sign-in link, comparison, approval confirmation and PDF text including ID, fee and message. TypeScript, targeted lint and production build passed with the existing Vinext route advisory. Browser authentication against a real issuer remains unverified.

## Section 17 notifications

56 integration tests passed with local SQLite and a simulated delivery binding. Verified deduplication, concurrent claims, backoff, terminal failure, owner authorization and read markers. A disposable D1/R2 worker test processed one document alert across two ticks with transport disabled. The Chromium contract flow verified read and unread controls plus preview at 390px. TypeScript, targeted lint, worker dry run and production build passed with the existing Vinext advisory. Live email remains unverified.

## Section 18 evidence and holds

57 integration tests passed including tied-event JSON pagination, filter validation, restricted project bundles, removal digest and hold enforcement. Five activity browser tests passed after filtering changes. The extended mobile history test passed after waiting for dashboard readiness before reopening Activity. It confirmed filtered JSON download and hold application and release on a fictional project. Worker emulator, TypeScript, targeted ESLint and production build passed with the existing route advisory.

## Account privacy

58 integration tests passed with simulated independent sessions. The closure test covered matching-mailbox isolation, ownership, stale sessions, typed confirmation, revocation and a new principal after signing in again. A separate Chromium UI fixture intercepted account calls and verified the confirmation form. The offline restore fixture checked stale records and byte-identical input files. The worker emulator, TypeScript, targeted auth lint and production build passed with the existing Vinext advisory.

## Source retention and archive closure

59 integration tests passed. Tests included retention conflicts, ineligible closure, read-after-delete storage verification and audit preservation. The local Chromium owner test saved and restored retention settings. The restore and worker emulator tests, targeted lint, TypeScript and production build passed with the existing route advisory.

## Commercial report analytics · 4285c13

60 integration tests passed. Local fixtures checked latest-issue replacement, revocation, zero prices, time-zone expiry, archived projects, correction month boundaries, approval turnaround presence, invoice aging, access restrictions and currency rejection. The 390 px contracts workflow checked the fictional label, client and project selection, monthly activity and historical balance. After adding ledger details, tests/portfolio-browser.cjs checked the 320 px report against the local demo API, expanded the activity and invoice summaries and verified an empty historical period. No production data or live provider was used. Period comparisons depend on available history and have not been visually verified against multiple completed months.

## Scope review workspace

Local SQLite integration checks (60 passed) include refusing draft context and retaining version 1 terms after a later publication. The Chromium contract workflow used two fictional versions, inspected the pinned version and amendment count, moved focus by keyboard at 320 px, searched for hosting and expanded adjacent source text. The source download URL was checked. Saving a correction enabled opening the existing estimate editor inside the review. The test returned to request details and continued through the commercial workflow.

Search uses case-insensitive substring matching in reviewed terms. The browser submits up to five matching IDs per page for server verification. Highlighted words are reading aids. Context comes from the stored extraction and checks source, clause ID, anchor and exact text before displaying neighboring passages. Adjacent passages may be outside the published scope. This test does not establish OCR fidelity or verify visual placement in a PDF.

## V2 phase 1 • read-only revision preview

Based on a831e3d. The existing offline entitlement suite passed three tests before changes. The synthetic reproduction and coverage rules are in [the preview guide](research-v2/READ-ONLY-PREVIEW.md).

- 1172f72 adds four calculation tests to CI. The local TypeScript test run passed those four and three retrieval tests.
- f4898c3 adds authorization, pinning, read-only and workflow checks. The six-file extended command in study/README.md passed 74 checks after local Worker bundling. Playwright and system Chromium were supplied by the test environment.
- Seven serial browser tests passed across contracts, onboarding, portal, portfolio, privacy and responsive views on the disposable portable server. The contract test also passed on a fresh demo. This was a targeted run, not every browser test in the repository.
- Frozen dependency installation, TypeScript, targeted ESLint for the TypeScript changes and production build passed. Vinext reported its route classification advisory. No live deployment or agency evidence.

## Goal 15A • local stability at 2cf72da

[Stability report](GOAL-15A-STABILITY-REPORT.md) from a636a3c. Package and tracked lint each went from 72 errors to zero errors and warnings. TypeScript and production build passed. 71 Node tests and 5 distinct Chromium tests passed. Both fresh and reused demo runs verified history/export and logout through refresh. Local fixtures only. Hosted identity and production readiness remain open. See [next-account instructions](../handoff/After-Goal-15A.txt).
