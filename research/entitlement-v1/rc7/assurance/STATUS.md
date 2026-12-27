# RC7 Plus 2

Fetched with git fetch --no-tags origin research/sl-rc7-p2. Checked clean status, git rev-parse HEAD HEAD^ and git diff --name-only HEAD^ HEAD. Dispatch 0217958b920eb1fe74969a24bdc1c1bca05589b5 directly above 54d89b215172b4fdb29130c1d67910e20e6c7e55. Reviewed README, contracts, Plus 2 dispatch and RC3 types and ID rule. Node v24.22.3. No partner code access. Precommitted protocol before generating cases.

## Construction and audit

From assurance ran node build.mjs and node audit.mjs > leakage.json. All 2,880 normalized questions distinct and disjoint from RC6. Codex authored the vocabulary, templates and scripts, all cases are generated. 36 topics, 720 scopes, 5,760 source documents. Every scope has exactly eight passages and four requests with identical pool order and equal query byte lengths. Each language has 360 single, 108 double, 72 triple and 180 unsupported. No label metadata goes to ports. RC6 read only for the string overlap assertion.

leakage.json groups by language, frame and evidence size (zero unsupported). Means include query and pool bytes, leading hex digit as integer for first and relevant IDs, and gold passage bytes. Positions are counts. Every frame contains 50% single, 25% linked, 25% unsupported. Rotated English paraphrases across mechanisms before freeze to reduce frame dependence. Spanish and French each reuse a single wording with English service and unit names. All four labels within each scope share first ID and pool. Mean query bytes 110.472 for both single and unsupported. Gold position counts range 166–202 for singles, 97–127 for doubles and 98–116 for triples. IDs are truncated digests. No fixed gold slot. Triple contexts and gold clauses tend to be longer. Clause wording, matched structure and repeated topics remain learnable. This is a controlled contrast study, not independent customer traffic.

### Assigned agent reading

Manually checked all four directions in five pools as Codex, covering every mechanism and language. No human review. In glass etching 2067 the 2066 base cannot support the opposite incomplete adjustment. Zorin owes Doria 44+4. In Spanish sound mastering 2067 Quito lacks a current rate while Xenia grants 32×2. French locker access 2049 gives Beryl 74−7 but Jolan's 81 and 85 conflict without precedence. Mixed stage rehearsal 2050 gives Xenia 37+4−3 while the reverse replacement lacks Annex Z. In Spanish seed banking 2049 Xenia supplies 45×4−10 and Ulric lacks a conversion despite recorded usage. Checked direct net amounts, year and direction, ignored drafts. Rechecked linked wording after frame rotation. Treat synonyms as the only matching service in each scope and period-specific rates as nontransferable. No remaining sample ambiguity beyond intentional negatives.

## Scoring and local freeze

From rc7 run `bash assurance/verify.sh` (Node 24). Verified hashes, byte-identical regeneration, audit regeneration and synthetic tests. No failed independent checks. Perfect baseline passes. Matched empty, top-three, partial, wrong-role, malformed, foreign, duplicate, mutation, failure and unstable responses exercised alongside trace and direct-inspection checks. All boundaries tested including strict family loss and exact noninferiority. Runner compares JSON inputs after calls, so transient changes undone within a call are not observable. Reasons are required on empty final traces. Standalone noncomplete inspection accepts a string array as declared. Integrity is a separate veto. A matched but irrelevant set can be structurally valid and still fail relevance. No access to candidate or development code.

After both freezes export the exact verified source pins separately. Run from assurance in a trusted offline environment with fresh output paths. Generate a probe file once using `node probes.mjs PROBEFILE`. In each of two rounds N=1,2 use fresh Node processes with `node runner.mjs MODULE retrieve OUT/PORT.N.json` for PORT rc3, rc5, rc6 and rc7. Run `node runner.mjs RC7_RETRIEVAL trace OUT/trace.N.json` and `node runner.mjs RC7_EVIDENCE inspect OUT/inspect.N.json PROBEFILE`. Supply absolute paths for modules and replace placeholders. Only Query and, for direct inspection, shortlisted Hit objects reach the functions. All direct tests preserve the entire original pool. Each round includes 2,160 sufficient, 3,168 leave-one-out and 720 unsupported full-pool probes. Run `node report.mjs OUT > OUT/report.json` and retain raw files and hashes. Missing files stop reporting. Independently verify pins and replay before assessment. These live steps, final publication and remote SHA verification are pending Captain's pin and authorization. No live measurements.

## Candidate 1 evaluation completed

Verified clean local freeze c1d3f5c4a497f2d03cce409f3c1825d29ef8c038 and ran bash verify.sh before candidate access. Fetched only the supplied SHA, verified FETCH_HEAD and dispatch ancestry. Candidate tree 24db5a442ac5d95783db0b93b0951649ad2c6760. Integrated evidence tree cda992c44e6ea4424860494d686b1a9630e0997b matches partner commit 58a8cf9d37b197508c1074d4ba237e18695e1677. Recomputed manifest including Node binary. No external RC7 models or runtime packages. RC2 through RC6 and RC7 contracts unchanged. Exported exact Git sources separately from benchmark, used fresh processes, never modified candidate. Linux x64 Node 24.22.3 and Python 3.12.14. RC5 used cached setup-pinned packages, archive integrity check, tokenizer and model digests and a smoke query. All evaluation was offline.

Commands run from assurance after confirming the benchmark freeze:

```bash
git fetch --no-tags origin 3be660726e9ae79e2b45736c39a08b23088c004a
bash replay.sh results
bash composition.sh diagnostic
python3 crosscheck.py > COUNTS.md
bash verify-results.sh
```

Two runs each of four ports (23,040 retrieve calls), 5,760 traces and 12,096 partner probes. Additional diagnostic only, 12,096 composed inspector calls using identical probes. All raw pairs and both inspection implementations agreed on replay. Stored verification, frozen report regeneration and independent arithmetic and provenance checks passed. No execution failures. Candidate failed five gates including all 36 topic recall comparisons. See ASSESSMENT.md for findings and limitations. Only this log was appended among existing files.

### Reproduction from rc7

Run `bash assurance/verify.sh` for the unchanged frozen benchmark tests, then `bash assurance/verify-results.sh` for all stored checks. For a fresh live reproduction use full Git history including both pins and the partner commit. Fetch exact missing commits first. If the RC5 cache is absent, run `bash ../rc5/retrieval/setup.sh` once with writable npm and pip caches and network for acquisition. Keep the same absolute SL5_HOME throughout. Run `LIVE_REPLAY=1 bash assurance/verify-results.sh` to regenerate in new directories and compare all digests. Raw files use frozen query order, with one array per mode and round. Direct probe ordering is generated by probes.mjs. Preserve this holdout as exposed.
