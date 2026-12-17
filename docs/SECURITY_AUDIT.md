# Defensive engineering review

Scope covers local application controls and release preparation. The evidence comes from source configuration, application regression tests, synthetic SQLite data and local Worker responses. No production access, independent certification or compliance assessment was performed.

## Changes and rationale

- The shared JSON helper previously measured length after materializing the complete body. It now reads incrementally, limits the UTF-8 stream to 90,000 bytes, retains the 30,000 UTF-16 unit cap, validates UTF-8 and accepts the exact application/json media type with optional parameters. The binary upload path keeps its independent configured limit.
- HTML routes receive explicit policies for referrers, content sniffing, unused hardware permissions, document base URLs, objects and child frames. The initial wildcard rule covered the portal but missed the root in the built Worker. Explicit page rules allow document downloads to keep their separate sandbox policy.
- The header smoke test uses a locally built Worker because checking a configuration object alone cannot establish which response actually contains the headers.

## Control coverage and release decisions

|Area|Local implementation or evidence|Remaining release check|
|---|---|---|
|Authentication and sessions|Independent issuer and audience configuration, verified email, PKCE, fixed local destinations, opaque session cookies, expiry and revocation. See PHASE_2_AUTH.md.|Validate real provider settings, TLS, recovery and trusted Sites ingress separately.|
|Roles, tenant and document access|Workspace authorization, scoped parameter binding, role checks, assigned recipient projection, private download responses and export membership checks.|Confirm live storage policy, recovery access and grants for every deployment identity.|
|Request integrity|Origin checks, schema validation, bounded JSON, constrained uploads, conditional decisions and version checks.|Validate edge body limits, deployment-wide rate controls and live job concurrency. Model quotas cover classifier traffic only.|
|Browser and exports|React text rendering, targeted page policy, CSV formula handling, no-store JSON and private document responses.|Script policy, embedding ancestors, hosting compatibility and edge caching still need deployment-specific review. Page policy is partial.|
|AI and extraction|ID and clause checks, constrained model output, human approval boundary and atomic reservations.|No general prompt-injection resistance guarantee. Validate real provider data handling, service limits, model quality and document scanning independently.|
|Logging and privacy|Redacted application error reference, scoped personal exports, closure safeguards, document holds and restore comparison.|Confirm operational log redaction, backup retention, legal requirements and object lifecycle with infrastructure owners.|
|Dependencies and secrets|Frozen dependency installation in CI. Local tests use synthetic identities and service doubles.|Record approved dependency inventory and review, secret-manager grants, rotation schedule and environment separation before release. No dependency clearance implied.|

Use [test results](SECURITY_TEST_RESULTS.md), [threat model](THREAT_MODEL.md), [privacy boundaries](PRIVACY_MODEL.md) and [incident response](INCIDENT_RESPONSE.md) together when evaluating a release.
