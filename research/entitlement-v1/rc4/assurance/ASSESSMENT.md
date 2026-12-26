# Independent assessment

**Keep RC3 as the comparison baseline. Hold the RC4 substitution.** Neither candidate demonstrated reliable abstention. A retrieved passage is never permission to act.

| Metric | RC3 | RC4 | Change in percentage points |
|---|---:|---:|---:|
| Recall at 1 | 40.20% | 39.25% | −0.95 |
| Recall at 3 | 77.42% | 73.41% | −4.01 |
| Precision at 3 | 31.36% | 28.69% | −2.67 |
| MRR at 3 | 63.77% | 60.81% | −2.96 |
| Complete, all answerable | 73.66% | 69.66% | −4.01 |
| Partial, all answerable | 8.21% | 8.21% | 0 |
| Complete, multiple | 49.23% | 33.08% | −16.15 |
| Partial, multiple | 33.08% | 33.08% | 0 |
| Negative false hits | 66.67% | 66.67% | 0 |
| Invalid calls | 0% | 0% | 0 |

Among 524 answerables, 21 lost coverage and reciprocal rank, 503 tied and none improved. All 21 losses went from full support to abstention. Complete counts fell from 386 to 365, including 64 to 43 of 130 compound files. Both had 43 partial results. All 192 negative hit indicators tied. The five-point gain criterion and both family loss limits failed alongside the aggregate declines.

## Where the ranking changed

* Partial rights fell from 84.38% to 50% recall. All 11 losses ask “How much of …”. In case 7 RC3 ranked the retained quarter and destination second and third. RC4 returned nothing. The question uses “retain” while the evidence uses “keep” and “remainder”.
* Conflict fell from 82.81% to 51.56%. All ten losses ask “Show the grant …”. In case 40 RC3 found both exhibits. RC4 returned nothing. The operative words are “permits” and “bars”.
* The other 21 changed lists concerned amendment precedence. RC4 reduced 85 returned passages to 54 without changing the gold rank. Fixed-slot precision does not reward removing those distractors. The other 674 lists matched exactly.

A post-freeze diagnostic compared first.mjs alone with the final RC4 callback. All 716 ranked lists matched. In first.mjs a recognized action switches off the previous fallback. The recognized retain and grant terms have no matching action in the supporting clauses above. This explains why those requests lose both passages. The final explicit-question filter produced no additional observed change here. These are two repeated wording patterns, not 21 independent mechanisms.

## Shared failure modes and priorities

1. Both returned hits on all 96 missing-party queries and 32 of 96 missing-product queries. Case 527 asks about Oriole West and retrieves Oriole and Oriole East material. Check full entity names and asset spans before ranking. Test exact actors, related affiliates and unknown entities together. Authorization stays upstream.
2. Preserve relevant candidates when action matching fails after entity checks. Evaluate semantic alternatives for retention, permission and denial. Keep opposite-polarity clauses available for conflict searches. Test on a fresh blind suite to avoid optimizing for two phrasings.
3. Neither completed any of 32 three-clause chains. Case 15 requires discovering a violet permit and following that link to the signatory and expiry. Try bounded second-step retrieval within authorized inputs and measure joint coverage.
4. Both achieved 25% paraphrase recall, 50% cross-language recall and zero recall across 12 standalone files. Case 512 links a lost queen to hive replacement. Prioritize independent semantic testing before extrapolating from straightforward identity or near-duplicate cases, where both reached full recall.

All family values and query-level observations are available in the offline report and JSON files. No label corrections were made.
