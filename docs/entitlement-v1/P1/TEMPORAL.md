# Two clocks for March

The [fictional history](../../../features/entitlements/example.ts) counts one consolidated feedback batch per revision round for the brochure project, signed-v1, revision-clause. Exclude warranty defects and clarify mixed demand. Assume the reviewed rule is known March 1, continuity is explicit, B2 permits each visible act and B1 attests completeness separately for each pair. These are illustrative premises. A signature alone cannot establish them.

All dates are March 2026 UTC. Facts take effect and enter the record at midnight on the days below. Cutoffs use 23:59:59.999Z per the [preview guide](../../research-v2/READ-ONLY-PREVIEW.md). The term runs from March 1 inclusive to April 1 exclusive.

| Symbol | Fact | Effective day | Recorded day |
|---|---|---:|---:|
| G | Agreement §4 grants 5 | 1 | 1 |
| M | Amendment §1 adds 2 to G | 1 | 10 |
| C | Delivery log 4 consumes 4 | 3 | 3 |
| H | Hold 5 reserves 1 | 4 | 4 |
| R | Cancellation 5 releases 1 against H | 11 | 11 |

Select exactly facts with effectiveAt ≤ T **and** recordedAt ≤ K. Apply the same knowledge boundary to evidence, rule revisions and authority records. Filter before resolving dependencies. The withheld column is for this offline comparison only. Never expose excluded facts, counts, IDs or hints in a decision.

| T | K | Visible in replay order | Withheld and why | Available | Covered of 4 | Excess for review |
|---:|---:|---|---|---:|---:|---:|
| 5 | 5 | G C H | M by K, R by both | 5−4−1 = 0 | 0 | 4 |
| 5 | 10 | G M C H | R by both | 7−4−1 = 2 | 2 | 2 |
| 5 | 11 | G M C H | R by T | 7−4−1 = 2 | 2 | 2 |
| 11 | 11 | G M C H R | none | 7−4−(1−1) = 3 | 3 | 1 |

With M visible, replay from the grant before applying its dependent amendment at the same effective instant. The free balance follows 5 → 7 → 3 → 2 and reaches 3 only when R qualifies. Without M the path is 5 → 1 → 0. At fixed T a later K changes what can be established about March 5. Learning about a later cancellation cannot make it effective sooner.

Freeze each decision separately with its authorized visible inputs, digest, scope, T, K, demand, evidence revisions, completeness assertion, manifest, counting and precedence rules, policy/schema and replay versions, trace and outcome. Replay that snapshot to reproduce the prior decision. A changed cutoff or corrected record creates a new run. Never update a prior result in place or borrow today's completeness review.

In ordinary request mode the [read-only preview](../../../features/entitlements/preview.ts) lacks a reviewed usage stream. Return unknown with null amounts even if a clause states a cap. The proposed resolver would clarify by asking for the reviewed register at the requested cutoffs. Never substitute this fictional history or a newer baseline.
