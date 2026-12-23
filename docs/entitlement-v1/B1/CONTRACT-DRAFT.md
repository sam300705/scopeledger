# Proposed research contract v1

Decision question: At effective time T, using only facts known by K, how many requested rounds remain covered? The proposed output supports human review. It has no commercial effect. This document is a proposal for comparison against the other seats' submissions.

## Interfaces

Fenced TypeScript sketches describe data only. UTC timestamps must be canonical and validated. IDs are opaque within the authorized tenant. All inputs are immutable.

```ts
type UTC = string
type Scope = {
  tenant: string, client: string, project: string, obligation: string,
  service: string, unit: string, currency: string | null,
  start: UTC, endExclusive: UTC
}
type Ref = { sourceId: string, revision: string, startByte: number,
             endByte: number, quote: string }
type Source = { id: string, revision: string, recordedAt: UTC,
                scope: Scope, text: string }
type Action = "grant" | "amend" | "reserve" | "consume" |
              "release" | "convert" | "reverse"
type EventRow = {
  id: string, key: string, scope: Scope, actor: string, action: Action,
  units: number, target?: string, effectiveAt: UTC, recordedAt: UTC,
  sequence?: number, revision: string, evidence: Ref[]
}
type Mandate = {
  id: string, actor: string, action: Action, scope: Scope, revision: string,
  from: UTC, untilExclusive: UTC, recordedAt: UTC, maxPerAct: number,
  effect: "allow" | "deny" | "revoke", target?: string, proof: Ref[]
}
type Packet = {
  version: 1, packetId: string, scope: Scope, T: UTC, K: UTC, demand: number,
  policyVersion: string, manifestVersion: string, mandates: Mandate[],
  countingRule: Ref, precedence: Ref, sources: Source[], events: EventRow[],
  completeness: { scope: Scope, T: UTC, K: UTC, recordedAt: UTC,
                  complete: boolean, proof: Ref }
}
type Authority = "permitted" | "denied" | "unknown"
type Amounts = { available: number, covered: number, excessForReview: number }
type Result = {
  T: UTC, K: UTC, policyVersion: string, manifestVersion: string,
  visibleInputDigest: string, reasons: string[], trace: string[],
  supporting: Ref[], opposing: Ref[], unresolvedFacts: string[]
} & (
  { outcome: "review", authority: "permitted", amounts: Amounts } |
  { outcome: "clarify" | "refuse", authority: Authority,
    amounts: null, nextQuestion: string }
)
```

## Dependency direction and invariants

1. **B1 intake.** A trusted caller checks access before loading evidence. On failed access return an opaque denial outside the resolver. No source IDs or existence hints. B1 validates scope, exact dimensions, period [start,end), reviewed counting rule, precedence and complete attestation bound to scope/T/K. Positive safe integers for demand and quantities except signed nonzero amendments. Reject silent conversions. Require explicit revision continuity.
2. **B1 visibility.** Project immutable sources, authority snapshots, terms and attestations as known by K before reasoning. Restrict events to recordedAt ≤ K and effectiveAt ≤ T. Validate evidence against the exact visible revision using zero-based UTF-8 byte offsets [startByte,endByte), matching quote and character boundaries. An inaccessible reference is missing proof. Hidden records cannot contribute counts, IDs, question wording, logs or hashes. Compute the digest from canonical visible inputs only. A changed K creates a separate decision. Distinguish retrospective review from what a person actually knew then.
3. **B2 authority.** For each material act require proof of the issuer's power, permitted delegation chain, actor, action, scope, revision, validity at the act and applicable limits. Apply visible effective revocations to their targets. A later revocation does not retroactively void prior acts without an explicit rule. Verified controlling prohibition yields denied. Missing delegation, ambiguous precedence or conflicting equally ranked rules yield unknown. A signature cannot settle authority. Retain both evidence sides. Derived retrieval links never authorize.
4. **B1 decision order.** Access failure precedes all disclosure. After visibility checks, an unambiguous controlling denial yields refuse (AUTH_DENIED). Otherwise missing proof or conflicting facts yield clarify (AUTH_UNKNOWN, RULE_CONFLICT, INCOMPLETE, BAD_SPAN, SCOPE_MISMATCH). If a controlling rule cannot be selected, no denial is established. Unknown or denied material events block the entire numeric result. Never omit a disputed allowance and compute a larger excess.
5. **P1 replay.** Accept only an authorized, complete history. Collapse identical canonical payloads for the same scoped key. Conflicting payloads or inconsistent IDs block replay (KEY_CONFLICT). Order by effective instant, causal dependencies and trusted sequence. Missing targets, cycles or competing ties without trusted order require clarification (TARGET_INVALID, ORDER_UNKNOWN). Stable IDs may sort trace presentation for commuting events only. Require one grant, explicit amendments and proven scope continuity.
6. **P1 conservation.** Grant/amend change allowance G. Reserve increases H. Consume increases C. Release reduces the targeted open H. Conversion transfers H to C atomically. Reverse reduces the referenced direct consumption by at most its remaining unreversed amount. Unsupported corrections require clarification. After every step G, H, C and A = G − H − C must be nonnegative safe integers. Reject over-release, overflow or overdraft (BALANCE_CONFLICT). Covered = min(A,demand). Excess for review = demand − covered. Queries never reserve units.
7. **B1 output and P2 evaluation.** Only a complete, permitted replay yields review. Every blocked result suppresses all derived quantities, including partial amounts in traces. Ask one specific question or name a review path. B1 composes modules. B2 and P1 depend solely on shared types. P2 invokes the public interface with frozen visible packets. Its separate scorer alone reads withheld labels after prediction freeze. No imports from production, network, storage writes, billing or proposal actions.

