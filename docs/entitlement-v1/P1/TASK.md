# P1 • Entitlement accounting

Read experiments/entitlements.mjs, features/entitlements/preview.ts, docs/research-v2/READ-ONLY-PREVIEW.md and research/linked/links.mjs. Identify where existing assumptions differ from the proposed rules.

Deliver exactly these documents in P1/ during stage one.

- REPLAY.csv — one row per event with event_id,action,target,quantity,T,K,granted_before,held_before,consumed_before,available_before,granted_after,held_after,consumed_after,available_after,reason. Reproduce the public example in ARCHITECTURE.md. Independently check every row and demonstrate an identical retry.
- TEMPORAL.md — reproduce all four March horizons, list visible and withheld facts, covered and excess under demand four, and why an old decision stays unchanged. Distinguish the fictional history from ordinary request mode.
- INVARIANTS.md — transition table, integer and dimension validation, bounded reversal rules, duplicate-key payload conflict, dependency cycles, missing targets, ambiguity, double spending, conservation and test vectors. Include two simultaneous holds against one unit with and without a trusted sequence. Send unresolved policy questions to B1.

Validate the example ends with 4 available, 4 covered and 2 for review under demand 6. Show no unverified event silently changes the result. Keep disputed quantities null. Never infer authority, calculate prices or author independent study cases.
