# ScopeLedger audit · 14 December 2026

Starting HEAD 6ab8cda23b0dc7bb0ab4f70d260686a4b8fb4310 on clean work matched origin/main. The two most recent changes introduced and removed a marker after pilot a9cc8ca. GitHub listed two open PRs. Fetched both heads and checked ancestry. #1 (9a7caef) adds invitations, links, proposals, finance and operational migrations. #2 (c8f978f) contains #1 and adds identity binding, indexes, pagination, idempotency and controls for links. Neither is merged or validated here. Review #2 as the superset before adopting schema 0001–0007. Keep its event cursor wire format. Resolve overlapping routes, UI and failure logging explicitly and rerun both suites before integration.

|Area and source|Main at audit|Required change|
|---|---|---|
|app/chatgpt-auth.ts, lib/server.ts, app/api/members|Hosted identity, owner ID, member email and four roles implemented|Independent sessions, verified invitations, separate client audience|
|db/schema.ts, drizzle/0000*, app/api/projects|Fixed project text, budget, rate and due date|Versioned verified clauses, amendments and lineage|
|app/api/changes, lib/domain.ts|Server estimates, strict input, version checks and conditional event insert in batch|Decomposition, retrieval, human review and multiple quotes|
|app/workspace-app.tsx|Copy proposal and staff-entered evidence only|Issued versions and client decisions|
|app/api/export, workspace|CSV with formula escaping, full history export, latest 500 events in UI|Paged history and asynchronous large exports|
|tests/integration.cjs, .github/workflows/ci.yml|SQLite handler tests, typecheck, build|Browser, recovery, staging and research gates|
|Financial records, model providers, file pipeline|Absent on main|See implementation plan|

WorkspaceApp combines request coordination, navigation, modal forms and rendering in 70 long lines. React state, load serial and write lock coordinate reads and writes. Keep the Tailwind theme, sidebar, labelled dialog, sheet and alert primitives. Keyboard behavior remains unverified. Most of the 61 components/ui files aren't imported directly by the workspace. Check transitive use before deletion. Demo pricing duplicates estimateAmount. Workspace GET loads every project, request and member. Truncating those arrays would corrupt totals and local filtering. Export builds the entire CSV in memory. Events have a workspace/time index without an ID tie-breaker. Unexpected error logs include arbitrary messages.

README, BUILD_PROMPT, SALES_PLAYBOOK and RESEARCH describe a private pilot for small service firms. The September desk memo supports investigating unpaid additions. It supplies neither adoption evidence nor a classification benchmark. The December brief extends that hypothesis to evidence quality and decision time. The separate comprehensive report named there was unavailable for comparison.

package.json pins pnpm 11.25.0, lock format 9, workspace policy enforces release age and selected builds. vite.config.ts configures local D1 and portable mock login. Preserve .openai/hosting.json. A public Worker accepting hosted identity headers directly is unsafe. See TEST_REPORT for baseline evidence.

## Recovery at 867f7d7

Local and remote feature tips matched with a clean tree. Main was 6ab8cda. Open PR 1 (9a7caef) and draft PR 2 (c8f978f) use different migrations beginning at 0001. Preserve both branches and evaluate individual changes. The feature branch contains analysis, reviewed baselines and organization identity through migration 0004. The PR migration sequence would conflict.

No local backups, published releases, tags or unreachable commits were found. GitHub and local history lacked fad1e94, 213d667, 138ca20, 6b3f784, 455f8f8, 391734e, ed4b0b6 and f4bf9d7. Missing backups include ScopeLedger-vault.bundle, ScopeLedger-source.bundle, ScopeLedger-academic.zip, ScopeLedger-research.zip and ScopeLedger-reviewer.zip. Continue from the feature branch. Historical claims of 300 requests and 49 integration tests cannot be reproduced here.
