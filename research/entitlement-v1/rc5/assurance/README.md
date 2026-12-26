# RC5 independent evidence review

**Hold substitution.** Read ASSESSMENT.md for the decision, PROTOCOL.md for the fixed criteria and LIMITATIONS.md for scope. Download report.html and open it offline. The top table stays global. Select any later candidate to compare with RC3. Change reflects gold coverage for positives and abstention for negatives. Filter by family, language, required depth, change or outcome. Search by question or #index. Expand any case for the original source, highlight, identity and both ranks.

## Verify

Use Node 24, Bash and GNU coreutils. From research/entitlement-v1/rc5 run

    bash assurance/verify.sh

This is offline. It regenerates the benchmark in a temporary directory, audits all labels and spans, runs frozen tests and mutation checks, verifies recorded measurements by independently resolving every citation and rescoring saved lists, and rebuilds the HTML in memory. Successful verification means reproducible evidence. The candidate can still fail the gate.

For actual inference replay first ensure the designated Git object is available. From the same directory run

    git fetch origin research/sl-rc5-lead
    bash assurance/prepare.sh --install
    LIVE_REPLAY=1 BROWSER_CHECK=1 bash assurance/verify.sh

Preparation requires Linux x64, Python 3.12 with pip, npm, OpenSSL, tar, Git and one-time registry access. The pinned setup verifies the model archive and tokenizer/ONNX files. It runs only inside ignored assurance/.lab. No model weights or virtual environments in Git. Omit BROWSER_CHECK if Playwright and Chromium are unavailable. CHROME overrides /usr/bin/chromium. Once prepared, replay is offline. It compares full score and paired JSON bytes. Timing samples remain immutable. The first measurement used node run.mjs record inside assurance after projection checks and model smoke tests. Exclusive creation prevents overwriting it.

## Integration and pins

* Common base 2eaa9c4893111758b395d91c96e44a6f5b46fd3b for rc3/retrieval/index.mjs, rc4/retrieve.mjs, rc4/captain/rank.mjs and rc4/captain/explore.mjs.
* RC5 candidate 1 is 4d5f49319b569b01f8123e51ebc3a9f71e667cfa, the commit introducing rc5/retrieval/CANDIDATE.md. Entry rc5/retrieval/index.mjs. No floating ref is evaluated.
* Blind benchmark freeze 0f9318b564cb02cc016ebdb22c01ccbab28a2d8e. Import evaluate or detailed from ./assurance/index.mjs. Pass a synchronous RC3 retrieve callback after preparing any required offline model. See schema.d.ts. For a new diagnostic use observe from observe.mjs then compare from paired.mjs with the saved RC3 score, new score, replay stability and separately verified isolation flag. Store any future diagnostic in a different version.

## Files

SHA256SUMS freezes the original measurement inputs and scoring tools. RESULTS.sha256 covers the five candidate outputs, paired comparisons, timing logs and report. Patterns use three phrases per row, tildes separate alternatives or clauses. Each authored memo line has one fact and two individual questions. cases.jsonl contains the realized files with gold tuples. counts.json includes tag overlaps. Row numbers are zero-based across files.

For each name in rc3, rc4, rank, explore and rc5, raw/NAME.json has sha, path, stable and score with the detailed schema. raw/NAME.time.json has importMs, sorted statistics and ordered ms samples. raw/NAME.paired.json includes gate failures, changes with family-bootstrap intervals and per-case deltas against RC3. Positive falseHit values mean new false positives. Null marks inapplicable fields. No access decisions or operations are authorized by these files.
