# P1 accounting proposal for B1 review

This is a manual specification under the [shared architecture](../ARCHITECTURE.md). No posting, contractual inference, pricing or study labels.

## Admission and order

1. B1 checks access before retrieval. Require one tenant, client, project, obligation, service, half-open period, unit and currency (or explicit nonmonetary marker). Match every visible posting and target exactly. Require source revisions with explicit continuity, a reviewed counting rule, precedence and complete evidence for these cutoffs. Never exchange currencies, translate units or carry balances across periods. Use canonical millisecond UTC instants, T within the period, and the [two-clock filter](TEMPORAL.md). Invalid timestamps cannot prove exclusion.
2. Require B2 permission on every material event using visible evidence for the actor, operation, scope, revision, limits and effective time. Explicit denial yields refuse. Missing proof, incomplete history, ambiguous counting, conflicting precedence or any unresolved accounting check yields clarify with one specific question. Return null balances, covered and excess in both cases. Preserve visible supporting and opposing references and reason codes. Never omit a disputed event to produce a number.
3. Require stable nonempty event IDs and idempotency keys. Within the tenant ledger bind each key to one immutable canonical payload including event ID, scope, revision, actor, action, quantity, target, both event timestamps, trusted sequence and evidence references. Use versioned schema field order, explicit optional absence and canonical evidence set order. Compare full validated values, excluding delivery metadata. Collapse exact retries before arithmetic. Changed content under one key or reuse of an ID under another key blocks the packet. Distinct keys cannot establish distinct work. Require unique batch identities or reviewed disjoint allocations across holds and direct use. A conversion inherits held allocation exactly once. Ambiguous overlap requires clarification.
4. Build edges from the sole grant to dependent acts and from each target to its adjustment. Reject missing, wrong-kind, self, cyclic or cross-scope links, targets effective later or recorded later than their child, and contradictory sequence evidence. Replay by effective instant, respecting dependencies and authoritative sequence within ties. For remaining ties allow only proven independent operations with identical allocations and valid prefixes under every permutation. Record these as an unordered group with a common boundary and check each transition internally. Otherwise clarify. File order, lexical IDs and recording time cannot settle competition.

## Atomic accounting

Start (G,H,C,A) = (0,0,0,0) for granted, held, consumed and available. Each q and demand D must be an integer in [1, 2^53−1]. Reject strings, fractions, zero, negative values, nonfinite values and unsafe totals. Compute in exact integers and check bounds before storage, including per-target counters. Model reductions by explicit direction with positive magnitude.

| Action | Required before commit | Δ(G,H,C,A) |
|---|---|---|
| Grant | only initial allowance | (+q,0,0,+q) |
| Amendment | approved grant link and direction s in {+1,−1}, reduction requires A ≥ q | (sq,0,0,sq) |
| Reserve | A ≥ q, fresh hold h | (0,+q,0,−q) |
| Consume directly | A ≥ q, fresh consumption d | (0,0,+q,−q) |
| Release | q ≤ outstanding(h) | (0,−q,0,+q) |
| Convert | q ≤ outstanding(h), same units | (0,−q,+q,0) |
| Reverse direct consumption | q ≤ remaining(d) | (0,0,−q,+q) |
| Correct another posting | only under an explicit inverse rule and dependency checks below | negative of original delta scaled to q |

Append corrections with their own IDs, times, evidence and original target. Never edit history. Bound the sum of partial inverses by the original magnitude. Require the specific allocation still reversible, even if aggregate capacity suffices. Reserve cancellation uses release against open units. Grant changes require explicit amendments. For a release inverse require the same freed units still free and restore the original hold. For conversion reversal require a documented destination rule. Under a restore-hold rule remove q from converted consumption and restore q to that hold in one step, with no increase to A. Without such policy clarify. Default to blocking unspecified inverses, corrections of corrections and changes invalidating descendants. Recheck every affected later prefix on historical insertion. Never undo downstream acts implicitly.

For each tentative transition verify all of the following before accepting the entire state change.

