# Plus 2 · local checkpoints

Fetched only the assigned ref with git fetch --no-tags origin research/sl-rc6-p2. Verified git rev-parse HEAD HEAD^ against dispatch 9b3707546d90759868dfd5c0910dca733babd8dd and RC5 6f787480b1444e8fff0fa200f7d3bd9e4c829ee2. Clean start, assurance path absent. Node v24.22.3. Reviewed README, dispatch, RC3 contract and RC5 release gates. No candidate or partner data access. Protocol committed before generation.

## Corpus and scorer

From assurance run `node build.mjs && node audit.mjs`. Passed with 2,880 distinct normalized questions, 36 families, 2,160 answerable (1,440 single, 576 two-source and 144 three-source), 720 unsupported. 720 reversal pairs. 15,264 distinct source records in 2,160 scopes, seven passages per query. Every case exercised against perfect, empty, shuffled, duplicate, bad offset, foreign, unknown and contract-breaking doubles. No failed checks.

Codex composed the topics, grammar, labels and code independently. All examples are deterministic synthetic expansions. No human labels. English activity and measure tokens persist in French and Spanish. Frames, names and related cases repeat. Template cues may remain. No comparison to older private data. Leakage checks cover schema, opaque identifiers, scope membership, uniform passage count and separation of label files from runner input. This is a trusted offline evaluation, not a security sandbox.

## Local freeze readiness

Protocol 51811e4, corpus checkpoint 7fa8b12. From rc6 run `bash assurance/verify.sh` on Node 24.22.3. SHA256SUMS checks the protocol, generation, inputs, sources, labels, runner, scoring, reporting and verification code. Byte-identical regeneration, audit, synthetic runner, perfect and empty reports, mismatch veto, interval and exact threshold tests passed. No outstanding independent test failures. Keep this commit private pending Captain's freeze.

Unrun pending pin: executable tree, dependency and model verification, two fresh runs per port, real output provenance, scope and replay checks, paired metrics, uncertainty, family regressions, abstentions, release gates and ASSESSMENT.md. No candidate decision. RC5 stays on hold.

After pin verification, from assurance run `node runner.mjs PORT_PATH results/PORT.N.json` with each absolute frozen entry point and a fresh output directory (PORT = rc3, rc5, rc6 and N = 1, 2). Then run `node report.mjs results > results/report.json` and `sha256sum results/*.json > results/SHA256SUMS`. Preserve raw results and add live reproduction checks separately from frozen checks. Do not modify frozen inputs or scoring.

## Candidate 1 independent evaluation

Reverified clean benchmark HEAD 1309a2b36a9d79f1367594fdb65ebf32ac2b5ef8 and bash verify.sh before fetching the supplied pin. No candidate changes, benchmark edits or exclusions. Commands from assurance unless indicated.

```sh
git fetch --no-tags origin 951405045f0d46ccf28b0c87db0e108b776789b3
npm_config_cache=/workspace/scratch/npm PIP_CACHE_DIR=/workspace/scratch/pip bash ../../rc5/retrieval/setup.sh
bash replay.sh results
bash verify-results.sh
```

Initial npm default cache was unwritable. Retried acquisition with workspace caches. RC5 archive integrity and embedded tokenizer and quantized model digest checks passed. Linux x64, Node v24.22.3, Python 3.12.14 and setup-pinned wheels. Recomputed RC6 release manifest including Node binary and all listed files, verified evidence tree f7cb8a720214dff8ebbc3070dd9564ffdd232570 against e3c383c05fe5e9947754cc99bdf8148fc7112441. No external RC6 models or packages. Verified RC2 through RC5 unchanged. Used git archive and fresh processes with no network inference. Public RC5 smoke passed.

Diagnostic export initially failed from a nested working directory. Repeated from Git root. Separate reasons.mjs check against unmodified prepare reproduced every RC6 hit list. See verify-results.sh for exact reproduction. Diagnostic counts do not enter scoring.

All six runs completed, 17,280 queries processed. Stored checksums, byte comparisons, frozen report regeneration and independent Python cross-check passed. RC6 passes one of six decision gates. Hold. See ASSESSMENT.md. No changes to frozen files except this append-only status log.
