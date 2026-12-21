# Goal 2 • Offline reviewer agreement

Private coordinator toolkit for Goal 1 at f779a98. Scoring implementation 166fa95. **No independent human results.** The downloadable sample is SIMULATED. Keep the entire distribution private during any exercise. It contains fictional references in source and example outputs. Give reviewers only their assigned HTML, one at a time. Never give a reviewer this ZIP.

## Run locally

Unzip the coordinator distribution in a fresh private folder. Use Node 24. No installation or network connection is needed in the ZIP. Run from its root.

```sh
node --test tests/reviewer.test.mjs tests/reviewer-score.test.mjs
node research/reviewer/simulate.mjs
```

The rehearsal creates a new outputs/SIMULATED-* directory, generates packets, collects scripted responses in reverse order and prints the evaluation folder. The supplied SIMULATED folder contains the same four reports. Keep simulations separate from submissions.

For a separately authorized study use a new directory and follow the Goal 1 coordinator instructions in docs/research-v2/GOAL-1.md. Use the commands below, substituting private paths. Repeat collection for each assigned packet. Score only after locking both first passes.

```sh
node research/reviewer/tool.mjs generate
node research/reviewer/tool.mjs collect A /private/first.json
node research/reviewer/tool.mjs collect B /private/second.json
node research/reviewer/tool.mjs score
node research/reviewer/tool.mjs score /private/study/responses
```

In a repository checkout use `pnpm run reviewer` in place of `node research/reviewer/tool.mjs` and `pnpm exec tsx research/reviewer/simulate.mjs` for rehearsal. Build the portable ZIP with `node scripts/package-reviewer.mjs` after installing repository dependencies. This requires zip on PATH. The packager compiles the allowlisted TypeScript modules, tests the portable copy and includes only freshly simulated reports.

## Input and output contract

The default input is outputs/reviewer/responses. Each role directory A or B contains one collected <id>.json per assignment. Use a private local directory, keep originals backed up, and avoid concurrent writes while scoring. The scorer regenerates schedule() for each role, checks identity and version and reapplies the exact Goal 1 validator including visible citations. Each role's ID resolves to the shared unique scenario name. Release position and cross-role ID equality are irrelevant.

Invalid files appear by role and one-based sorted filename position without echoing their contents. Duplicate valid claims exclude that assignment. An invalid claim cannot replace a valid original. Exit code 2 means a report exists with validation issues. Investigate before analysis. Missing means no usable response, including exclusions. Missing alone allows a partial report. A missing input root fails. The scorer leaves submissions untouched. Labels and packet hashes cannot authenticate independence, identify humans or detect identical assignments reused across studies. Ordinary scores carry UNVERIFIED even when all checks pass.

Each run creates a new private outputs/reviewer/coordinator/evaluation-* folder.

- summary.md contains matrices, counts, rates, review flags and validation issues.
- evaluation.json retains complete valid first responses, family, cutoffs, fictional key, numeric differences and flags. Unknown quantities remain null. Flags distinguish missingness, differences in judgment, work, reason, evidence and assumptions.
- adjudication.csv is blank for every case to avoid revealing where disagreement occurred. Use family and both UTC cutoffs to match the same visible Goal 1 evidence. Obtain an independent third decision with cited anchors, rationale and date. Keep unknown quantities blank. Preserve UTC strings as text.
- reconciliation.json holds both first passes without the key. After independent review lock the sheet and record the decision in resolution in a separate working copy. Preserve originals and never replace A or B. Keep source files, reports and resolutions outside Git.

## Scoring definitions

All rates display numerator, denominator and 100 times their ratio. Undefined statistics use JSON null and display unavailable. Counts may be zero. Twelve decisions span nine project groups. The four Brochure views are linked by family and both cutoffs. Treat comparisons as descriptive. No independence, significance, reliability threshold or commercial benefit is established.

For valid pairs only, matrix rows are A and columns B. Calculate separately for completeness (complete, incomplete, uncertain) and decision (split, unknown). With n pairs, d diagonal counts summed and S the sum of matching row-total times column-total products, observed agreement is d/n, expected chance agreement S/n² and Cohen’s κ = (nd − S)/(n² − S). Zero pairs or zero denominator makes κ undefined, including identical constant classifications. In the SIMULATED decision matrix [[5,0],[1,6]], d=11, S=72, agreement is 91.67% and κ=60/72. Only A abstains once. Exact split requires both quantities equal among jointly numeric pairs (1/5 here). Cited anchors use unordered set equality among valid pairs. Agreement can coexist with shared errors.

Submission coverage uses all assigned cases. Decision coverage and abstention use each reviewer's valid responses. Confidence, completeness and reason counts include deliberate unknowns. High-confidence unsupported splits are counted separately. Median elapsed milliseconds uses all valid responses including unknowns and averages the middle two for even counts. Browser pauses, clock behavior and self-reporting limit interpretation.

Fictional comparisons are per reviewer and exclude missing or invalid responses. On unknown references, report unsupported splits and correct abstentions over all valid responses to those cases. On numeric references, eligible includes deliberate abstentions and answered includes splits only. Numeric coverage is answered/eligible. Exact counts are shown over each denominator. Over and under case rates use answered cases. For proposed excess p and reference excess e, wrongful units = max(0,p−e), missed units = max(0,e−p). The validator bounds p by demand. For example a 2/1 reference and 0/3 proposal differ by two wrongful units. A 3/0 proposal misses one. Divide wrongful totals by reference covered units for answered and eligible cases separately. Divide missed totals by answered reference excess. Fully covered cases marked extra use answered cases with e=0, absent in this set. Abstention on a numeric case defers e units separately and never invents a recommendation.

March assumes completed batches were accepted and the register was complete. Flag differences for review. These examples cannot establish wrongful billing, actual loss or legal entitlement. No invoice, migration, public release or customer history is authorized.

## Verification

On Node 24.22.3, pnpm run test:reviewer passed eight tests. After pnpm run reviewer generate the offline reviewer browser test passed. The combined entitlement preview and retrieval tests passed ten checks. The local worker dry-run and 74 extended checks in OFFLINE-HISTORY.md passed. pnpm exec tsc --noEmit and pnpm run build succeeded. Vinext reported static route classification limits. The simulated rehearsal tests counterbalanced matching, immutable inputs, duplicate and stale cases, abstention, opposing and constant labels, missing data, numerical comparisons and blinded export. No human gate has been satisfied. Continue only under GOAL-3-PROMPT.txt.
