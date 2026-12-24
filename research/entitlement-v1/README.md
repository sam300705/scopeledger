# ScopeLedger · Synthetic resolver preview

This is the research lead's implementation against the frozen [v1 contract](contracts/README.md). It never connects to the application, takes a commercial action or reads participant material. The review question is whether a single verified scope can cover a request at effective time T given knowledge at K.

## Run locally

Use Node 24. No dependency installation is needed to run the engine or build the standalone demo. From research/entitlement-v1:

```sh
node --test evaluation/*.test.mjs
node dashboard/build.mjs > ScopeLedger.html
```

Open the generated file locally. Select a scenario, then an event. Each displayed excerpt carries its source, revision and UTF-8 offsets. The page contains precomputed results for public examples and makes no requests. Keep it out of both study arms. All examples are inspectable in the HTML, so this is unsuitable for blind testing.

For browser regression use `python -B dashboard/check.py` with Playwright and /usr/bin/chromium. For static checking run `sh typecheck.sh` with TypeScript 5.9.3 on PATH and Node declarations installed. Set TYPE_ROOTS to the directory containing @types packages if outside the checkout.

## What to inspect

| Public fixture | Expected behavior |
|---|---|
| Verified March example | Seven steps. Four available, four covered, two flagged for review at demand six. |
| Missing release mandate | Clarification, no derived amounts. Same decision and digest if the missing record is present only after K. |
| Later knowledge snapshot | Hold effective cutoff fixed, advance K and bind a new complete review. The previously withheld grant becomes visible. |
| Competing mandates | Unresolved priority blocks quantities and preserves adverse proof. |
| Controlling prohibition | Refusal with both evidence sides and no numeric replay. |

The first two cases follow docs/entitlement-v1/B1/CONTRACT-DRAFT.md. The other three exercise visibility and policy variations on those same public examples. The software does not score human correctness.

## Architecture and limits

- integration/resolve.mjs accepts a trusted synthetic access context and a lazy loader. Do not expose this function as an HTTP authorization boundary. The caller authenticates the actor and isolates the inventory first. Only the resolver is a supported entry point.
- integration/intake.mjs checks structured fixture values, source digests and byte spans. Future rows are excluded from the canonical input. It operates on JSON values already parsed in memory. Duplicate JSON keys must be rejected before parsing at any future ingress. Hashes detect drift against a trusted reference. They cannot prove who created a record.
- authority/index.mjs traverses delegation chains and checks verified mandates at the act, validity, caps, co-signers, controlling prohibitions, withdrawal and notice. Fact extraction, priority and identity are synthetic assertions supplied by the fixture. The engine does not interpret arbitrary contract language. Mandate caps bound the acts to which each rule applies. No standalone failed route proves a controlling ban.
- balance/index.mjs consumes only validated, authorized, deduplicated events. Its maps are local to one replay. It does not implement durable append, concurrent spending, expiry carry-forward or cross-unit accounting. A repeated key with changed content blocks output.
- evaluation/ uses deterministic public tests. The seeded property sweep covers 500 variations of the same event pattern, not 500 independent commercial cases. Test success establishes internal consistency only.

## Coordination

The independent assignments are in [DISPATCH.md](DISPATCH.md). Both Plus accounts should start from the contract SHA in STATUS.md. The lead branch is separate so neither account needs the implementation before freezing expectations. Verify each remote SHA, compare paths against the contract, rerun offline and record disagreements before integrating. Any future protocol change must carry a new reviewed version.

To roll back, stop using the generated HTML and check out the frozen contract branch in a separate clean workspace. No application rollback or database migration is involved.
