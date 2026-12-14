# Threats and release gates

|Risk|Required control and evidence|
|---|---|
|Wrong organization or client audience|Authorize every read, job, export, cache and index lookup. Test all roles, revocation and cross-tenant IDs. Client DTO excludes costs and internal notes|
|Identity confusion|Separate deployments for trusted Sites and OIDC. Validate issuer, audience, state, nonce and PKCE. Rotate opaque HttpOnly Secure SameSite sessions, expire and revoke on logout. Verify recovery and origin checks|
|Untrusted documents and model output|Private quarantine, byte and resource limits, safe parsers, escaped rendering, CSP and citation validation. No privileged model tools. Require approved provider retention, region, training and deletion terms|
|Duplicate decisions and overload|Atomic conditional writes, unique decision per issue, outbox retry limits, per-tenant budgets and rate controls. Race-test expiry and revocation|
|Disclosure or loss|Redacted operational references, restricted audit exports, dependency and secret scanning, encrypted backups, restore drill and reconciliation. Tombstone on deletion then purge objects, vectors, caches and jobs with receipts. Agree retention, legal holds and backup expiry before customer use|

Ordinary events are append-oriented application history. Hash chaining would require independent protected checkpoints and a deletion policy. No tamper-proof or compliance claim.
