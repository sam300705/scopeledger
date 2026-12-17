# Threats and release gates

|Risk|Required control and evidence|
|---|---|
|Wrong organization or client audience|Authorize every read, job, export, cache and index lookup. Test all roles, revocation and cross-tenant IDs. Client DTO excludes costs and internal notes|
|Identity confusion|Separate deployments for trusted Sites and OIDC. Validate issuer, audience, state, nonce and PKCE. Rotate opaque HttpOnly Secure SameSite sessions, expire and revoke on logout. Verify recovery and origin checks|
|Untrusted documents and model output|Private quarantine, byte and resource limits, safe parsers, escaped rendering, CSP and citation validation. No privileged model tools. Require approved provider retention, region, training and deletion terms|
|Duplicate decisions and overload|Atomic conditional writes, unique decision per issue, outbox retry limits, per-tenant budgets and rate controls. Race-test expiry and revocation|
|Disclosure or loss|Redacted operational references, restricted audit exports, dependency and secret scanning, encrypted backups, restore drill and reconciliation. Tombstone on deletion then purge objects, vectors, caches and jobs with receipts. Agree retention, legal holds and backup expiry before customer use|

Ordinary events are append-oriented application history. Hash chaining would require independent protected checkpoints and a deletion policy. No tamper-proof or compliance claim.

## Phase 2 implemented controls

Independent mode reads only the application session. Authorization code uses PKCE, state and nonce tied to a ten-minute HttpOnly flow cookie. The callback validates discovery issuer, token claims and signature, and requires verified email. Provider access and refresh tokens are not persisted. The opaque eight-hour application cookie is Secure, HttpOnly, host-only and SameSite=Lax. D1 stores only its SHA-256 digest. Sessions are scoped by issuer and audience. Logout removes the row. Every organization query checks membership again. Independent writes require the configured origin. Invitation acceptance and its event run in the same D1 batch. See PHASE_2_AUTH for deployment constraints.

## Phase 5 · Scope analysis

Treat browser scores and model output as untrusted. Check citations against the authorized pinned baseline. Only owners and reviewers can record decisions. Approve data processing terms before enabling the optional service, which receives request items and candidate clauses.

## Issued proposals

External access requires the independent account ID frozen on issuance and its verified email, plus a currently active, authorized contact bound to that principal on the linked project. The server checks these conditions on read and repeats them in conditional writes. A portal URL does not grant access. History excludes revoked versions and versions for other recipients. A disabled contact cannot access historical documents. Already downloaded copies remain outside server control. Staff should verify the recipient ID independently before issuance. Free text in requests and deliverables still requires human privacy review.
