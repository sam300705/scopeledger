# RC4 evaluation decision

**Hold substitution.** Retain RC3 as a comparison point only. Neither RC3 nor RC4 established safe abstention. An offline report or a passing software test cannot approve an entitlement.

## Pinned comparison

The successor was frozen at e9acd4b72cca5bf1d82b052ba467726c15ffa75b before inspecting Plus 2's new questions. The evaluator freeze was 5c955d61bb0981ad75dec290756ac163156dd411. Plus 2 measured RC3 and the original RC4. The captain separately reproduced those rows and measured the successor. The follow-up was developed after seeing those results. See independent.json and diagnostic.json for full paired rows and raw hit identities, and ../../assurance/PROTOCOL.md for the original criteria.

| Run | Mean recall@3 | Expected first / 524 | MRR@3 | Complete multi / 130 | False hits / 192 |
|---|---:|---:|---:|---:|---:|
| RC3 comparison | 77.42% | 255 | 0.6377 | 64 | 128 |
| RC4 original | 73.41% | 245 | 0.6081 | 43 | 128 |
| Captain successor | 73.41% | 239 | 0.6024 | 43 | 128 |
| Exposed follow-up | 79.52% | 260 | 0.6530 | 75 | 0 |

Expected first counts queries with an expected passage at rank one. The official recall@1 metric gives fractional credit when several passages are required. It was 40.20%, 39.25%, 38.10% and 39.76% respectively. Zero invalid calls in each run. Cases are correlated, and these proportions do not establish field accuracy.

The known RC3 development set had 270 expected first hits for the successor versus 179 for original RC4. This did not transfer. The independent suite included unfamiliar parties, partial rights and conflicts. The successor lost coverage relative to RC3 on 21 questions. It preserved original RC4 coverage but reduced ranking quality. Only 43 of 130 compound requests retrieved all required evidence. Similar names were particularly unsafe. All 96 missing-party questions returned suggestions.

The follow-up adds multiword anchors, blends lexical and candidate ranks, and tries linking rare shared terms. After exposure it gained 2.10 percentage points of recall over RC3, below the required five points, and fractional recall@1 remained lower. No gain is assumed on new domains. Requiring literal names can reject valid paraphrases. Shared words cannot prove a chain of references. The parser and ranker are bounded, English-oriented heuristics. Date and threshold features are ranking hints only.

## Performance

Node 24 on Linux. One warmup then five timed passes, median wall time in milliseconds. Each 716-query pass uses preloaded cases. The separate large query ranks 500 repetitive passages totaling 960,000 bytes.

| Run | 716 questions | Large query | Process high-water RSS after large query, KiB |
|---|---:|---:|---:|
| RC3 | 22.71 | 18.66 | 73,224 |
| Original | 23.62 | 66.55 | 93,604 |
| Successor | 59.85 | 130.96 | 122,408 |
| Follow-up | 75.03 | 131.93 | 125,224 |

Memory is cumulative within one process. These are local measurements, not service targets. Repeated candidate scoring is a performance cost. Profile in a fresh process before scaling.

## Next decision

Prioritize party resolution, conflict preservation and retrieval of all linked conditions. Freeze new evaluation cases with unseen names, languages, products and negative requests before any new comparison. Preserve the 716-question results as historical diagnostics. Keep access isolation and zero invalid hits mandatory. Require at least five points of recall improvement, no aggregate decline in the specified metrics and no family loss beyond the frozen tolerance. Separate authorization, privacy review and human-study approval are still required.
