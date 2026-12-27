# RC8 · Find and verify evidence sets

**Planning and contract checkpoint only.** All historical holds remain. Help a service firm locate the governing agreement, amendment and usage record for an extra-work question, or explain what is missing. Citations are research suggestions. No entitlement, payment, customer communication or contract action is authorized.

Start each new branch at the exact **dispatch commit** containing this README directly above audited RC7 `0d794d20e7b4b8fd44a6a01f42868d2bc8552130`. Verify HEAD and its parent before editing. Use a clean, separate checkout. Never pull a moving lead into partner work. Branches are reserved for the next phase. Only this dispatch on the RC7 lead has been authorized for publication.

| Effort | Owner and branch | Exclusive paths under research/entitlement-v1/rc8 |
|---|---|---|
| 70% | [Captain](CAPTAIN.md) · research/sl-rc8-lead | All except inspector/ and assurance/ |
| 15% | [Plus 1](dispatch/PLUS-1.md) · research/sl-rc8-p1 | inspector/ |
| 15% | [Plus 2](dispatch/PLUS-2.md) · research/sl-rc8-p2 | assurance/ |

Use new public synthetic development data and an independently authored blind study. No external inference, private inputs, human studies, production, main merges or deployment. No changes to old releases. Record test commands, failed attempts, limitations and exact pins in owner STATUS.md files. Push only assigned refs after activation and verify with git ls-remote. No force pushes.

## Shared interface

Linux x64, Node 24.22.3 synchronous JSON ESM. Read [types](contracts.d.ts) and [structural checks](validate.mjs). RC3 Query with k=3, one preauthorized scope, 1–500 distinct passages, 1 MiB total UTF-8, 32,768 characters per passage and 512 query bytes. Apply RC6 input checks. No cross-request state, mutation or label access. Preserve exact ID, revision and original UTF-8 half-open offsets. The harness must also validate original document bytes.

Captain exports retrieve(q) and trace(q) from retrieval/index.mjs. Rank 1–12 distinct hits and propose 1–32 distinct sets of 1–3 hits in shortlist order. Plus 1 exports inspect(q, proposed) from inspector/index.mjs. Inspect each set against the full original scope, including adverse sources. Only the proposal can provide positive support. The inspector also accepts an empty list in direct withholding probes and must decline it. A supported set must independently answer the request and resolve applicable conflicts, with no extraneous material. Return that exact proposal or an empty selection with a typed reason. Resolve conflicts across the entire scope even when a competing record is outside the shortlist.

Trace preserves every proposal and review in order. Return exactly the first supported proposal, otherwise no hits and nonempty reasons. No reasons on success. The standalone retrieve result alone is scored. Report ranking, proposal coverage, direct inspection, proposal reviews and final retrieval separately. Run node --test validate.test.mjs. Structural checks cannot determine semantic sufficiency.

## Blind study and decision

Exchange only immutable pins until both freezes. Plus 2 reads only this README, the shared interface, input types and its own assignment. No development examples or candidate imports. Captain freezes all code, dependencies, models, settings and partner hashes before benchmark access. Plus 2 commits a protocol before generation and freezes cases, source bytes, labels, runner, tests and scorer locally before seeing any candidate. Disclose exposure and replace compromised cases before running. Preserve all outputs.

At least 40 topic families, each with 60 supported and 20 unsupported requests, including 20 linked positives of which at least eight need three sources. Use four equal language strata (English, Spanish, French, mixed), each with matched pool sizes of 8 and 24 across support classes. Balance counts over the study and rotate sizes within topics. Use opaque IDs, unique normalized questions and independently worded, originally authored sources. No old cases.

All gates apply to first-run final results, unrounded. Compare with paired RC3. Any missing evidence forces hold. A pass permits further research review only.

1. Any-gold recall@3 ≥90% and change versus RC3 ≥−2 percentage points.
2. Mean reciprocal first gold rank ≥80% across all supported questions, misses zero.
3. At least 80% of linked cases include every hit of one sufficient set. At least 80% of all supported cases return an exact valid set with no extras.
4. Unsupported return rate ≤5%. In each language and pool-size stratum separately require recall ≥80% and unsupported returns ≤10%.
5. No topic recall loss or unsupported increase over ten points versus RC3 for denominators ≥20. Publish all smaller groups.
6. Direct inspection accepts ≥90% of known valid sets. Zero approvals of insufficient leave-one-out probes with no complete alternative or unsupported controls. Report missing stages as failures.
7. Zero invalid, foreign, duplicate, misordered or mutated results, trace mismatches, execution failures, replay differences or observed leakage. Require identical fresh-process replays. Record resource costs separately.

Report raw counts, paired differences and 95% descriptive percentile intervals resampling 10,000 whole paired topics with replacement. Precommit seed and quantile rule. Report all outcomes, including adverse results. No retuning after exposure.
