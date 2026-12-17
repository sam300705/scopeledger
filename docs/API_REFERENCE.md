# API and state contracts

Current GET /api/workspace?id=… returns the signed-in workspace snapshot. POST creates a workspace. Supply workspace query parameter for POST projects and changes, PATCH changes with id/version/status/evidence and approval email, owner POST/DELETE members and GET export with optional type=audit. All paths under /api. See lib/domain.ts for strict bodies. Pending → approved or rejected by reviewer/owner, pending → withdrawn and approved → delivered by editor/owner. Viewer reads and exports.

## Proposed /api/v1

Use authenticated organization paths /organizations/{org}/projects/{project} with resource checks at each hop. Return 201 plus id/version for creation, 202 plus job ID for background work. Require Idempotency-Key per actor, route and payload hash on retryable writes. Compare expected version transactionally. Return error code and reference with 400 invalid, 401 unauthenticated, 403 role, 404 inaccessible, 409 conflict, 429 limited or 503 unavailable.

|Operation|State and invariant|
|---|---|
|POST documents, GET jobs/{id}|uploaded → validating → extracting → review or quarantined/failed|
|POST baselines/{id}/publish|verified draft → published → superseded by explicit amendment, then indexing → ready|
|POST requests, POST analyses, POST reviews|original → corrected items → recommendation or unavailable → human confirmation, correction or clarification. Manual review can skip analysis|
|POST estimates, POST proposals/{id}/issue|draft → issued immutable snapshot. New issue supersedes earlier version|
|POST /client/versions/{id}/decision|verified recipient only, current unexpired issue → approved, declined or revision requested once. Revoked and superseded versions refuse writes|
|POST deliveries, invoices, payments|approved → delivered → invoiced → partial → settled. Corrections append credits|
|GET evidence, POST exports|tenant-filtered cursor list or job with expiring download|

## Implemented on the foundation branch

GET /api/events?workspace={id}&entity={optionalId}&limit=50 accepts 1–100 items. Omit entity for the entire workspace. Each response contains items, has_more and next_cursor. Pass the returned opaque cursor as cursor on the next request with unchanged filters. Order is descending (created_at,id). Refresh from the beginning for newer rows. Authorization runs on every page. Invalid cursor or limit returns 400. Requests without identity return 401. Missing access returns 404. This branch implements the #2 cursor format without its search or date filters.

GET /api/workspace?history=summary returns four recent events for the dashboard. The default retains the legacy 500-row window. The activity and request views load their own pages.

## Dashboard and register

The UI uses GET /api/workspace?mode=dashboard with optional id. The batch includes all pilot projects, four recent events, up to five pending changes ordered by due date and metrics grouped by project. Members is empty in this mode. Approved totals include delivered work. Overdue means pending with due date before the current UTC day. The default full response remains for compatibility.

GET /api/changes and GET /api/members require workspace and use the events pagination envelope, descending created_at and id. Default limit 50, range 1–100. The register requests 25. Changes accepts status (all, pending, approved, delivered, withdrawn, rejected or overdue), project ID and search (up to 160 characters). Search matches a literal substring of title and client using SQLite lower(), with ASCII case folding. Clear the cursor on filter changes. Each page checks authorization.

GET /api/export streams CSV in ascending time and ID order, up to 100 rows at a time. New rows above the starting rowid are excluded. Existing records can change during download. A revoked membership or late stream failure can interrupt a download. Discard partial files. A consistent historical snapshot and durable export job remain future work.

## Phase 2

GET /api/auth/login starts a provider redirect. GET /api/auth/callback completes sign-in. POST /api/auth/logout requires same-origin form submission. The cookie authenticates subsequent API calls.

POST /api/workspace creates an organization with name, currency and optional demo flag. GET /api/workspace?id=… selects an accessible organization. Both discovery and resource access use the same membership predicate.

GET /api/invitations returns the current recipient's pending inbox. Supply workspace for an owner-only pending list. POST /api/invitations?workspace=… accepts email and role and returns 201 with id. PATCH /api/invitations accepts id and action (accept, decline, revoke). Accept returns workspace. Owners revoke, recipients accept or decline. Consumed invitations are removed, with the event retained. POST /api/members?workspace=… updates email/role for an existing independent membership. DELETE takes email. See PHASE_2_AUTH for compatibility behavior.

## Phase 3

All routes below require workspace and project query parameters. Responses are private and use no-store. See EVIDENCE_VAULT for roles and limits.

