# Goal 1 • Independent review rehearsal

[Download the coordinator distribution ZIP](Goal-1-Packets.zip) or generate the same 24 self-contained forms locally. The ZIP has two sets of 12 HTML files and an ordered filename list. It excludes the answer key and responses. **Only give a reviewer one assigned HTML file at a time.** Giving them the archive, source or key exposes later evidence or answers.

## Coordinator instructions

1. Use a clean, private checkout with Node 22.13+ and the repository's pnpm version. Run `pnpm install --frozen-lockfile` if needed and `pnpm run reviewer generate`. This writes under ignored `outputs/reviewer/`. Keep one checkout per study. Generate in a new clean directory for a new version so stale files cannot be distributed.
2. Keep `coordinator/key.json` private. It contains release sequence, opaque filename, version, scenario, proposed split and rationale. The fictional reference depends on assumptions about completed batches. Reviewers can legitimately challenge those assumptions. Never use the key to populate responses.
3. Assign A and B independently. Use the release order in the key or ZIP. Give only the indicated file from `packets/A/` or `packets/B/`. Each is independent and has no external dependencies. Deliver March cutoffs chronologically with two unrelated tasks between them. Other tasks are counterbalanced. Collect and lock a response before the next release. Do not give feedback between cases. Ask reviewers to close the file before proceeding and avoid sharing responses. Prior-case memory can still bias results. This public synthetic set is unsuitable for a concealed final benchmark.
4. Reviewers open the HTML in a browser with JavaScript enabled. Read both dates at midnight UTC, select evidence, judge completeness, distinguish warranty work, then choose a split or unknown. Select a structured reason and confidence. There is no free-text field for customer data. Finalize to download JSON. If necessary, download the identical response again. The form locks in that page only. Closing before export discards input.
5. Collect privately outside the repository and run `pnpm run reviewer collect A /absolute/path/to/response.json` (or B). The command regenerates the assigned packet, verifies identity, visible references, version and answer shape, and creates `outputs/reviewer/responses/A/<id>.json` exclusively. It rejects duplicate imports even across processes using that same local directory. Rejected files do not overwrite earlier submissions. Back up accepted responses privately. Do not commit, publish or email real submissions without permission.

## Cases and controls

The [earlier report](OFFLINE-HISTORY.md) covers the four March cases. The generator reads only visible rows from the validated test fixture and projects approved fields. No review flags, hidden event counts, names of withheld amendments or answers enter the form. In the eight additional scenarios the reviewer encounters duplicate batch identity, missing grant, unsupported reversal, incompatible amendments, incompatible units, warranty work alongside extra rounds, a missing interval and an undefined acceptance trigger.

The split fields are nonnegative integers summing to demand. Unknown requires null quantities. Unknown due to missing records cannot claim a complete record. A complete record may still have conflicting terms. Confidence concerns the decision, including a decision to abstain. The form records wall-clock UTC and elapsed milliseconds since opening, including pauses. These are self-reported client signals, not independently authenticated timings.

The common validator in `research/reviewer/response.mjs` runs at export and collection. IDs identify the assignment. The version hashes the visible payload and schema marker. Change the marker for incompatible response semantics. Neither a digest nor the A/B label authenticates a person. The collector validates structure, not correctness. An authorized coordinator must control the distribution, identity, consent, collection directory and retention policy. No network, app database or production access is required. Data intentionally entered outside the form is untrusted.

## Local verification

At implementation commit 181472c, run the following from repository root.

```sh
pnpm run reviewer generate
pnpm run test:reviewer
CHROMIUM_PATH=/usr/bin/chromium node --test tests/reviewer-browser.cjs
pnpm exec tsx --test tests/entitlement-preview.test.ts tests/retrieval-bench.test.ts
pnpm exec tsc --noEmit
pnpm run build
```

The browser check requires Playwright available to Node and Chromium. It loads the generated markup offline and exercises both roles at mobile width. The CI workflow runs the four non-browser toolkit tests. Local results were four toolkit tests, one browser test, seven preview tests, three retrieval tests and 74 extended tests including the 66 integration tests. All passed. TypeScript and the production build passed. See [offline verification](OFFLINE-HISTORY.md) for worker dry-run and extended commands. No human judgments were collected.

## Limits and next step

All three persistence gates remain open. Independent human agreement on completeness, permissioned evidence of countable contractual demand and explicit migration approval are still required. Real balances remain unknown. No product routes, migration, production behavior or payment logic changed. Continue with [Goal 2](GOAL-2-PROMPT.txt).
