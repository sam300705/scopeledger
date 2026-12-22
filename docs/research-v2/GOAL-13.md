# Goal 13 • Recovering linked records

Public synthetic diagnostic from 278d85a. [Protocol and fixed budgets](../../research/linked/PROTOCOL.md) and [inventory](../../research/linked/inventory.json) committed at a43c272. Graph and runner 5ac82db. Before opening comparisons, 1f46403 separated observed deficits from reference metrics and corrected a reorder test to expect a new serialized digest alongside unchanged decisions. Earlier reports remain intact.

## Local results

Each cell gives correct labels / submitted labels. Scheduled denominators include uncertainty and refusal controls. No refusals count as correct labels. See [JSON](GOAL-13-SIMULATED.json) for raw denominators, prior and expanded candidate lists, typed edges, identifier offsets, rejected reasons, truncation, arithmetic, refusals, family contrasts and signed evidence.

| Cohort | A11 | Links only | Event rules only | Both | Critical sources before → after |
|---|---:|---:|---:|---:|---:|
| Legacy 12 | 12/12 | 12/12 | 12/12 | 12/12 | 31 → 31 of 31 |
| Challenge 10 | 7/9 | 7/9 | 7/8 | 7/8 | 20 → 21 of 21 |
| Fresh 16 | 2/4 | 2/4 | 8/10 | 8/10 | 23 → 23 of 23 |

The graph found the missing H7 dispatch record by following the booking ID. Retrieval alone left the wrongful extra pickup unchanged. The event guard deferred it because the dispatch lacked signed authority. It still needs review. Neither events nor links resolved the two wrongful pages on q06. The new event grammar recovered six allocations, but all six already had the required records. No measured decision gain can be attributed to expansion itself.

Fresh directed source links matched 8/8 expected with zero extra links. All seven views requiring links already contained every critical source, and remained complete. Older corpora have no directed reference key. No irrelevant additions were observed against signed source inventories. The visible index read 55, 24 and 30 records respectively, counting each record once per packet. The same record can recur across views. [Timing sample](GOAL-13-TIMING.json) measured 1.18 s startup, 7.92 s for both searches over 38 packets including indexing, 15.6 ms linking and 53.2 ms rule evaluation. Machine-dependent single run.

## Limits and verification

One isolated English packet per index, no cross-project join. The exact text grammar recognizes signed pool snapshots with named aggregate batches and one linked adjustment per parent. A partially adjusted batch cannot be adjusted a second time. Repeated adjustments require review. Identity suffixes are synthetic positions within a declared batch. Signed wording is a fictional assumption. No signer authentication, unseen test performance or automatic approval. The legacy grammar remains available for comparison, including known errors. Two new requests with cancelled or relative context are still incorrectly answered.

From repository root run pnpm run linked:run twice. Each prints a fresh output directory. Compare report.json to the published JSON. Timing is separate. Both runs matched exactly. Six initial linked tests passed with pnpm run test:linked. Goal 14 adds more tests. The full verification procedure is in GOAL-14.md.