|Method and route|Contract|
|---|---|
|POST /api/documents|Send application/octet-stream with percent-encoded X-Document-Name header. Supply kind and optional predecessor in query. Returns id, status and issue. Check status even after HTTP 200.|
|PATCH /api/documents|JSON id resumes an interrupted upload idempotently.|
|GET /api/documents|Supply id for extracted clauses, or additionally download=1 for the original attachment.|
|GET /api/baselines|List sources, versions and effective ID. With id, return terms, ignored and retired IDs for that snapshot. With id and context=1, return published terms, version, effective date, precedence reason, source filename and revision, and later published version count. Drafts return 404 in this mode.|
|POST /api/baselines|Supply source ID, latest published parent ID or null, next version, revision 0 for creation or current draft ID in draft and matching revision for edits, effective date, reason, decisions and retired IDs. Each decision supplies category or Ignore and optional replaces ID in source order. The server resolves quotations and anchors.|
|PATCH /api/baselines|Supply id, revision, action publish or discard and confirmed true. A stale or already closed draft returns 409.|

POST /api/changes now resolves baseline_id in the insert statement. A client cannot select a different baseline.

## Phase 4

POST /api/retrieval?workspace=…&project=… verifies an ordered selection of published clause IDs. Supply JSON with version (baseline UUID) and ids (up to ten distinct clause IDs). Returns version and ordered items, each including the verified term and file metadata. Invalid inputs return 400, inaccessible projects and unpublished versions 404, mismatched evidence 409. [Search and ranking](RETRIEVAL.md) run locally before this request.

## Phase 5 · Scope analysis

Use /api/analyses with workspace, project and change query parameters. GET returns up to 50 history entries and the selected run (optional run parameter, latest by default). POST accepts mode (local, manual or provider), items, sequence and optional semantic rankings per item. PATCH records id, action (confirm, correct, clarify or manual), labels and note. Refresh after a 409. A 503 requires an explicit retry or alternate mode.

Organization owners use GET /api/settings for archived organizations and PATCH with id, version and action (edit, archive or restore). Editing requires name, currency, timezone, brand and monogram. Stale revisions and attempts to relabel existing project currencies return 409. Dashboard totals, request filtering and overdue labels use the configured calendar day. Activity timestamps use the same zone.

Independent accounts use GET /api/auth/account for profile and pending deletion status. PATCH accepts name with a display name, request with the verified email or cancel with the pending id, using action as discriminator. Requests await manual review.

See [Client directory](CLIENT_DIRECTORY.md) for client listings, detail, role requirements, optimistic revisions and contact permissions.

## Project lifecycle

GET /api/projects accepts workspace, search (client or project), status (current, all, archived, active, paused or completed), sort (newest or oldest), limit and cursor. PATCH accepts id, revision and action. Owners and editors can edit name, future rate in minor units, lifecycle and plan. The plan has description, lead, team member IDs and up to 30 milestones with title, due date and done flag. The special owner value follows the organization owner. Assignments do not grant access. Owners alone archive and restore. Missing members and stale revisions return 409.

Document POST returns 202 with status uploaded when queued. Refresh the vault or PATCH with the source id to retry. Owner GET /api/documents with workspace, project and inventory=1 returns missing and invalid source IDs, unlinked object count, pending deletions and outstanding uploads. DELETE returns 202 if storage cleanup remains queued.

## Internal estimates

Owners and editors use GET /api/estimates?workspace=W&project=P&change=C for the newest estimate and up to 100 recent versions. Add &id=E for a specific version. POST to the same change with JSON containing sequence (latest version number, initially zero) and input matching features/commercial/pricing.ts. Money uses integer minor units and percentages use basis points. The server calculates totals. Only pending changes on active projects accept versions. See [commercial estimates](COMMERCIAL.md).

## Invoice ledger

GET /api/ledger?workspace=W&project=P&change=C returns ordered rows and a reconciled summary for owners. POST uses the same scope with the latest sequence and an entry. Every entry requires a reason. The issue kind requires due (YYYY-MM-DD), payment, refund and credit require amount in minor units, reverse requires target sequence, and cancel takes no additional fields. Conflicts return 409. Reload after interrupted requests before posting again. See [commercial estimates](COMMERCIAL.md).

GET /api/portfolio?workspace=W&through=YYYY-MM-DD is owner-only. Omit through for today. The response includes currency, ledger date, today, workspace totals and per-project totals and current schedule impacts. Historical queries return null for uninvoiced. Transaction notes and actors are excluded.

## Proposal drafts

Owners and editors use GET /api/proposals?workspace=W&project=P&change=C for version identifiers and the latest draft. Append &id=D for a historical draft. POST sequence (latest number, initially zero), estimate (saved ID) and details (features/proposals/domain.ts). The server requires a future expiry and the latest human review on a pending change in an active project. Internal rates, costs, margins, analysis and review notes are excluded from the projection.

PATCH /api/proposals?workspace=W&project=P&change=C is restricted to independent-account owners. Send action issue with proposal id, email, account (recipient UUID) and confirmed true, or action revoke with id. GET returns issue history and status. A matching active project contact with approval rights is required. The recipient UUID is available from their authenticated GET /api/auth/account response.

