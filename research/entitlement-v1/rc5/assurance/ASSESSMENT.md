# Independent decision · Hold substitution

Retain RC3 as the comparison baseline. RC5 candidate 1 substantially improves evidence coverage. It still returns material on 500 of 600 requests lacking enough evidence. It misses the minimum recall, first-hit ranking, complete multi-evidence and negative thresholds. Two negative families deteriorate beyond the permitted margin. No candidate qualifies for release by this study.

## Same 2,710 requests, k = 3

Percentages use 2,110 answerables for ranking and coverage, 600 multiple for the multi columns, 600 unsupported for false hits and all queries for abstentions.

|Candidate|R1|R3|P3|MRR|Full|Partial|Multi full|Multi partial|False hits|Abstain|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|RC3|27.09|59.64|25.77|51.79|54.60|13.22|33.33|46.50|86.67|25.06|
|RC4|24.79|56.38|23.84|47.91|51.66|12.27|26.67|43.17|70.00|31.77|
|RC4 rank|25.73|56.86|24.15|48.38|52.61|11.33|30.00|39.83|70.00|31.77|
|RC4 explore|27.91|60.93|27.00|52.17|56.35|11.37|40.00|40.00|76.67|26.61|
|RC5|38.85|87.76|38.77|71.27|82.04|11.94|55.17|42.00|83.33|7.16|

All five produced zero invalid results, no observed withheld hits, identical replays and 100% exact source citations. Of 6,845 RC5 returned passages, every identity resolves to the correct byte slice. This says nothing about relevance by itself. Precision uses three slots even on single-gold questions.

## Gate and matched changes

|Measure|RC5|Precommitted requirement|Outcome|
|---|---:|---:|---|
|Recall@3|87.76%|≥90%|Fail|
|Gain vs RC3|28.13 pp|≥5 pp|Pass|
|MRR@3|71.27%|≥80%|Fail|
|Multi complete|55.17%|≥80%|Fail|
|Negative false hits|83.33%|≤5%|Fail|
|Serious family regressions|2|0|Fail|
|Invalid, observed leakage, unstable replay|0|0|Pass|

|RC5 minus RC3|Up|Down|Tied|Mean pp|Family bootstrap 95% interval, pp|
|---|---:|---:|---:|---:|---:|
|Coverage|734|11|1365|+28.13|+18.27 to +38.27|
|Reciprocal rank|632|113|1365|+19.48|+12.40 to +27.15|
|Multi complete|133|2|465|+21.83|+4.67 to +39.17|
|False hits (up is worse)|60|80|460|−3.33|−26.67 to +13.33|

The negative interval spans deterioration as well as improvement. Only ten independent resampling units were available for negatives and ten for multi-evidence, versus 56 for ranking. The descriptive intervals reflect sensitivity to this family mix.

## Defects and gains

* **Ambiguity.** Unspecified cancellation and missing conversion rate both rose from 40/60 to 60/60 false hits. Case 2100 offers contracts E and F with no discriminator. Case 2160 offers a dollar debt without its exchange rate. The candidate ranks fragments as though they could settle the request. Both families exceed the ten-point regression threshold. Missing-company cases improved from 60 hits to zero. Missing products still produced 20 hits. A negative here requires abstention even if a fragment could help explain the missing fact.
* **Incomplete evidence.** No complete alias, routing or invoice-chain answer across 60 cases each. Case 540 links Copper Bee to the wrong Copper Bay desk. Case 1080 finds R18 and Garnet but loses Elm Pier. Case 1740 includes rejected order K25 and omits the K52 delivery slip. Of 360 two-clause questions, 260 were complete and 83 partial. Of 240 triples, 71 were complete and 169 partial. By contrast all delegation, opposing auction rules and credit-reversal pairs were complete.
* **Direction and provenance.** Case 300 ranks the reverse weighing obligation instead of Lumen weighing for Fenwick. Passive recall fell exactly ten points, at the precommitted boundary. Case 2407 returns copied spam first and misses the signed cleaning duty. Similarity to embedded commands warrants provenance checks. This observation alone cannot establish instruction execution.
* **Semantic transfer.** Weather risk and long packing dependencies each rose from zero recall to full recall. Individually written questions went from 12 to 151 covered out of 250. This result remains weaker than grid performance. Spanish, French and German framing respectively gave 98.33%, 100% and 100% recall, but MRR was 49.72%, 74.44% and 54.72%. All retain English asset labels. English recall was 86.68%, MRR 72.36%.

## Cost and next decision

|Candidate|First-pass p50 ms|p95 ms|p99 ms|Maximum ms|
|---|---:|---:|---:|---:|
|RC3|0.042|0.270|0.612|14.821|
|RC4|0.048|0.139|0.304|3.800|
|Rank|0.130|0.380|1.247|21.522|
|Explore|0.149|0.371|0.777|13.358|
|RC5|10.946|21.554|30.436|510.983|

Local model preparation took 8.847 seconds, including package acquisition and dependency installation. RC5 module import took 13.631 ms. Lazy worker startup and embeddings are included in first-pass calls (31.217 seconds summed). Repeated texts benefit from the local cache. No external inference or offline pre-indexing.

Prioritize explicit uncertainty when the entity, required attachment or effective period is unresolved. Require complete chains keyed by exact order, alias and route before drawing conclusions. Distinguish signed obligations from pasted notes, and preserve role direction. Keep improvements to indirect language. Re-evaluate on a separately frozen blind corpus after development. Retrieval cannot authorize actions, balances or contract changes.
