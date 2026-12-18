# Release evidence checklist

1. Record target, reviewed commit, lock digest, CI run, approver, deployment identity, both previous versions and maintenance window. Confirm no uncommitted inputs. Run scripts/verify-release.sh after build. Verify expected migration files and custom triggers.
2. Compare generated config with the restricted resource inventory. Verify OIDC callback/logout, certificate, no public bucket, exact scanner policy on both Workers, queue and dead-letter destination, disabled external transport and inference. Confirm [restore](BACKUP_RESTORE.md) and [rollback](ROLLBACK_PLAN.md) decisions.
3. After an authorized release, run these read-only probes against the approved origin. Expect ok, ready, 401 and no-store. Do not follow redirects or include credentials.

```sh
curl -fsSi "$APP_ORIGIN/api/health"
curl -fsSi "$APP_ORIGIN/api/ready"
curl -sS -o /dev/null -w '%{http_code}\n' "$APP_ORIGIN/api/workspace"
```

4. Verify protected sign-in, wrong-tenant denial, session revocation, upload scan and retry, object digest, publication, cited review, estimate and proposal. Verify recipient identity and single terminal decision, invoice totals, hold enforcement and export. Use approved fixtures in staging.
5. Monitor status codes, latency, request reference, D1 row reads/writes, R2 use, queue backlog/age, dead letters, document_jobs and notification_jobs failures, document_queue_deferred and classifier reservations. Initial proposed alerts: two failed readiness checks a minute apart, missing cron for six minutes, any dead letter or digest error, five-minute 5xx fraction above 1% with at least 100 requests. Tune from observed traffic. Stop intake on integrity failure. Follow INCIDENT_RESPONSE.md.
6. Restrict logs to event types, counts, correlation ID and UTC times. No URL queries, tokens, contacts or document text. Verify actual log retention and redaction separately. Readiness checks settings and schema, not service reachability. Require real scanner and provider smoke evidence before enabling intake.
