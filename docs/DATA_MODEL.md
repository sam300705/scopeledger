# Data model

Current field dictionary generated from migration 0000. TEXT IDs are opaque, timestamps UTC, due dates calendar dates. Budget and amount are integer minor units, rate per hour, currency inherited from workspace. Demo is a boolean integer. Version increments on transitions. Actor and created_by currently carry email. Entity ID is polymorphic.

### changes

|Field|Type|Required|Default|Key|
|---|---|---|---|---|
|id|TEXT|True|—|PK|
|workspace_id|TEXT|True|—|workspaces.id|
|project_id|TEXT|True|—|projects.id|
|title|TEXT|True|—||
|description|TEXT|True|—||
|source|TEXT|True|—||
|minutes|INTEGER|True|—||
|rate|INTEGER|True|—||
|amount|INTEGER|True|—||
|delay_days|INTEGER|True|—||
|due_date|TEXT|True|—||
|status|TEXT|True|'pending'||
|approver|TEXT|True|''||
|evidence|TEXT|True|''||
|created_by|TEXT|True|—||
|created_at|TEXT|True|—||
|updated_at|TEXT|True|—||
|version|INTEGER|True|1||

### events

|Field|Type|Required|Default|Key|
|---|---|---|---|---|
|id|TEXT|True|—|PK|
|workspace_id|TEXT|True|—|workspaces.id|
|entity_id|TEXT|True|—||
|action|TEXT|True|—||
|actor|TEXT|True|—||
|detail|TEXT|True|—||
|created_at|TEXT|True|—||

### members

|Field|Type|Required|Default|Key|
|---|---|---|---|---|
|id|TEXT|True|—|PK|
|workspace_id|TEXT|True|—|workspaces.id|
|email|TEXT|True|—||
|role|TEXT|True|—||
|created_at|TEXT|True|—||

### projects

|Field|Type|Required|Default|Key|
|---|---|---|---|---|
|id|TEXT|True|—|PK|
|workspace_id|TEXT|True|—|workspaces.id|
|name|TEXT|True|—||
|client|TEXT|True|—||
|client_email|TEXT|True|—||
|scope|TEXT|True|—||
|budget|INTEGER|True|—||
|rate|INTEGER|True|—||
|due_date|TEXT|True|—||
|created_at|TEXT|True|—||

### workspaces

|Field|Type|Required|Default|Key|
|---|---|---|---|---|
|id|TEXT|True|—|PK|
|owner_id|TEXT|True|—||
|name|TEXT|True|—||
|currency|TEXT|True|—||
|created_at|TEXT|True|—||
|demo|INTEGER|True|0||

## Proposed relationships

```mermaid
erDiagram
 users ||--o{ sessions : holds
 users ||--o{ memberships : joins
 organizations ||--o{ memberships : grants
 organizations ||--o{ invitations : issues
 organizations ||--o{ clients : serves
 clients ||--o{ client_contacts : names
 clients ||--o{ projects : commissions
 projects ||--o{ documents : receives
 documents ||--|{ document_versions : preserves
 document_versions ||--o{ clauses : anchors
 projects ||--|| project_baselines : owns
 project_baselines ||--|{ baseline_versions : publishes
 baseline_versions ||--o{ baseline_clauses : selects
 clauses ||--o{ baseline_clauses : participates
 projects ||--o{ change_requests : collects
 change_requests ||--|{ request_items : decomposes
 request_items ||--o{ analysis_runs : evaluates
 baseline_versions ||--o{ analysis_runs : grounds
 analysis_runs ||--o{ analysis_evidence : cites
 clauses ||--o{ analysis_evidence : supports
 analysis_runs ||--o{ analysis_reviews : records
 change_requests ||--o{ estimates : prices
 estimates ||--o{ proposal_versions : snapshots
 proposals ||--|{ proposal_versions : issues
 proposal_versions ||--o{ approval_tokens : restricts
 proposal_versions ||--o| client_decisions : resolves
 client_decisions ||--o{ delivery_records : permits
 delivery_records ||--o{ invoices : bills
 invoices ||--o{ payments : reconciles
```

All tenant rows carry organization ID and unique (organization,id). Reference parents with both keys. Index lists by organization, parent, created_at and id. Unique (parent,version) within tenant. Session and invitation secrets stored as digests with expiry and revocation. Version rows contain immutable snapshots, hash and effective date. Clause relationships encode explicit precedence. Deliverables and scope_constraints reference clause and typed quantity/unit. Request sources preserve original message. Estimate, proposal and invoice line items preserve currency, units, rate and rounded amount. Keep costs internal. Payments and credits append signed adjustments. Audit events record actor, action, target version and UTC time. Outbox events, processing, export and deletion jobs track attempts, next retry and deduplication key. Notifications reference recipients, integration connections reference credential handles, usage records track provider units and cost. Final DDL depends on PR reconciliation.

## Migration order

Inventory applied versions and verify a restore first. Resolve PR migrations before assigning new numbers. Expand with nullable mappings. Copy workspace IDs and demo flags, attach owners via verified identity mapping and quarantine unmatched members. Create clients per project until manually reconciled. Copy project terms into legacy baseline v1 without implying signed document verification. Preserve IDs and staff decisions as historical records. Backfill by stable key with checkpoints and unique source IDs. Compare per-tenant counts, hashes, currency totals, foreign_key_check and repeated-run results. Dual-read and compare before switching writers. Roll back reads by flag while writes remain compatible, otherwise pause writes and forward-fix from the verified snapshot plus event reconciliation. Never edit 0000.

