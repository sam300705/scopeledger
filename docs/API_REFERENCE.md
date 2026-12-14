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
