# QA record

Node 24.22.3. The 20 frozen tests include the complete callback projection check, corrupt corpus controls, hand arithmetic and invalid responses. Four additional tests cover three doubles and invalid reporting. Two CLI checks compare valid output and invalid exit status. The 15 single-source changes listed in mutations.mjs each triggered an assertion in the frozen suite. Zero survivors. The mutation runner requires the expected test count to distinguish assertion failures from startup failures.

The hand calculation has one of two supports at rank two, a single support at rank three, a miss and one valid negative false positive. Recall is (1/2 + 1 + 0)/3. MRR is (1/2 + 1/3 + 0)/3. Negative hits is one.

## Local controls only

| Double | Recall | MRR | Negative hits | Invalid |
|---|---:|---:|---:|---:|
| Gold lookup | 1 | 1 | 0 | 0 |
| Abstain | 0 | 0 | 0 | 0 |
| First non-gold | 0 | 0 | 60 | 0 |

doubles.json gives each family's 30-query breakdown. All nine answerable families follow the aggregate recall and MRR above. Each negative family contributes 30 false positives for the incorrect double. No negatives fired for either other double. These are test controls with offline label access, never model results.

## Minimal reproductions

* Row 0 asks whether Amber may return lamps. Empty output misses the sole support. A single non-gold passage also scores zero with no invalidity.
* Row 270 asks about overseas export. Returning just the first pool identity produces one negative hit. No clause authorizes or denies export.
* On row 0 returning its gold identity twice loses all credit and increments invalidHits once. The hand test isolates partial retrieval with a single joint case and one distractor.

## Post-freeze lead measurement

Lead 8d3574910489d2f63be463bdb4e043c74591d854 reproduced byte-for-byte. See candidate.json for all families and false-positive indices. On 270 answerables recall was 0.8333333333333334 and MRR was 0.7104938271604936. All 30 absent-topic negatives returned hits. All 30 warranty negatives abstained. No invalid calls. Paraphrase recall was zero. Joint recall was 0.5 despite first-rank success on every joint query. Dates had full recall but MRR of 0.41111111111111115.

For each first example, enumerating all 63 nonempty order-preserving passage subsets while retaining every gold found the following minimum subsets with identical trial results. Indices are zero-based. Keep query and k unchanged.

| Row | Passage indices | Failure |
|---|---|---|
| 30 | 0 | Send back for purchase price misses return for refund even alone |
| 62 | 2, 4 | Reversed delivery parties outrank correct direction |
| 240 | 0, 1 | Refund returned, inspection omitted |
| 270 | 3 | A single unrelated passage triggers a hit for overseas export |