## 0001_organization_identity

|Table|Added fields and constraints|
|---|---|
|workspaces|auth_mode defaults to sites for existing organizations. OIDC owner_id is the internal user ID|
|users|id primary key, issuer and subject unique together, verified email, created_at UTC|
|sessions|digest primary key, user_id foreign key, audience, expires_at epoch milliseconds with expiry index|
|members|optional principal references users.id, unique per workspace. Legacy Sites rows retain null|
|organization_invites|id primary key, workspace_id foreign key, email unique per workspace, role, inviter ID, created_at UTC, expires_at epoch milliseconds. Indexed by email and expiry|

Invitations hold pending state. Acceptance, decline and revocation remove the row and write history. Expired rows are ignored and cleaned on subsequent invitation creation for that organization.

## 0002_evidence_vault and 0003_request_baseline

- contract_sources stores opaque id, workspace_id and project_id, original BLOB, filename, kind, SHA-256, optional predecessor ID, revision, processing status, issue, uploaded_by email and created_at UTC. Clauses is an ordered JSON array of source-bound IDs, text, anchors and suggestions. Unique per project hash and per non-null predecessor.
- baseline_versions stores id, workspace_id, project_id, source_id, preceding parent_id, version, optimistic draft revision, decisions JSON, effective_date, reason, reviewer, reviewed_at and nullable published_by and published_at. Decisions snapshot full retained and new terms with source references, explicit replacements and ignored and retired IDs. Version and source are each unique per project. Application writes restrict mutation to drafts.
- changes.baseline_id is a nullable foreign key. No historical backfill. Original project fields are unchanged. Tenant and project matching is enforced in the service. These snapshots are separate from future retrieval indexes.

## Phase 5 · Scope analysis

Migration 0004 adds analysis_runs with request sequence, baseline and structured output, plus analysis_reviews with a separate decision, actor and timestamp. Reanalysis creates another run.

## 0005 · Organization and account settings

Existing organizations start with UTC, a default brand color, blank initials, revision zero and no archive timestamp. Profile names are optional. An account may have multiple historical deletion requests. A single conditional insert prevents concurrent pending duplicates. Cancellation timestamps preserve prior requests. Archive and restore retain project and membership links.

## 0006 · Project and client links

The clients, client_projects and client_contacts tables preserve existing project snapshots. Client IDs come from the first project selected by minimum ID in each migration group. A unique client and email pair prevents duplicate contacts. See [Client directory](CLIENT_DIRECTORY.md) for grouping rules.

## 0007 · Project lifecycle

Existing projects start active at revision 1. An empty plan defaults to organization leadership. The latest plan is stored as JSON. Events record revision changes without full prior plan contents. Original contract budget, schedule, scope and currency remain fixed. Rate updates affect new requests only. Archival blocks new request intake and hides projects from the default register. Existing decisions, evidence, totals and history remain available. Restoration retains the prior lifecycle.

## 0008 · Document jobs

contract_sources stores a nullable object_key and an extraction lease, attempts and available_at in epoch milliseconds. The source row doubles as the durable job. object_cleanup stores outstanding object deletions in the transaction removing the source. Existing uploads default to D1. No prior original is moved by migration.

Migration 0009 tracks provider usage attempts. Migration 0010 stores immutable estimate versions scoped to workspace, project and change, with actor, currency, baseline, optional review and a JSON snapshot of inputs and computed values. Restrict snapshots to internal commercial roles.

Migration 0011 adds ledger rows with a unique change and sequence pair. Each posting stores the original approved fee, currency, transaction, actor and timestamp. Replay a sequence prefix with reconcile in features/commercial/ledger.ts and the historical organization date to obtain balances at that point. The API appends corrections and never updates prior rows.

Migration 0012 stores proposal drafts with a unique version per change, source estimate ID, author and timestamp. Each version freezes a client-facing projection separately from the internal estimate. Download uses the selected saved projection.

Migration 0013 adds proposal_issues. One record per issued proposal freezes recipient principal, contact, mailbox, issuer, issue instant, expiry day and time zone. The highest issued sequence controls supersession even when revoked. First issuance binds the matching contact principal in the same batch as the issue and audit event.

Migration 0014 stores ordered proposal_responses with recipient principal, action, message and timestamp. The response, final change transition when applicable and audit event share a transaction. The approved amount is the frozen proposal total. The original request rate stays on the change for reference.

Migration 0015 adds notifications, notification_reads and notification_preferences. Custom event and proposal issue triggers write the outbox atomically. Preserve those triggers when rebuilding related tables. Job IDs double as idempotency keys. Delivery leases, attempts and failure timestamps are separate from read markers.

Migration 0016 captures removal metadata after source deletion. Migration 0017 adds project_holds with optimistic revision checks and preservation triggers for source deletion, baseline deletion and review decision replacement. Preserve these custom triggers when rebuilding tables.

Migration 0018 adds account_events and closed_accounts. Session triggers log creation and removal without session identifiers. An eligible closure creates a receipt, removes sessions and notification read markers, and disconnects the issuer and subject while preserving historical foreign keys.

Migration 0019 adds source_retention and closed_organizations. Database triggers enforce minimum source age, detach closed organization ownership and prevent restoration or project insertion after closure.
