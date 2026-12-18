# Rollback decision

Freeze ingress, producers, cron and queue consumers when authorization, pricing, decisions, object integrity or schema checks fail. Preserve only approved incident metadata. Identify the last working pair of immutable deployments and its expected migration inventory. Check the older code against a migrated isolated copy and rerun restore reconciliation. Stop if the old reader could misinterpret new decisions, holds, storage or delivery states.

For an authorized operator with verified backward compatibility, restore both known versions behind restricted ingress. Confirm bindings and secrets separately.

```sh
pnpm exec wrangler rollback "$PREVIOUS_JOBS_VERSION" --config "$d/jobs.json"
pnpm exec wrangler rollback "$PREVIOUS_WEB_VERSION" --config "$d/web.json"
```

A Worker rollback does not rewind D1, R2, DNS or queues. Never reverse a committed migration blindly. If incompatible, use an additive repair or the isolated recovery process. Reconcile outstanding leases, decision versions, invoice balances and pending deletion before resuming consumers. Check health, readiness, anonymous denial, old record reads and a synthetic write in staging. Resume traffic incrementally with incident approval. Record deployment IDs and elapsed time. Live rollback is unverified.
