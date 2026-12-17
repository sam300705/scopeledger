# Implementation status

Phase 0 local audit and design recorded. Separate report comparison pending. Phase 1 starts with event history. Phases 2–10 pending.

## Phase 1 · local foundation

- 1341654 added the authorized history service, safe failure references and shared sample pricing.
- 30f57b8 introduced ActivityLog in both the workspace and request sheet, four-row dashboard history, targeted CI lint and a local browser check.
- 909c34b extracted request summaries with one pass over requests. Project and client maps replace repeated scans. Totals remain independent of filters.
- The hosted provider adapter was taken explicitly from #2 at c8f978f. No PR merge, public identity fallback, production migration or deployment.

### Register and roster follow-up

- e1b3371 moves request filtering and pagination to D1. The dashboard reads per-project totals and five pending decisions. The prior in-memory calculation serves as a regression oracle.
- 082cd87 moves the roster to Team access. History, team and register share cancellable page loading.
- ae25018 streams exports and checks membership between batches. The 2,000-request smoke test is documented in TEST_REPORT.

### Remaining gates

The register uses the query and cursor conventions from #2 where compatible with 0000. Reconcile its dates, search semantics and financial fields before adopting #2. Its overview expects archived_at and approved_amount absent on main. Rehearse pending migrations against a disposable restore and verify partial deliveries. The dashboard still returns all pilot projects and workspace choices. Measure staging latency, export query limits and multi-account access before releasing.

Phase 2 needs an approved issuer, redirect origin, session storage and recovery policy. Require a separate staging deployment and verified identity mapping before migrating accounts. Provider-specific work and downstream phases remain open.

## Phase 2 · local implementation

Independent OIDC, organization creation and switching, an in-app invitation inbox, acceptance, decline, owner revocation, role changes and removal are implemented. Existing Sites projects stay in their original organizations. The selected provider, verified staging journeys and any requested cross-provider transfer remain open. See PHASE_2_AUTH.md. Separate client/contact entities and external-client decisions remain future work.

## Phase 3 · local implementation

The evidence vault supports bounded TXT, DOCX and PDF ingestion, classification suggestions, manual review, explicit amendment precedence, published version history, original downloads and request-time baseline links. See EVIDENCE_VAULT.md. No external processing or storage was provisioned. Large documents, production scanning, OCR, deletion, hosted validation and search indexing remain open.

## Phase 4 · local implementation

Browser BM25, local MiniLM embedding, exact cosine ranking, reciprocal rank fusion, source revalidation and [ScopeChangeBench](../bench/README.md) E0–E3 are implemented. The reference dataset has 50 synthetic cases. Remaining gates include hosted asset delivery, representative scale and latency, independent annotation and a larger frozen evaluation. No automatic scope recommendation is made.

## Phase 5 · Scope analysis

The local workflow supports editable items, five outcomes, pinned citations, manual review and separate corrections. See [scope analysis](SCOPE_ANALYSIS.md). Hosted inference and staging remain unverified.

Current recovery and subsequent work are tracked in MASTER_COMPLETION_STATUS.md.

## Current handoff

The earlier phase notes are historical. Follow [the completion tracker](MASTER_COMPLETION_STATUS.md) and [acceptance matrix](ACCEPTANCE_MATRIX.md) for the current phase numbering. Phase 6 now includes [versioned estimates](COMMERCIAL.md).
