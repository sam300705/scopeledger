# Goal 6 • Matched offline benchmark evaluation

The question is whether a structured checklist can reduce wrongful extras relative to a manual spreadsheet without increasing missed work, deferral or effort. This implementation tests the measurement process on **public fictional exercises only**. Both families are excluded from all scored study partitions. No retrieval, model, real participant or commercial experiment ran here.

## Run the offline exercise

Use Node 24, Python 3.10+ and openpyxl 3.1.5 for workbooks. The simulation CLI itself requires only Node. Run from the repository or extracted toolkit root. Protect the source and outputs as coordinator materials because they contain fictional references. Give participants only isolated files. Use separate directories for reference reviewers, spreadsheet returns and checklist returns. No private client records.

```sh
node research/evaluation/tool.mjs simulate
node --test tests/evaluation-*.test.mjs
CHROMIUM_PATH=/usr/bin/chromium node --test tests/evaluation-dashboard.cjs
```

The last command needs Playwright available to Node and Chromium. Repository shortcuts are `pnpm run evaluate:offline simulate` and `pnpm run test:evaluation`. A fresh folder under outputs/evaluation contains dashboard.html, summary.md, report.json, decisions.csv, families.csv and manifest.json. Open dashboard.html locally. The CSVs contain derived outcomes and family contrasts. Original text and individual answer keys stay outside report files. Even derived differences can reveal information on small samples. Only share the public simulation.

### Optional public manual rehearsal

First, follow GOAL-5.md to lock two reference opinions and a separate J adjudication on **all twelve** public cases. Retain that private annotation directory as REFERENCES. Use distinct people for A0 and A1, separate from reference review. Never reuse a reference response as an evaluated answer. Counterbalance releases and record any exposure. The example below assumes a separate working copy for the two evaluated arms. Repeat one assignment at a time with p1–p6 and l1–l6.

```sh
node research/evaluation/sheet.mjs generate p1 outputs/one.xlsx
node research/evaluation/sheet.mjs accept p1 /private/returned.xlsx outputs/returns/A0/p1.json
node research/annotation/tool.mjs issue p1 B
mkdir -p outputs/returns/A1
cp -n /private/checklist-download.json outputs/returns/A1/p1.json
node research/evaluation/tool.mjs rehearse outputs/returns /private/REFERENCES
```

A0 uses slot A and the formatting helpers of Goal 3. Enter decisions manually in blue cells. Cite visible rows as support or oppose. Leave both offsets blank for full text or enter half-open Unicode bounds. Provide canonical UTC text and whole elapsed seconds. Do not enter formulas. The importer regenerates fixed cells and verifies the response. Unlike Goal 3’s revision arithmetic sheet this manual exercise spans multiple obligations and never precomputes a recommendation. Keep original workbooks separately. For a rejected workbook retain its rejection locally and reserve its case JSON with literal null so it counts as invalid, not missing. Never replace an accepted answer. A1 uses slot B of the offline Goal 5 checklist. Save each original JSON once under its assigned case filename. Directory labels and timings cannot authenticate who used a particular workflow.

### Data boundaries

- dataset.mjs defines public-pairs-v1, arm versions and a projection-only adapter hook. A0 and A1 share the same action, original text, offsets, contract, rule, period, unit, demand, visible evidence, T and K. Only assignment identity, slot and version differ. Scoring never pairs by file order. Every submission is checked against the canonical projection. Extra inference fields or differing assignment snapshots stop a run. Invalid responses stay visible in counts and citation safety checks. Missing files remain absent. Reference collection is mandatory for REHEARSAL. SIMULATED uses the separate scripted J key. The two modes share no admission path into a genuine study.
- `node research/evaluation/tool.mjs audit MANIFEST EXCLUSIONS` uses the Goal 4 format, with further exclusions for known case identifiers, source files, requests and evidence strings. This is structural lint only. It checks declared lineages and hashes, not undisclosed paraphrases, identity or consent. Custodians must independently inspect exposure, templates and translated duplicates. All 10/6/8 planned family partitions remain empty. A successful audit still returns admitted false.
- evaluate.mjs accepts exactly mode, version and two arms. Each contains code, version and outputs. Each output contains assignment and response, optionally cost and probability. Use simulatedInput() for a complete example. runAdapter passes a cloned visible packet to an offline callback, never a reference. An optional registry can name a future challenger and explicitly allow a response containing only `{"abstain":true}`. A refusal is distinct from either uncertain label, invalid JSON or a missing output. No model was connected. The internal paired comparison uses A0 and A1 positions, with armOrder recording the actual challenger code.
- tool.mjs generates derived reports, CSV text escaping, checksums, versions, source digests, seed and configuration. Use a clean checkout. SOURCE-COMMIT pins the implementation in portable archives. Hashes support repeatability and cannot prove custody. The simulated score uses scripted Goal 5 A and B mistakes as A0 and A1 fixtures. It does not measure either interface. Tests separately round-trip all 12 workbooks against locked scripted references.

## Measures and limitations

metrics.mjs uses five labels, reference rows and prediction columns. Precision = true positives / predictions, recall = true positives / references and F1 = twice true positives / (predictions + references). Macro F1 averages defined F1 values. A predicted class absent from references contributes zero. Balanced accuracy averages recalls with positive support. Empty denominators are null. Accuracy uses valid labels. Scheduled accuracy uses all scheduled cases. Counts before matching include missing and invalid returns. Decision coverage counts definitive answers over submissions including explicit adapter refusals. Label confusion excludes those refusals. The direct paired comparison uses valid first-pass labels in both arms. Check selection bias and unmatched rates before interpreting differences.

