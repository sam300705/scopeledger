# Goal 8 • Controlled public failure analysis

The [protocol](../../research/pipeline/PROTOCOL.md) was committed at 80e64c9 after [Goal 7](GOAL-7.md) and before running either intervention. See the [complete JSON report](GOAL-8-SIMULATED.json) for paired diagnostics and local runtime measurements. These are real computations against synthetic references. Both families are public and contaminated for confirmatory purposes. Zero genuine study families were used.

Run `pnpm exec tsx research/pipeline/experiments.mjs > /tmp/expanded.json` then `pnpm run test:pipeline`. Use the locked dependencies in the repository. The experiment reads the original frozen Goal 7 JSON. Never overwrite it with a fresh timing run. The guard replays its rankings separately from the expanded query. Its latency total combines baseline measurements and guard time.

## Adding the visible counting rule to retrieval

Each cell reports pooled precision / recall among up to three hits per action against scripted citation IDs. A short list contributes only its actual hits to precision.

| Family | Method | Original | With rule |
|---|---|---|---|
| Museum | BM25 | 100 / 68.8% | 88.2 / 93.8% |
| Museum | MiniLM | 73.3 / 68.8% | 72.2 / 81.3% |
| Museum | Fusion | 80 / 75% | 83.3 / 93.8% |
| Localization | BM25 | 82.4 / 93.3% | 82.4 / 93.3% |
| Localization | MiniLM | 76.5 / 86.7% | 82.4 / 93.3% |
| Localization | Fusion | 76.5 / 86.7% | 88.2 / 100% |

Fusion recovered three additional museum and two additional localization anchors. Museum lexical precision fell. Across six actions each, measured stage totals rose from 1.47 to 2.57 seconds and 1.27 to 1.46 seconds respectively. These single runs include indexing and machine noise.

All 12 raw labels stayed unchanged. Three matched scripted labels, including one insufficient-evidence result with no citation. Explicit refusals remain separate. Of six paired reference transitions, only the conflicting invoice schedules changed the raw classification, and its first label was incorrect. The classifier missed booking cancellation, rider effectiveness, a changed repair target, receipt of the missing register and duplicate correction. It cannot distinguish signed acceptance from delivery for arithmetic or reconstruct holds. Cancellation text outside the atomic action was excluded. Related failure tags describe the case, without establishing causation.

## Requiring specific repair evidence

The original classifier answered two repairs and got one wrong. Neither ranking contained the governing repair clause. Requiring that clause plus exact verified asset evidence deferred both, leaving zero answers across all 12. Accuracy among answers is therefore undefined. This narrow English pattern is an experiment only. The separate fictional studio controls preserved the outcome under an irrelevant color edit. Negation produced ambiguity. Controls are excluded from all scores.

Every emitted citation matched visible text and passed both cutoffs. The wrong repair demonstrates why text validity cannot establish applicability. All variants deferred four numeric pickup cases (eight covered, two excess) and four numeric page cases (two covered, six excess). Two other page cases had unknown quantities. Wrongful and missed rates among answered numeric requests are unavailable. No calibrated confidence, monetary cost or usable interval exists. There is only one family per unit.

## Handoff

Keep both changes experimental. A future independently authorized study could test whether explicitly retrieving both a governing clause and asset evidence preserves correct repairs. Freeze new controls before comparison. Keep all public families and derivatives outside genuine partitions. Independent review, real recoverable demand and migration approval remain outstanding. No financial action is justified.
