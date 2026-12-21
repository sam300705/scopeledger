# Goal 5 • Independent annotation rehearsal

This offline exercise operationalizes the Goal 4 protocol for two public families. Both are permanently excluded from scored studies. The combined instructions at 50170fa supersede the earlier stop after Goal 5. The Goal 3 report is named Goal-3-SIMULATED.md with mixed case in Git.

## Coordinator workflow

Use Node 24 in a fresh private checkout or the extracted toolkit root. No package install is required for the annotation CLI. Use only fictional inputs. The source, simulation and coordinator directory reveal other decisions. **Give a reviewer only one issued HTML file.** Give different people A, B and J, keep variants apart and lock responses before releasing new evidence. Do not reveal prior decisions or the release schedule. Split across sessions and counterbalance order to reduce memory effects. Public examples cannot support blind confirmation.

```sh
node research/annotation/tool.mjs issue p1 A
node research/annotation/tool.mjs collect p1 A /private/return-a.json
node research/annotation/tool.mjs issue p1 B
node research/annotation/tool.mjs collect p1 B /private/return-b.json
node research/annotation/tool.mjs summary
node research/annotation/tool.mjs issue p1 J
node research/annotation/tool.mjs collect p1 J /private/resolution.json
node research/annotation/tool.mjs verify p1 J
```

Repeat individually for p1–p6 and l1–l6. The museum changes knowledge of a cancellation, effectiveness of a rider and the track needing repair. Localization changes history availability, visibility of a conflicting schedule and effectiveness of a duplicate correction. Cancelled invoice work is outside the positive German request. A pre-existing deficit never increases demand.

Open a single file offline with JavaScript enabled. Judge the identified action on the visible request. T limits effective facts and K limits records known, inclusively in UTC. Select supporting and opposing text where available. Cite exact source characters including punctuation and spacing. Positions count Unicode code points from zero up to but excluding the end. Use affirmative coverage for IN_SCOPE, exclusion or exhaustion for OUT_OF_SCOPE, mixed coverage for PARTIALLY_IN_SCOPE, conflicting interpretations for AMBIGUOUS and missing facts for INSUFFICIENT_EVIDENCE. Keep defect treatment separate. Ask a specific question on either uncertain label. Leave quantities blank for unknown or non-countable actions. Confirm and save the downloaded JSON before closing. No automatic charge follows.

## Custody and analysis

In research/annotation, schema.mjs projects the Goal 4 practice.json and localization.json through design.mjs. The versioned packet fixes request and action offsets, scope and counting context. form.mjs embeds only the assignment and validator for each first pass. J receives both validated opinions, can disagree with either or both, and must cite evidence and justify a decision. store.mjs exclusively creates records under ignored outputs/annotation. Original JSON text, collection metadata and SHA-256 checksums remain separate from J's conclusion. Verification revalidates originals and both parent hashes. Keep receipts and backups separately. Never commit returns. For a corrected response use `node research/annotation/tool.mjs addendum p1 A /private/correction.json 2`. Consecutive sidecar revisions link to the prior hash and preserve the submission schema's first-pass payload. They never supersede first-pass metrics or modify a finalized decision. Use a new study folder for a fresh adjudication.

The coordinator controls local filesystem access, custody and consent. Hashes detect accidental changes. Anyone with write access can replace files and recompute hashes. Slots do not authenticate people. Files are not encrypted. Do not share a writable directory, reuse a study directory, import private text or rely on client timing as independently measured.

agreement.mjs reuses Goal 2 categorical statistics. Matrix rows are A, columns B. Agreement is diagonal count divided by paired valid count. Kappa adjusts for chance from marginal frequencies. Abstention agreement compares uncertain versus definitive, with each one-sided count shown. Exact splits require both numeric. Exact citations match source, side and offsets as unordered sets. Span IoU divides intersecting code points by union for each anchor, pooling counts across anchors and cases, also separately by side. Empty denominators are null. Missing and corrupt records are counted separately. J never enters the calculation.

## Reproduction

```sh
node --test tests/annotation-*.test.mjs
node research/annotation/tool.mjs simulate
CHROMIUM_PATH=/usr/bin/chromium node --test tests/annotation-browser.cjs
```

The browser test requires Playwright and Chromium. Simulation runs in a fresh SIMULATED directory, not the live first-pass directory. See GOAL-5-SIMULATED.md for the observed rehearsal. Independent review, permissioned demand with recoverable histories and migration authorization remain open. Goal 6 uses the public cases solely to exercise the scoring pipeline.

Verification on Node 24.22.3 passed ten annotation tests and one offline Chromium A/B/J test. Prior checks passed five design, four baseline, eight reviewer, one reviewer browser, ten preview/retrieval and 74 extended tests, plus local LibreOffice recalculation and G19 replay.
