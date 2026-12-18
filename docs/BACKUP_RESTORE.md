# Backup and recovery

Proposed pilot objectives are at most 24 hours lost data and four hours recovery. These are planning targets. Obtain written approval and retention limits. Restrict access, encrypt copies with separately controlled keys and log restore access. Keep daily and pre-release snapshots only as policy permits.

For authorized operators, quiesce writers, consumers and scheduled jobs. Capture a consistent UTC cutoff. Verify D1 recovery window and bookmark in the provider console. In a restricted encrypted location outside the checkout use the approved configuration.

```sh
umask 077
pnpm exec wrangler d1 export DB --remote --config "$d/web.json" --output "$BACKUP_DIR/db.sql"
sha256sum "$BACKUP_DIR/db.sql" > "$BACKUP_DIR/db.sha256"
```

Independently inventory R2 via authorized paginated ListObjectsV2, copy each allowed original to encrypted backup and compare SHA-256 to contract_sources. Capture pending D1 uploads, cleanup tombstones, migration versions, triggers, queue leases, outbox and both Worker versions. Do not use ETags as SHA-256. Protect decision, retention, closure and hold records. The web inventory stops at 1,000 objects. A partial list is a failed check.

Restore to an isolated new instance with no login, outgoing services or job triggers. Verify checksums and schema before reconciliation. For approved SQLite exports use the authoritative snapshot first.

```sh
node --test tests/restore.cjs
node scripts/reconcile-restore.mjs current.sqlite restored.sqlite
```

Invalidate restored sessions in the isolated recovery environment. Reconcile removals, holds, owner changes, client bindings, approvals, payments and notification idempotency against authoritative records. Ensure deleted objects cannot return. Verify expected objects, digest readback and cleanup separately. Rebuild ephemeral search from reviewed terms. Require second-person review and record actual data loss and duration before cutover. Rehearse again after schema changes. The synthetic test exercises stale-record detection only. Provider backups and purge receipts remain outstanding.