## Public example pair, excluded from scoring

Compact packet notation expands every row using these defaults. Packet demo-A, version 1, policy v1, manifest v1. Tenant t, client c, project p, obligation brochure, service editing, unit revision-round, currency null. Period March 2026 UTC. T = K = March 20 at noon UTC, demand 6. All rows carry this scope, actor R and revision r1. Each day below is in March 2026 at 09:00 UTC with recordedAt equal to effectiveAt. Event keys equal IDs. Each row has a visible ASCII source with the same ID and revision, recorded at that instant. Its entire quoted text is its evidence span.

| Day | ID | Action | Units | Target | Source text | G,H,C,A after |
|---|---|---|---:|---|---|---|
| 1 | g | grant | 8 | — | grant 8 | 8,0,0,8 |
| 2 | h | reserve | 5 | — | hold 5 | 8,5,0,3 |
| 3 | a | release | 2 | h | release 2 h | 8,3,0,5 |
| 4 | b | release | 1 | h | release 1 h | 8,2,0,6 |
| 5 | x | convert | 2 | h | convert 2 h | 8,0,2,6 |
| 6 | d | consume | 3 | — | consume 3 | 8,0,5,3 |
| 7 | r | reverse | 1 | d | reverse 1 d | 8,0,4,4 |

Rule source q reads “one batch one round”. Precedence source w reads “r1 controls”. Both effective and recorded March 1 at midnight UTC. Attestation z reads “complete” and covers this exact scope/T/K at K. All use full text references on r1. Authority comes from the fictional verified principal's direct grants, one allow per distinct action for R in this scope at r1, max 8 per act, valid throughout March and known March 1 at midnight. Each source ID is m- plus the action name, text “allow R ” followed by that action. For example m-release has [0,15) “allow R release”. Source b has [0,11) “release 1 h”. No opposing mandates.

**A — permitted.** Expect permitted decisions on g,h,a,b,x,d,r followed by the seven balances above. Review with available 4, covered 4, excessForReview 2. Cite d and x for consumption, g for allowance, a,b,r as counterevidence to greater excess, plus h, rules, attestation and applicable mandates in the trace. Identical retry of b changes no balance.

**B — ambiguous.** Keep the same inputs except that m-release and its mandate are recorded March 21. At the original K they are absent. Both a and b lack visible authority. Expect clarify, unknown, AUTH_UNKNOWN, amounts null. Trace only the visible missing authorization on a and b. Ask “Who could release the hold on March 3 and 4 under r1?” Never reveal a late source or generate a partial balance. A run with the late records removed entirely must give the same canonical result and digest. A separately verified controlling denial instead gives refuse, AUTH_DENIED and null amounts. Advancing K requires a matching new completeness review.

These are paper traces and future acceptance assertions. No executable resolver or production changes are implied.
