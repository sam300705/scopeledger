# ScopeLedger | Decision record 01 • proposed for review

**Product promise** — A project manager and client can reconstruct how many revision rounds remained when a request arrived, see what changes when later evidence arrives, and challenge a conclusion before money is involved. Start with fixed-price service projects where both sides can identify a counting rule. Track both erroneous extras and overlooked coverage. No legal or payment determination.

## Keep the existing application intact

Retain the TypeScript workspace, portal, permissions, source review, versioned baselines and existing financial records. Preserve the read-only preview and the historical linked runs. For the study use one local Node process and typed, pure modules under research/entitlement-v1/. Use existing tsx and node:test. No database, production imports into the resolver, reverse imports from the app, network, model calls or new services. Only baseline adapters may invoke reviewed read-only existing code. Keep benchmark answers outside module inputs. Reject cross-tenant or unauthorized access before retrieval. Application membership, a verified signature and delegated contractual power answer three different questions.

## One data path and one owner per boundary

    frozen visible packet → validate identity, scope, cutoffs and completeness [B1]
      → verify each event against manifest and policy [B2]
      → replay eligible events, check invariants [P1]
      → explain outcome with both evidence sets [B1]
      → compare frozen outputs to withheld labels outside resolver [P2 + human]

B1 freezes versioned schemas, fixtures and exact imports before code. Others propose changes by example to B1. Incompatible changes require a new protocol version and a fresh evaluation. All accounts pin the same contract commit. Example interface to ratify:

- Scope = tenant, client, project, obligation, service, period [start,end), unit, currency or explicit nonmonetary value. Carry a referenced source revision per event. Require explicit continuity across revisions. No implicit unit, currency or period conversions.
- Packet = schemaVersion, packetId, scope, effectiveThrough T, knownThrough K, demand, reviewed counting rule, precedence policy, completeness attestation for scope/T/K, manifestVersion, grants of authority, events and immutable source records. UTC instants, positive safe whole units and stable IDs only. EvidenceRef = sourceId, revision, startByte inclusive, endByte exclusive, quote. Validate UTF-8 ranges and exact excerpts. No labels in IDs, file order or metadata.
- Event = eventId, idempotencyKey, scope, sourceRevision, actor, action, quantity, targetId when applicable, effectiveAt, recordedAt, trusted sequence if available, evidenceRefs. Never derive chronology from arrival order or identifier spelling.
- authorize(event, context) → permitted | denied | unknown with reason codes, supporting and opposing refs. Context contains only records visible by K. Require explicit authority for actor/action/scope/revision at event time, applicable limits, validity interval, delegation and revocation history. A later revocation does not silently erase valid earlier acts. Missing or conflicting material proof means unknown. Signed text alone grants nothing.
- replay(events, query) → reconciled balances and per-event trace or typed conflict. Resolve only after checking visibility (effectiveAt ≤ T AND recordedAt ≤ K), authority and completeness. Do not just drop a disputed release or grant and report a larger excess. Refuse on explicit denial. Clarify missing, conflicting or incomplete material facts with one actionable question. Both outcomes have null quantities. Withheld future evidence must never appear in explanations.
- resolve(packet) → review | clarify | refuse, reasonCodes, available, covered, excessForReview, evidenceRefs, counterevidenceRefs, unresolvedFacts, trace, T, K, policyVersion, inputDigest. No monetary amount, payment API, write tool or approve action. Store each study run separately. A changed K yields a new decision alongside the old one.

## Replay rules for an unambiguous packet

Start with one approved allowance plus explicit authorized amendments. Reserve moves available units to held. Direct consumption spends available units. Conversion transfers outstanding held units to consumed atomically. Releases reduce only the referenced remaining hold. Corrections append a bounded inverse against an identified event, preserving both records and respecting downstream dependencies. Reject cycles, unresolved dependencies and over-reversal. Require a documented rule before reversing a conversion. No silent clamping.

After each atomic transition check available = granted − held − consumed and all components ≥ 0. Covered = min(available, demand). Excess for review = demand − covered. Never mutate state merely by asking. Identical key and payload replay once, changed payload with the same key blocks reconciliation. For competing holds require an authoritative order or clarify the conflict. Never invent a winner. A future persistent version would need atomic version checks and retry tests before accepting writes.

**Public development example, excluded from scoring.** Grant 8, hold 5, release 2 then 1 from that same hold, convert the remaining 2, consume 3 directly and reverse 1 of that direct consumption. Final held 0, consumed 4, available 4. Demand 6 gives 4 covered and 2 for review. Replay the second release unchanged and obtain the same result. Withhold its authority proof and return null amounts. Separately replay the March preview at fixed T and two K values without overwriting the first outcome.

## Flagship experience if evidence supports it

Prototype a single review page on fictional records. Show “as of” and “known by” together, a balance waterfall, the counting clause, actor authority, missing records, and the strongest contradictory excerpt beside each conclusion. Make the two decisions comparable after a late amendment. Let the reviewer request clarification and the client challenge evidence. Test keyboard access, narrow screens, redaction, and comprehension by both parties. Keep invoice controls out of this surface.

Only after a separate product decision consider an append-only event store with tenant isolation, versioned policy and evidence retention, dispute history, concurrency controls, revocation tests and rollback. Require a privacy review, consent, buyer and supplier validation, tested hosted identity and separate human commercial approval. Defer graph infrastructure, generative extraction, vector search, trade-law rules and automatic charging. Add retrieval complexity only when it recovers necessary evidence safely.
