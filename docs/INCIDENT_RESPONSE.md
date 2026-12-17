# Incident response

The deployment owner assigns an incident lead, an operations lead and a privacy contact before admitting customer data. Record approved contact channels and alternates in the restricted operations directory. No external communication is authorized by this document.

## Triage

1. Record UTC time, environment, release identifier, affected function, correlation references and observed scope in a restricted incident record. Separate confirmed effects from hypotheses. Avoid copying document text, credentials, cookies or contact lists into tickets.
2. Escalate suspected cross-organization disclosure, compromised identity, unauthorized decisions, incorrect payments or irreversible loss immediately to the incident lead. For isolated processing delays, identify affected jobs and any missed business deadline.
3. Preserve relevant access-controlled evidence and retention holds. Record the custodian, collection time and approved location. Limit collection to affected records and preserve originals.

## Containment decisions

|Observation|Authorized operator action|Check before resuming|
|---|---|---|
|Identity or recipient access concern|Restrict affected access, revoke affected sessions or proposal permissions and coordinate provider recovery.|Verify expected identity, membership and recipient rights with controlled test accounts.|
|Unexpected document or model processing|Pause affected workers or provider routing. Keep manual review available only where safe.|Verify queue state, provider policy and source-to-citation correspondence.|
|Disputed approval or balance|Pause affected writes and downstream notifications. Preserve versions and ledger history.|Reconcile decision, estimate, invoice, credits, receipts and outstanding balance with an independent reviewer.|
|Data loss or stale restoration|Isolate the candidate restore and keep sessions, scheduled jobs and notifications disabled.|Follow PRIVACY_MODEL.md and reconcile database, objects, cleanup tasks, permissions and pending deliveries.|

## Recovery and closure

Use the last compatible verified release and obtain change authorization before production actions. The incident lead records recovery criteria, validation evidence, residual risk and the time service resumes. Watch error rates, unexpected decisions, retry counts and reconciliation differences during the agreed observation period.

The privacy contact assesses affected people, contractual and legal deadlines and notice requirements with qualified counsel. Document who authorized each communication and when. Close after a review assigns corrective work, responsible owners, target dates and regression checks. Schedule a tabletop rehearsal with fictional data before launch.
