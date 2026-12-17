# ScopeLedger trust boundaries

This model covers the agency application, independent recipient portal, document worker and offline restore process. Revisit it when adding routes, storage, providers or new roles. The assets requiring the strongest separation are original contracts, contact identities, private pricing, decision evidence and recovery copies.

|Boundary|Failure to prevent|Control and owner|Residual responsibility|
|---|---|---|---|
|Browser to identity service|One account inherits another account’s access|Identity maintainers bind independent sessions to issuer and audience. Sites deployments trust only the hosting dispatcher.|Deployment owner verifies ingress isolation, origin settings and provider recovery policy.|
|Agency to workspace data|A member reads or changes another organization’s records|Application maintainers authorize the current principal and role, scope queries by workspace and project and check membership during exports.|Administrators promptly remove departures and review memberships and exports.|
|Agency to recipient|Internal pricing or an old decision link reaches the wrong audience|Proposal maintainers use an issued snapshot, named principal, verified email and active contact permissions. Terminal decisions require confirmation and version checks.|Owners review free text and verify recipient identity before issuing. Downloaded copies cannot be recalled.|
|Files to extraction and retrieval|Incorrect extraction changes contractual meaning|Document maintainers limit file size, isolate original storage, validate quoted clauses and retain the pinned published version.|Reviewers compare originals before publishing. Extracted neighbors can fall outside the agreement.|
|Model to decision|Untrusted language influences a binding action|Analysis maintainers validate candidate IDs and structured responses, enforce reservations and keep human decisions separate.|Reviewer checks scope independently. Provider behavior and data processing terms require separate approval.|
|Application to storage and jobs|A retry changes a decision twice or restores removed data|Service maintainers use conditional writes, retry records, holds and reconciliation. Operators keep restored services offline during checks.|Operations verifies live storage, retention and queue behavior before release.|
|Application to monitoring|Sensitive content appears in operational logs|Unexpected errors produce a correlation reference. Restrict access to business events and backup copies.|Operations verifies proxy, platform and third-party logging independently.|

The project assumes authorized infrastructure administrators. Business events are application records. Independent protection against privileged database changes is outside the verified scope. See [response procedures](INCIDENT_RESPONSE.md).
