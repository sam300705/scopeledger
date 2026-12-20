# Local research handoff

This candidate extends feature/scopeledger-ai-foundation at 415ca97. Resolve exact commits in the accompanying SHA record. No production deployment. No external data. No launch or publication clearance.

## Recover

Check SHA256SUMS from the extracted package root with `sha256sum -c SHA256SUMS`. Use either the source ZIP or the bundle. The bundle contains the feature branch and its ancestors. Keep it private. Other branch histories are outside this snapshot.

```sh
git clone -b feature/scopeledger-ai-foundation ScopeLedger.bundle study
cd study
git fsck --full
pnpm install --frozen-lockfile
node --test tests/integration.cjs tests/entitlements.test.mjs
pnpm exec tsx --test tests/retrieval-bench.test.ts
pnpm run bench test
pnpm run bench:compare test
pnpm run bench:classify test
node scripts/check-study.mjs
pnpm run build
```

Use Node 24 and pnpm 11.25.0. Installation needs registry access or a populated package cache. Model data comes from the locked package. After installation the study runners use local assets. Keep outputs separate from reference files. Never adjust rules from test failures. An exact comparison failure warrants investigation of model bytes, platform and ranking differences.

Optional rendering requires Pandoc, Chromium and Playwright available to Node via require. Set CHROMIUM_PATH to your browser executable. Run `bash scripts/render-study.sh` and `node --test tests/pilot-browser.cjs`. Review the PDF or editable files offline. No institutional branding or signatures are supplied.

## Evidence and residual risk

- G19 • cdb2a51. Read paper.md alongside bench/results/comparison-test.json. Replay checks predictions, rankings, headline table cells, per-class bars and question numbering. For a six-minute rehearsal spend one minute on the SMS example, two on design, two on results and one on limitations. Ask a fresh reader to reproduce the five class counts without the answer sheet. Human reproduction, oral rehearsal and independent annotation are outstanding. Bibliographic links need final editorial verification.
- G20 • pilot.html. Offline simulation only. Obtain written institutional and agency approval, voluntary consent, retention limits, withdrawal contacts and an approved data handling plan before designing a live study. Use matched time windows. Count invited, opted in, refused, withdrew and completed agencies separately. Report refusal categories only with permission. For each period show quoted / all eligible requests, pending count, median decision minutes among decided requests and paired agency differences. Suppress identifying small groups. Without a denominator or paired follow-up, report insufficient evidence. No participants, signatures, efficacy claims or paid services.
- G21 • Permission-filtered graph and assistant remain gated on core acceptance, G20 and a timed comparison against the source table. Deny hidden nodes and edges before traversal. No activation.
- G22 • Bilingual adjudicators and rights-cleared pairs are unavailable. Require original offsets, number and negation checks, paired label and citation metrics before activation.
- G23 • No measured connector demand or authorized sandbox. Require scoped installation, preview, replay protection and revocation checks before a connector pilot. Forecast probabilities remain unsupported.
- Quantity experiment • 539eb84. SQLite only, never connected to customer balances. A term denotes one reviewed unit type in a project. A single grant plus signed amendments, net consumption and net reservations determine the split. Missing evidence returns null. The host must authenticate the actor and own the clock, ACL and complete event history. Tests exercise token replay and conditional audit rollback. Production use requires event-level reversal links, reviewed conflict resolution, transactional source changes, hosted concurrency tests and UI review.
- G24 • dd2b435 covers document ingestion, baseline publication, local exclusion or unavailable provider then manual review, commercial issuance and recipient decisions through actual routes with local SQLite and substituted identity transport. Rehearse with `node --test tests/integration.cjs`. This is not a live OIDC, D1, billing or email test. The package includes redacted test summaries, checksums and an exact source reference. Separate-machine verification, independent human review and provider checks remain open. The local run used no paid API. Hosting costs are unmeasured.

### Reviewing quantity conflicts

The offline SQLite experiment stores rejected commit attempts for stale revisions, changed idempotency payloads and unknown evidence in the conflict table. Inspect reason, expected and observed revisions, quantity and token against the scoped audit record. Repeated identical failures at the same revision produce one record. Only an authorized reviewer or owner can submit. Previews and denied requests leave no records. Correct the underlying evidence and review a fresh preview before submitting with a new token. This rehearsal has no hosted endpoint or automatic resolution.

### G22 paired rehearsal

Run `pnpm exec tsx experiments/paired-rehearsal.ts` from the repository root. Eight fictional pairs retain their ordered digit sequences (including Devanagari) and the counts of explicit negative markers in this narrow vocabulary. Two require particular attention. “Add 2 pages and include SMS nahi” receives a Likely English hint and is split. “४ pages jodo aur २ reports nahi” contains two quantities and one negation. Review which action the negation modifies. UTF-16 spans refer separately to the original and gloss, including an emoji fixture. Neither matching counts nor the absence of a flag establishes meaning. The glosses have no independent bilingual approval. Keep the output separate from benchmark labels.

### G24 extended checks

Use a fresh clone and the frozen install above, then run the following with Playwright and Chromium available. The worker dry run generates local code used by the emulator.

```sh
export CHROMIUM_PATH=/usr/bin/chromium
pnpm exec wrangler deploy --dry-run --config workers/wrangler.documents.jsonc --outdir "$PWD/outputs/docworker"
node --test tests/integration.cjs tests/entitlements.test.mjs tests/pilot-browser.cjs tests/restore.cjs tests/document-worker.cjs tests/release-config.mjs
```