## Client portal

GET /api/portal without an id lists assigned versions across agencies for the current independent account. It checks recipient identity, email, active contact approval rights, project linkage, revocation and archive state. Each item includes agency, project, request, version, proposal ID, status and expiry with time zone. A blank id is invalid. Login also accepts proposal=inbox for a fixed return to /portal.

GET /api/portal?id=PROPOSAL_UUID requires an independent recipient session. It returns the issue, accessible versions of this change and ordered responses for the selected issue. POST accepts sequence (current response count), action (comment, clarification, revision, approved or rejected), message (up to 1,500 characters) and confirmed (boolean). Nonfinal messages require text and decisions require confirmation. A 409 response requires refreshing the proposal. Revoked or inaccessible issues return 404. Login accepts a proposal UUID bound to OAuth state and constructs a fixed local return path.

## Owner notifications

GET /api/notifications?workspace=W&offset=0 returns up to 20 inbox entries with previews, aggregate job counts and preferences. PATCH action read takes id and boolean read. PATCH action preferences takes email and reminders booleans. See [Notifications](NOTIFICATIONS.md).

GET /api/events supports search, actor, category, project, entity, from and to alongside limit and cursor. GET /api/evidence uses the same filters for format csv, json or summary. For format bundle send only workspace and project with the format. GET /api/holds requires workspace and project. Owner PATCH accepts active, revision and reason. See [Evidence history](EVIDENCE_HISTORY.md).

GET /api/auth/privacy gives the independent account its own records. Add download=1 for a JSON attachment with full account event history. DELETE accepts requestId, email and confirm set to DELETE. It requires an open deletion request, recent session and no blocking relationships. See [Privacy model](PRIVACY_MODEL.md).

GET /api/retention?workspace=W returns the source minimum age, revision, active holds and removal and cleanup counts. Owner PATCH accepts days and revision. DELETE /api/settings requires archived organization id, settings version, exact name and confirm set to DELETE. See PRIVACY_MODEL.md.

## Review queues and classifier limits

GET /api/changes accepts status=review or status=clarification alongside the usual project, cursor and search options. Both select pending requests on active projects. Review requires an existing latest analysis without a saved decision. Clarification requires an explicit clarify decision on the latest analysis. Requests awaiting their first analysis remain under Awaiting approval. A new analysis replaces the previous queue state without changing commercial status.

GET /api/usage?workspace=WORKSPACE_ID requires the owner role. It aggregates the last rolling hour of classifier attempts, statuses, reported tokens, reported costs and allowances for unpriced attempts. Amounts use the deployment's classifier micros units. Missing token counts are excluded from totals. Limits are read-only deployment settings. A configured binding does not establish provider health. Local and manual analysis do not reserve provider capacity.

## Owner commercial report

GET /api/portfolio?workspace=WORKSPACE_ID&through=YYYY-MM-DD returns organization-currency minor units, the sample flag, ledger totals and per-project activity. The optional inclusive cutoff applies to ledger postings and overdue status in the organization time zone. Project budgets, pending estimates, active projects and proposal states are current. The report groups projects by client record ID and falls back to the individual project for unlinked legacy data.

The current pipeline includes pending requests on active projects. Only the latest issued version can count toward pending client approvals. Revoked and expired versions leave the request unquoted even if an earlier version would still be valid. The expiry window includes today and the next six dates in the issue time zone. Zero-value proposals remain quoted. Estimates without current offers measure potential exposure. Quote values include tax. Neither measure counts as approval or cash.

Ambiguity uses the latest human classification when present and the latest analysis otherwise. Clarification requires an explicit human action. Group counts can overlap. Monthly counts use local creation dates for requests and review dates for decisions, including superseded reviews. Only explicit corrections count toward corrections. Turnaround averages elapsed time from issuance to portal approval, excluding approvals recorded manually. No approval observations yields an unavailable mean.

Recent activity shows up to eight ledger entries through the selected date. The chart splits invoiced value into net received, credits and outstanding balances. Overdue balances are a subset of outstanding. Monthly comparisons use the two most recent completed organization-calendar months only if both have activity. Correction rate comparisons require reviews in both periods.

## Guided onboarding

GET /api/onboarding?workspace=WORKSPACE_ID returns owner-only organization milestone flags and whether independent portal authentication is available. Flags indicate the presence of saved records across all projects, including seeded and historical activity. An issued proposal, a recipient opening it and a final portal response are separate observations. Staff-entered approval evidence does not satisfy the portal milestones. Historical invoice and payment flags do not indicate an outstanding or settled balance. The final evidence inspection is a navigation action and is never inferred from the existence of events.

Restarting a demo uses the existing workspace creation endpoint with demo enabled. No existing records are cleared. See UNIVERSITY_DEMO.md.
