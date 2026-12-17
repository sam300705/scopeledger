# Notifications

Owners open **Notifications** on Overview to inspect the workspace inbox, preview email text, mark entries read or unread, inspect failures and configure preferences. The read marker belongs to the owner account. The inbox is separate from recipient proposal access and pending team invitations.

Migration 0015 inserts outbox rows from event and proposal issue triggers in the originating transaction. Each event ID or proposal ID identifies a single job. The scheduled document worker also checks for reviews pending for 24 hours, proposals within two calendar days of expiry, and unpaid invoices due today or overdue. A reminder is queued once per request, issued version, or invoice and stage. Reminder eligibility is checked again before email. An older inbox item can remain after its underlying task closes.

## Transport

With no NOTICE_MODE the worker marks jobs disabled. Preview mode uses NOTICE_MODE=preview and makes no delivery call. The inbox template preview is available even when transport is disabled. Local dev requires running the scheduled worker for job processing.

Live delivery requires separate explicit authorization, NOTICE_MODE=live, a private NOTICE_SERVICE binding and workspace opt-in. Leave delivery off for development. The worker passes a POST to the service with to, subject, text and a relative path. The service must use a trusted application origin, preserve the Idempotency-Key across retries and deduplicate submissions durably. Only active invitation or proposal recipients receive those notices. Other email goes to the independent workspace owner. Email excludes document content, invoice values and comment text.

Each tick selects up to ten eligible jobs. Leases last two minutes. Failed calls back off for 2, 4, 8 and 16 minutes before the fifth failure ends retries. The job stores failure timestamps without provider payloads. Accepted means the provider returned a successful HTTP status. Inbox placement and bounce status are unknown. An interrupted attempt can be retried after its lease ends. The service must handle that replay. Worker logs contain aggregate counts only.

The scheduler currently scans active workspaces and replays ledger rows. Measure D1 query and CPU limits before scaling beyond pilot workloads. Preferences apply to the whole workspace. No hosted mail service has been tested.
