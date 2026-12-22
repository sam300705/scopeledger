# Goal 14 • Supersession, action boundaries and refusal

**Experimental only.** The [protocol](../../research/linked/PROTOCOL.md), [scope rules](../../research/linked/SCOPE.md), and implementation were frozen before comparison. Sources include human-readable synthetic examples with scripted references. No customer data, independent participants, genuine study families, financial action or production changes.

## Which errors changed?

The Field example requested two invoice pages. Mercury excluded them. When knowledge reached the later signed Lime replacement, the new terms both displaced Mercury and expressly covered invoices. The priority rule changed the proposal from two extras to two covered pages. Removing an exclusion alone would trigger clarification. In Relay the unsigned H7 release remained a question for a reviewer. No observed numeric error remained among submitted integrated splits. Three reference-covered pickups were deferred on Relay, and the Beacon retraction remained unresolved.

The older selective rule lost both Polish decisions because a different action was negated. The boundary check kept those and the cancelled-catalog sibling example. It withheld the actual negative target and the request with relative timing. No integrated arm decision reversed a correct A11 label in these exercises.

## Comparative results

Numbers are correct submitted labels / submissions. Scheduled counts remain fixed in the headers. Both allowed uncertainty classes count as submissions. An expected refusal earns no classification credit. Full [per-case report](GOAL-14-SIMULATED.json) gives scheduled accuracy, submission accuracy, signed and unsigned evidence, exact spans, contrary omissions, per-family deltas, paired directions, lost and gained labels, genuine refusals and denominators. Missing and invalid outputs were zero. A malformed packet aborts evaluation.

| Intervention | Legacy (12) | Challenge (10) | Fresh (16) |
|---|---:|---:|---:|
| Frozen A11 | 12/12 | 7/9 | 2/4 |
| Goal 12 completeness | 12/12 | 7/8 | 2/4 |
| Goal 12 selective | 6/6 | 5/7 | 1/2 |
| Goal 13 links | 12/12 | 7/9 | 2/4 |
| Goal 13 events | 12/12 | 7/8 | 8/10 |
| Goal 13 both | 12/12 | 7/8 | 8/10 |
| Priority only | 12/12 | 8/9 | 8/10 |
| Action only | 12/12 | 7/9 | 2/2 |
| Joint priority and action | 12/12 | 8/9 | 8/8 |
| Integrated with Goal 13 | 12/12 | 8/8 | 14/14 |

Integrated coverage was 12/12, 8/10 and 14/16 respectively. It returned 9, 7 and 13 definitive labels and 3, 1 and 1 uncertainty labels. The fresh 14/16 scheduled result also honored the two separate refusal controls. The authored cases share wording with the narrow grammar. They cannot establish generalization. No interval, calibrated probability or monetary estimate is supported.

| Signed evidence | A11 hits / emitted / expected | Integrated hits / emitted / expected | Integrated contrary misses |
|---|---:|---:|---:|
| Legacy | 26 / 28 / 31 | 26 / 28 / 31 | 3 |
| Challenge | 13 / 16 / 21 | 13 / 15 / 21 | 5 |
| Fresh | 2 / 4 / 23 | 23 / 23 / 23 | 0 |

Challenge signed recall remained 13/21. Priority alone reached 15/21, but the integrated refusal dropped two previously matched anchors. Legacy citation polarity still needs work. The Goal 12 roles-only patch is separate from these interventions.

| Numeric references | A11 answered | Integrated answered | Wrongful units A11 → integrated | Integrated deferred covered / excess |
|---|---:|---:|---:|---:|
| Legacy pickups | 4/4 | 4/4 | 0 → 0 | 0 / 0 |
| Legacy pages | 4/4 | 4/4 | 0 → 0 | 0 / 0 |
| Challenge pickups | 3/3 | 2/3 | 1 → 0 | 3 / 0 |
| Challenge pages | 4/4 | 4/4 | 2 → 0 | 0 / 0 |
| Fresh pickups | 0/6 | 6/6 | unavailable → 0 | 0 / 0 |
| Fresh pages | 2/7 | 7/7 | 0 → 0 | 0 / 0 |

Neither arm missed excess on answered numeric references. A11 also proposed unsupported quantities on two fresh refusal controls. Those stay outside the numeric denominators. No revision rounds were present. Wrongful means an excess recommendation beyond the scripted reference. No billing took place.

## Implementation limits

A versioned June 2026 English grammar recognizes a small set of signed invoice terms, explicit replacements, narrow amendments, addition and reinstatement. A same-contract named schedule can lack an explicit issuer, recorded as null. No authentication of authority is inferred. Only the supported two-page invoice action receives the new precedence analysis. Unrecognized documents, equal claims, incomplete chains or unresolved times can require review. The packet supplies action spans. The code checks them and uses conservative English sibling patterns. It cannot decompose arbitrary messages, translate contracts or resolve every relative date. Unrelated withdrawals may cause excess refusal. The complete experiment output includes scope traces, exact evidence spans, clarification questions and manual next actions.

## Verification and replay

Start at 278d85a. Protocol a43c272, Goal 13 completed 7e7d68b, Goal 14 design bd1d36c, rules 26fd631. Use repository root with the locked Node 24 / pnpm 11 environment. Install the repository's locked dependencies and retain the local model assets. No remote model calls.

~~~sh
sha256sum -c research/reasoning/FROZEN research/reasoning/RULES research/challenge/FREEZE research/challenge/EXPERIMENT research/linked/FROZEN research/linked/G13 research/linked/G14
(cd docs/research-v2 && sha256sum -c GOALS-*-SHA256SUMS)
pnpm run linked:run
pnpm run linked:scope
pnpm run test:linked
~~~

Each runner prints a new directory. Compare report.json with GOAL-13-SIMULATED.json or GOAL-14-SIMULATED.json. Both reproduced byte for byte twice. Each pass verifies both frozen fusion rankings on all original and challenge inputs. It compares original arm outputs with Goal 12 and rechecks every Goal 13 report arm during Goal 14. The [timing sample](GOAL-14-TIMING.json) recorded 1.47 seconds startup, 10.25 seconds searching with indexing, 19.9 ms linking and 98.7 ms evaluating rules over 38 decisions. Timing varies, especially during concurrent builds.

Goals 11–12 reproduced byte for byte before editing. The Goal 10 regression commands and challenge suite passed 166 tests, plus 17 new linked tests, zero failures or skips. G19, TypeScript and production build passed. The worker check used dry run only. Verify the exact commands in GOAL-10.md and run pnpm run test:challenge as well. All live approval gates remain open.
