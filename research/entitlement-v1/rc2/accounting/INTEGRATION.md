# Proposal to Business Account 2

Import named functions from ./index.mjs. See types.d.ts for local proposed wire shapes, samples.mjs and history.test.mjs for runnable public fixtures. No shared contract edits. Keep RC1 Project unchanged. Select accounting-2 explicitly behind a separate experimental adapter. Reject unknown versions. Keep authorization and release decisions with the captain.

| Function | Input and output |
|---|---|
| project | RC1 Act[] → Replay via the frozen reference port |
| allocate | Policy, Act2[], T → Projection for a complete approved slice through T |
| reconstruct | Policy, Act2[], Query → Projection after review and visibility filtering |
| explain | Policy, Act2[], one or two Queries → Explanation in query order |
| checkpoint | Policy, approved Act2[], T → Snapshot. Optional fourth callback injects rebuild failure in tests |
| resume | Policy, Token, entire approved Act2[], T → Projection after exact sorted prefix check |
| incremental | Policy, Token, guaranteed strictly later approved suffix, T → Projection |
| parseQuantity | positive unsigned decimal string and explicit scale 0…15 → safe integer, throws on excess digits or range |
| convertTime | positive integer, from, to, {from,to,numerator,denominator} → exact positive integer or throws. Only distinct time dimensions and positive safe ratios |

Pass dense plain JSON from a trusted decoder. Use UTC YYYY-MM-DDTHH:mm:ss.sssZ and nonnegative safe seq. IDs are 1–96 ASCII letters, digits, underscore or hyphen. Reserve ~ for generated carry IDs. Target references use original event IDs. Carry children can fund allocations but cannot be amended directly. Null currency is mandatory outside minor units, which require an uppercase three-letter tag verified externally. Null grants denotes automatic selection. Null carry requires expire. Capped requires a nonnegative cap and a later end. Missing review blocks. Empty input blocks. Null targets in output mean no parent. A zero residual remains visible in an approved result.

The caller binds ledger to tenant, contract, client, project and dimension. Authenticate the actor and evidence, guarantee completeness, resolve source supersession, approve each act, ownership, policy revision, source revision continuity, sequence and any historical disclosure before calling. Reviews are trusted assertions scoped to T,K and the immutable policy revision. Supply exactly the permitted source/revision pairs. The engine cannot authenticate these fields or infer continuity. Approved corrections are new events referencing old identities. Never submit competing replacements as additive facts.

Filter known ≤ K then at ≤ T, then validate visible payloads. Recorded review must be available by K. Do not pass unfiltered records into low-level functions. Sort effective time then seq, collapse exact repeats, reject conflicting IDs or keys and ambiguous order. Retain original evidence externally. A changed K, review, late insertion, source or policy may require full reconstruction. Reauthorize every query. A token is local to this module instance, keyed by object identity. Discard on STALE and rebuild from approved originals. Only use incremental when the producer attests unchanged base and append order. It cannot detect an omitted replacement. Verified resume checks even retry multiplicity.

Internal failures contain only ok false and reason. INVALID, POLICY, DIMENSION, PRECISION concern input. REVIEW, CUTOFF, EMPTY concern visibility. ORDER, IDENTITY, OWNER, TARGET, RESIDUAL, ALLOCATION, CAPACITY, CROSSING concern admissibility. BALANCE and BUCKET guard arithmetic. STALE concerns snapshots. Never map a failure to zero. Render explain only. It returns a single blocked status if any query fails. Timeline carries prior and resulting balances. Edge tuples give origin, destination and relationship. Pair event ID with kind for expiry rows. Each view reflects its own K. Compare two views only for recipients authorized for both.

~~~js
import {explain} from './index.mjs'
import {config, at, pair} from './samples.mjs'
const T=at(10), K=at(11)
const sources=pair().map(({source,revision})=>({source,revision}))
const review={T,K,ledger:'demo',revision:'r1',permitted:true,complete:true,recorded:K,sources}
const result=explain(config,pair(),{T,K,review})
// One approved view with A=3, X=5
~~~

Prefer full replay for replaceable history. Verified resume scans the entire prefix and measured slower on the benchmark. See PERFORMANCE.md. Oracle and SQLite harness are local research tools, excluded from the shared entry point. Proposed shared additions are the version discriminator, typed ledger, grant lots, explicit expiry and reversal policies, and a captain-issued review bound to an immutable evidence manifest.
