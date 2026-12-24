# Measurement ledger

Historical RC1 engine only. Node 24.22.3. Unique JSON calls checked by audit.mjs. Counts below preserve all initial outcomes including the known duplicate-source fixture. No existing RC1 V1 rows are counted.

| Family | Total | Normative matched / run | Exploratory matched / run |
|---|---:|---:|---:|
| Aggregate |48|47/47|1/1|
| Approval |38|34/34|4/4|
| Survival |50|44/46|4/4|
| Continuity |42|36/39|2/3|
| Priority |43|26/26|14/17|
| Time |50|44/44|4/6|
| Evidence |50|50/50|0/0|
| Access |40|35/35|5/5|
| Mixed |30|30/30|0/0|
| Total |391|346/351|34/40|

0/0 denotes no cases. Raw normative P0/P1/P2 counts 1/4/0. Exploratory 3/3/0. Overlapping normative flags include one unexpected permission with blocked quantities, one unexpected clarification and three unavailable dispositions. Exploratory flags include three unexpected reviews with quantities and three unexpected clarifications. Both strata had zero unexpected refusals, wrong amounts on agreed reviews, invalid returned evidence, wrong historical context flags, hidden-output differences, unauthorized loads, diagnostic disclosures, runtime errors, unstable output or mutation flags. The two exploratory time disagreements are disposition differences. See INDEPENDENT-REVIEW.md for adjudication.

## Evaluator controls
33 attempted, 33 detected on the intended flag, zero survivors. Three additional clean, uniqueness and generator controls passed. Stubs inject particular outputs and do not model an entire competing engine. The evaluator can detect more than one error per stub. Prior to freeze the audit eliminated three duplicate calls. It did not detect a duplicate source within a deliberately mixed corpus. See correction.json for the separate repair.

16 properties, each 1250/1250, 20000 passes, zero failures and zero invalid pairs. Seed 4302301. See properties.mjs and EVALUATION-V2.md for preconditions. No failed pair indices to minimize. Positive reviewer observations cannot be inferred.

Offline headless system Chromium via Python Playwright loaded report.html content with networking disabled. At 320, 768 and 1440 px tested search, keyboard focus order, all filter counts, horizontal fit, expandable reproducibility text, absence of page errors and network requests. No live deployment or screen reader claim.
