# SIMULATED • Public comparison results

Local computations with scripted references only. Twelve decisions, six paired transitions, two exposed training families, zero independently admitted families. The four March structured checks and 16 synthetic reasoning probes are outside these denominators.

|Arm|Raw correct / emitted|Correct / submitted|Refused|Macro F1|Exact numeric / eligible|Both endpoints correct / complete pairs|
|---|---|---|---:|---:|---|---|
|A3 frozen|3/12|1/2|10|33.33%|0/8|0/1|
|A9 retrieval only|4/12|1/2|10|33.33%|0/8|0/1|
|A10 reasoning only|8/8|8/8|4|100%|5/8|3/3|
|A11 combined|12/12|12/12|0|100%|8/8|6/6|

Every arm received all 12 assignments. Zero invalid or missing outputs. Formal refusals have no label in the reasoning arms. The old classifier can have a raw suggestion even on refusal. Uncertainty labels count as answers. A11 produced nine definitive labels, two insufficient-evidence labels and one ambiguity. Macro F1 omits classes with neither predictions nor references in the accepted set. An absent class predicted in error contributes zero. See JSON for full matrices, class denominators, per-family scores, confusion and matched contrasts.

## Retrieval and applicability

|Family|First fusion top 1|Expanded top 1|First top 3|Expanded top 3|
|---|---|---|---|---|
|Museum|6/6 of 16|6/6 of 16|12/15 of 16|15/18 of 16|
|Localization|6/6 of 15|6/6 of 15|13/17 of 15|15/17 of 15|

Cells show hits / actual returns and the total expected anchors. Precision divides by returns, recall by expected anchors. JSON also includes lexical and semantic breakdowns. Expanded retrieval gained three museum and two localization hits at three. The explicit exclusion changed from a raw insufficient result to out of scope. The recovered French register changed from insufficient to ambiguous, still incorrect. Neither numeric suggestion was submitted. The wrong track transfer remained.

A10 withheld three pickup answers because the cancellation was absent and the verified repair because its governing clause was absent. A11 recovered all four. The effective rider and recorded release changed allocations at the correct cutoffs. The signed German correction reduced the prior deficit from one to zero. Equally ranked invoice provisions produced ambiguity. All A11 numeric splits matched, yet signed evidence recall was only 26/31 and precision 26/28. Two side differences concern the French schedule on a missing history and German usage after correction. Three additional scripted anchors were omitted, including the other-track counterexample. All 28 emitted quotes were exact. Zero detected fabricated or unauthorized citations. This does not certify legal correctness.

## Unit accounting

A3 and A9 deferred eight covered and two excess pickups, and two covered and six excess pages. A10 deferred seven covered and one excess pickup. Its answered pickup and all four page splits matched. A11 deferred none. Wrongful and missed counts on answered cases were zero wherever numeric splits existed. For A11 the corresponding rates are 0/8 and 0/2 pickups, 0/2 and 0/6 pages. For entirely deferred arms conditional harm rates are unavailable. Zero unconditional recommendations cannot establish safety. The measure is extra units proposed for review, never money.

Family-level scheduled correct differences for A11 minus A3 were +5/6 museum and +6/6 localization. A10 gained +1/6 and +6/6. A9 gained zero in either. Seed 4104 with 10,000 whole-family draws preserves both arms and all linked decisions. JSON reports descriptive ranges only. With two exposed families and one per unit, inferential intervals are unavailable.

One run spent 450 ms on startup. Per-family stage sums in milliseconds for museum / localization were 633/763 (A3), 621/811 (A9), 641/765 (A10) and 621/807 (A11). Each isolated arm includes indexing once. Running both queries costs both retrieval stages. No participant time, cost saving, commercial advantage or deployment readiness was established. Keep manual review and all three external gates open.
