# SIMULATED — NOT INDEPENDENT HUMAN EVIDENCE

**Decision — INSUFFICIENT_EVIDENCE.** Twelve public decisions from two training families, six linked pairs, zero independent study families. Both scripts supplied 12 valid outputs. No missing, invalid, fabricated or unauthorized citations were observed in this main rehearsal. Negative tests separately trigger safety blocks.

|Measure|A0 spreadsheet fixture|A1 checklist fixture|
|---|---:|---:|
|Label accuracy|11/12|8/12|
|Macro F1|93.14%|72.19%|
|Both variants correct|4/6|2/6|
|Signed evidence F1|60/62|52/59|
|Temporal direction|5/5|1/5|
|Pickup exact answered|2/4|2/4|
|Wrongful pickups / covered|2/8|1/8|
|Missed pickups / excess|0/2|1/2|
|Page exact answered|4/4|3/4|
|Wrongful pages / covered|0/2|1/2|
|Unsupported page allocations|0|1|

Both scripts answered every eligible numeric decision. A1 ignored a missing register on l1 and missed the corrected capacity on l6. In the museum case p1 neither first pass matched the adjudicated split. The A1 script proposed fewer wrongful pickups and missed more actual reference excess. The provisional margin screen therefore returns REVISE_WORKFLOW. This reflects designed differences in scripted responses. No reviewer speed, savings or superiority was measured.

With seed 4104 and 10,000 paired family draws, the illustrative label accuracy difference was −25 percentage points. The percentile range was −33.33 to −16.67 points. The same two groups recur throughout the draws. These endpoints provide no evidence of generalization or significance. Per-unit intervals are withheld because each unit occurs in only one family. Eligible wrongful rates were undefined in 2,490 pickup draws and 2,446 page draws. There were no stability controls or probability predictions, so stability, Brier score and calibration error remain unavailable.

Run `node research/evaluation/tool.mjs simulate` for the machine-readable report, dashboard, CSV files and manifest. Do not use these outcomes to tune a model or to infer legal entitlement.
