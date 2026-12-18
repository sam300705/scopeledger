# Production boundary

Production is blocked pending explicit approval, verified staging, a named operator and a documented recovery rehearsal. Do not reuse staging accounts, resources, service names, client registrations, secrets or object prefixes. Repeat the approved provisioning procedure from staging with scopeledger-production, scopeledger-production-private, scopeledger-production-documents and scopeledger-production-documents-dead. Verify private storage, queue consumer rights, registrar control and valid TLS.

Use the same reviewed source and lockfile as staging. Inject production inputs using the restricted runner. Confirm the web route matches the approved DNS name, no workers.dev or preview links exist and the jobs Worker has no public route.

```sh
node scripts/release-config.mjs production --configured
d=outputs/production-configured
pnpm exec wrangler deploy --config "$d/web.json" --dry-run
pnpm exec wrangler deploy --config "$d/jobs.json" --dry-run
```

With a recorded release decision, confirmed backups and blocked public ingress, follow the remote list, apply and two deployment commands in STAGING_SETUP.md using the production d variable above. Stop on any schema incompatibility or unexpected resource. Record previous and new deployment version IDs for both Workers. Verify readiness and anonymous denial before opening traffic. Monitor through at least two scheduled cycles. Leave classification offline and delivery in preview until separately approved. No production claim follows from local checks.
