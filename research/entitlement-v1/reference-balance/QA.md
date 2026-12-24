# Verification record · synthetic only

Node v24.22.3 Linux x64. Run sh check.sh in this directory. Final run passed 41/41 Node tests, zero failed, cancelled or skipped. Separate mutation and differential tools completed. See README.md for the pinned Git prerequisite and standalone benchmark command.

| Suite | Count | Evidence |
|---|---:|---|
| project.test.mjs | 27 | Four immutable hand traces, 21 rejection vectors, defensive guards and chronology |
| adapters.test.mjs | 9 | March visibility, historical targets, snapshot completeness, identity collisions, retries, rollback and interleavings |
| property.test.mjs | 2 | Full and earlier-knowledge checks over the same 10,000 histories |
| visualization.test.mjs | 3 | Dependencies, partial residuals, independent totals, late correction and blocked pair suppression |

## Results

The public sequence yields free balances 8,3,5,6,6,3,4. Reservation residual follows 5,3,2,0. The direct consumption leaves 2 unreversed alongside 2 converted. G=8, H=0, C=4, A=4. At demand six covered is four and excess for review two. March UTC day-end pairs 5/5, 5/10, 5/11 and 11/11 return 0,2,2,3 available. Withheld records and omission match. Coverage is never computed on an unresolved branch.

The 32-bit generator uses seed 0x51ed2026 (1374494758) plus index 0–9999. Deterministic blocks vary grant count, positive and negative amendments, target interleaving, exact exhaustion, repeated partial corrections, near-maximum totals, late knowledge and input order. Every 200th case adds a 100-correction chain. 3,521 distinct chronological action patterns, maximum 127 acts. 6,000 successful histories, 83,983 verified successful prefixes and 4,000 blocked histories (1,000 each overflow, tie, competing correction and overspend). Each successful history also admits one exact retry. Reversing input leaves results unchanged.

The oracle scans each prefix, summing by action and recomputing cumulative target outflows without residual maps. Generated rows share one effective instant, varying sequence and recorded day. Separate fixed tests exercise distinct effective dates. The earlier K pass on those same inputs compared actual filtering with explicit omission and oracle reconstruction. 1,348 reconciled and 8,652 blocked. These counts reflect constructed conditions only. A greedy deletion helper reduces mismatches while the failure predicate persists. The generator is deterministic coverage, not an exhaustive state search.

## Contention and failure

Two unguarded readers each observe a single free unit and can produce −1. Seven pairs exercised in both commit orders (14 schedules) cover two reserves, two consumes, reserve/consume, release/convert, two conversions, two releases and two reversals. One writer commits, the stale write fails, fresh replay cannot spend the exhausted residual and retries recover one receipt. A separate affordable stale debit succeeds only after rereading. Injected aborts before publication preserve the original state and version. This is a synchronous expected-version simulation. No storage engine, multiprocess isolation, crash durability, authentication or network retries were tested.

## Mutation evidence

node mutations.mjs first runs an unmodified disposable copy of the 36 core and adapter tests. Each isolated replacement must match one source location. A detection requires the complete test count, failing exit and assertion evidence. Temporary copies are cleaned in finally. 11 attempted, 11 detected, zero surviving. The tests caught double reservation, duplicate grant admission, release creating allowance, conversion leaving held unchanged, omitted consumption, excessive release, excessive reversal, ignored negative amendments, unsafe integer acceptance, stale version bypass and future-record inclusion. Two-principal vectors prevent aggregate slack from hiding invalid target use. The affordable stale-write check separates capacity from version rejection. No mutation remains active.

## Integration limits

Comparison with the pinned lead found a separate reason-only tie discrepancy. See DIFFERENTIAL.md. No amount changes were made to match the lead. Performance and memory measurements are in PERFORMANCE.md. Supplied JSON, proof provenance and authority remain upstream responsibilities. A synthetic review flag cannot bind the history cryptographically or establish a real mandate. The protocol lacks distinct work/allocation IDs beyond event identity, a conversion inverse, persistent stream versions and standardized failure labels. No inferred deduplication of independently keyed acts. Runtime contract checked using Node, no repository-wide typecheck or build. No study, production or commercial claim.