- Each hold residual equals original quantity less net releases and net conversions against it. Each direct or converted consumption residual equals original quantity less authorized inverses. All residuals and net outflows are nonnegative and bounded by their originals. H equals the sum of hold residuals, C the sum of consumption residuals. Released units can be reused only after freeing them. No allocation is both held and spent.
- G equals the grant plus signed amendment deltas. G,H,C,A are nonnegative safe integers and G = H + C + A. Independently maintain A by the table and compare to G−H−C. Every row satisfies ΔG = ΔH + ΔC + ΔA, so induction from zero gives conservation. Guards and residual checks enforce nonnegativity separately. Never clamp a bad prefix or repair it with a later grant.
- Check identity, dimensions, authorization and dependency validity remain intact. On failure discard the tentative transition and suppress all decision quantities. Only after successful reconciliation return review with covered = min(A,D), excessForReview = D−covered. Check both nonnegative, covered ≤ A and their sum D. Queries never spend units.

## Public checks

[REPLAY.csv](REPLAY.csv) uses illustrative April 2026 UTC revision rounds, nonmonetary, one continuous scope, distinct work and permitted events. T and K are inclusive prefix cutoffs equal to that row's effective and recording instants. Use event IDs as keys here. Each row is one unique event. Repeat E4 unchanged after E7, retaining its original timestamps. It resolves to the existing E4 receipt, leaving (8,0,4,4) unchanged. Independently, 5−2−1−2 = 0 held, 2+3−1 = 4 consumed and 8−0−4 = 4 available. Demand 6 splits into 4 covered and 2 for review.

| Boundary check on public operations | Required result |
|---|---|
| Change E4 quantity to 2 on retry | key conflict even if individually affordable |
| Withhold E4 proof | clarify, all quantities null. Which visible delegation permits E4? |
| Explicitly deny E4 | refuse, all quantities null |
| Convert 3 after E4 or release again after E5 | insufficient hold, no fallback to free balance |
| Reverse 2 more after E7, then attempt 1 more | direct residual reaches zero, next inverse blocked despite converted consumption |
| E4 references absent hold, or E2 and E4 reference each other | missing dependency or invalid cycle, no arithmetic |
| E6 draws 7 from 6 free, repeats converted work, uses hours or supplies a currency | block each independently |
| Supply different currencies on a currency-bearing target and child | dimension conflict irrespective of numerical equality |

For two simultaneous one-unit reservation requests X and Y against one free unit, trusted X before Y gives X one held and zero free. Y fails the capacity guard without mutation. Reverse the trusted order and Y wins instead. If both are asserted as successful postings, the history is inconsistent and decision quantities are null. Without trusted order clarify with null quantities and no winner. A future writer must atomically compare ledger version, check capacity and unique allocations, append the event and store the key receipt together. On stale version reread and revalidate, returning an existing identical receipt before attempting a new debit. A read-only replay supplies no lock.

## Differences and decisions for B1

- [SQLite experiment](../../../experiments/entitlements.mjs) aggregates by kind without target bounds. Its commit token and book revision protect requests separately from event identity. Its evaluate path uses now for both clocks.
- [Preview](../../../features/entitlements/preview.ts) allows one adjustment per parent, sorts equal times by ID, rejects repeated IDs and lacks conversion. Both baselines floor a negative remainder. The preview also reports deficit.
- [Linked adapter](../../../research/linked/links.mjs) parses a constrained signed pickup register and simulates attestation. Its [calculator](../../../research/reasoning/ledger.ts) permits reversing conversions by reducing used units and floors availability. Neither a simulated attestation nor generated identities prove authority or independent work.

B1 should ratify key namespace and canonicalization, batch identity evidence, trusted sequence source and tie representation. Are reductions and release inverses supported? Does reversing conversion restore the hold or free the units? Can a child ever be recorded before its parent under reviewed late evidence? Until resolved, clarify affected packets. B1 should also confirm the populated public worksheet exception to the README's blank CSV rule, following the specific P1 task here.
