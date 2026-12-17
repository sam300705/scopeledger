# Account privacy and restoration

## Independent accounts

Open Account settings → Data and privacy. Access returns your local profile, organization roles, session expiry dates, own proposal responses, deletion requests and the latest 20 account events. Download personal records for the complete recorded account event history. History starts with migration 0018. Session removal includes expiration cleanup and revocation. The export excludes session tokens, identity-provider subjects, other users’ responses and agency documents. Organizations handle separate requests for personal information inside their records. Hosted Sites users manage their identities through their host.

Request deletion from Account settings with the current verified mailbox. Cancel a pending request there or confirm closure in Data and privacy. The latter requires a ScopeLedger session created within ten minutes, the pending request identifier, matching email and typed confirmation. A recent application session does not guarantee that the identity provider prompted for credentials again.

Transfer ownership, including archived organizations, and arrange removal of remaining memberships and client bindings first. Active document holds on proposals involving your account can also prevent closure. ScopeLedger removes local sessions and read markers and replaces local sign-in identifiers with a closed-account reference. It checks the profile and sessions before returning a receipt. A later sign-in creates a new principal. Closing ScopeLedger does not delete the external identity provider account.

The request, closure reference, account activity and historical commercial evidence remain. Historical events, proposals and client records can include identifying data such as email addresses. This is account closure with retained records, not complete erasure of every personal reference. Retention periods for commercial evidence require separate review. See [Evidence history](EVIDENCE_HISTORY.md) for document protection.

## Offline restore review

Keep a restored environment isolated with authentication, notifications and scheduled jobs disabled. Use two consistent SQLite snapshots at the same current schema level, with the authoritative snapshot first. Run the following locally on a machine authorized for both files.

```sh
node scripts/reconcile-restore.mjs current.sqlite restored.sqlite
```

The tool opens both files read-only and emits counts. A nonzero exit means review is required. It flags sessions, foreign key errors, closed accounts, missing closure or removal records, resurrected source IDs, active hold mismatches, lost revocations and missing decision or ledger records. Treat any restored session as requiring invalidation. Resolve differences in an isolated copy under change control and rerun the check.

A clean report covers only the checks above. Independently verify object storage, cleanup queues, notification replay risks, retained backups and access grants before restoring service. No backup retention period or provider purge is inferred from a database row.

## Organization lifecycle and source retention

Under Team access → Organization settings → Document retention, owners set a minimum age of 0–3650 days for unused uploads. It applies to existing and future sources, measured from upload time in UTC. Lowering the threshold requires confirmation in the interface. Elapsed time never triggers automatic deletion. Published, linked and held material retains its existing protections.

An unused source has no baseline, so it is outside the published-clause search index. Its extracted clauses are stored with the source row and removed in the same transaction. MiniLM indexes are per-version worker memory and terminate on unmount. There is no separate persisted embedding store in this implementation. R2 cleanup checks that the key is absent before clearing the retry record. This says nothing about backup copies.

Owners can close an empty archived organization from Archived organizations by entering the exact name and DELETE. Existing projects, clients, members, invitations, holds and pending object cleanup prevent closure. The operation clears branding, detaches ownership and disables restoration. Organization identifiers and activity records remain for audit purposes. Populated organizations stay archived pending retention review.

## Browser and operational data

The workspace and portal use a no-referrer header to limit disclosure of navigation URLs. Proposal identifiers and route parameters can still occur in browser history, server request logs and downloaded documents. Restrict operational logs, avoid recording query strings and set retention at the host. Redacted application error references do not control third-party logging.

Owner onboarding progress is computed from existing workspace records each time the guide opens. The response contains milestone flags and portal availability. Restarting a fictional walkthrough creates an additional organization and leaves previous demo data in place. Use fictional material only.