Report pages and pickups separately. A numeric reference with a valid submission is eligible. A proposed split is answered. Explicit refusals defer eligible quantities. For proposed and reference excess p and e, wrongful = max(0,p−e), missed = max(0,e−p). Divide by reference covered and excess respectively within answered and eligible sets. These rates exclude invalid and missing submissions. Deferred reference covered and excess are separate. Correctly covered units sum the smaller of proposed and reference coverage. No unknown becomes zero. Prior deficit is tagged only where supplied separately in the German correction pair. Countability, zero, warranty and absent records are distinct. Excess always requires review.

evidence.mjs counts a citation match on source plus polarity. Micro precision and recall divide matches by proposed and required anchors. F1 uses twice matches over their combined counts. Whole-source spans may inflate overlap. The span metric uses per-source Unicode intersections and unions. A definitive answer against an unknown reference or without overlapping supporting evidence is unsupported. A forged source, incorrect quote or borrowed assignment triggers a safety block even if that row cannot be paired. Known future citations are counted against both cutoffs. These tests cannot establish security against all disclosure.

Temporal error rates compare label and split on relevant tagged controls, plus work treatment on warranty cases. They cannot prove why an error happened. Pair endpoints require exact labels and allocations. Numeric direction uses the sign of the covered change. Other pairs require the correct label transition. Sensitivity uses changing time pairs. No stable controls exist in the public set, so stability remains unavailable. Confidence is ordinal. At each threshold report retained definitive fraction and conditional label error. Only an explicitly supplied probability of label correctness supports binary mean squared Brier loss and ten equal-width confidence-bin absolute calibration error weighted by bin size.

## Paired inference and decision gates

statistics.mjs calculates challenger minus spreadsheet, in percentage points or milliseconds. Sort families, draw whole paired groups with replacement using Mulberry32 seed 4104 for 10,000 draws, preserve duplicates and recompute ratios. Percentiles use linear interpolation at 2.5% and 97.5% of defined draws. Count undefined replicates, omit intervals below two contributing families, and report raw family contrasts and leave-one-out estimates. The public families are too few for reliable inference. Two public families do not count toward a future study’s independent family minimum.

Pass an optional final JSON configuration file to simulate or rehearse, for example

```json
{"seed":4104,"replicates":10000,"hourlyINR":[300,600,1200],"thresholds":{"minFamilies":8,"coverageLossPP":5,"missIncreasePP":5,"effortIncreasePct":10}}
```

Programmatic cost objects require kind (SIMULATED or MEASURED), preparationMs, reviewMs, evidenceMs, adjudicationMs, correctionMs, onboardingMs, directPaise and modelPaise. Enter only observed nonnegative integers or null. Allocate onboarding per case separately. The five workflow phases sum to workflow time. Unknowns propagate. Never pool real and simulated observations. Hypothetical labor sensitivity multiplies total hours including setup by hourly INR, adds direct and model cost and divides by decisions. Client timing alone cannot supply missing workflow costs.

The hypothetical screen can prefer the spreadsheet for equivalent decisions and evidence at lower cost across sensitivity rates. Otherwise examine coverage loss, increased misses, effort and an upper confidence bound below zero on eligible wrongful rate differences with adequate family support. Missing comparisons cannot establish benefit. The actual public decision is always insufficient evidence or safety blocked. No approval is possible. Independent judgments, recoverable demand across permissioned agencies and explicit migration authorization remain outstanding. See GOAL-6-SIMULATED.md and GOALS-7-8-PROMPT.txt.

## Verification record

Implementation f9f7325 follows annotation checkpoint 382cc8c. Node 24.22.3 and pnpm 11.25.0 with existing dependencies passed 20 evaluation tests, 10 annotation tests, 5 protocol tests, 4 baseline tests, 8 reviewer tests, 10 preview/retrieval tests, 3 Chromium workflows and 74 extended tests including integration (134 total, zero failed). The evaluation suite includes the 12-workbook round trip. Goal 3 LibreOffice recalculation, the local document worker dry-run, all three frozen test benchmark commands, G19 check-study verification, TypeScript and production build succeeded. Vinext reported static route classification limitations. No deployment or remote CI outcome is claimed.

Reproduce the other checks with the following repository commands and the prerequisites in GOAL-1.md and GOAL-3.md.

```sh
export CHROMIUM_PATH=/usr/bin/chromium WRANGLER_SEND_METRICS=false
pnpm run reviewer generate
node --test tests/annotation-*.test.mjs tests/benchmark-v2.test.mjs
node --test tests/annotation-browser.cjs tests/evaluation-dashboard.cjs tests/reviewer-browser.cjs
pnpm exec tsx --test tests/reviewer*.test.mjs tests/baseline.test.mjs tests/entitlement-preview.test.ts tests/retrieval-bench.test.ts
pnpm run baseline:simulate --recalculate
pnpm exec wrangler deploy --dry-run --config workers/wrangler.documents.jsonc --outdir "$PWD/outputs/docworker"
node --test tests/integration.cjs tests/entitlements.test.mjs tests/pilot-browser.cjs tests/restore.cjs tests/document-worker.cjs tests/release-config.mjs
pnpm run bench test
pnpm run bench:compare test
pnpm run bench:classify test
node scripts/check-study.mjs
pnpm exec tsc --noEmit
pnpm run build
```
