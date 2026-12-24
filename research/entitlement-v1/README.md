# ScopeLedger · Synthetic resolver preview

**Current status** · [Synthetic RC1 accepted](RC1.md). Run `sh accept.sh` for integrated verification. The earlier independent reports describe the original lead.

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

## Captain preview · second experimental protocol

The original V1 port and contract remain the common baseline. The optional [V2 envelope](v2/index.d.ts) takes a V1 packet and a separate list of dated, scoped, verified clauses. No inferred defaults. See [status](STATUS.md) for policy limits and external review dependencies.

The in-process API in integration/api.mjs offers four functions for synthetic JSON values. The trusted caller supplies access and lazy loaders. Verify inventory provenance and bind identities independently before constructing any structured data.

- evaluate(access, load) dispatches by version and returns a decision and a minimal audit digest. The decision contains authorized quotes. Never log the decision. Audit digests are internal and can link repeated queries.
- compare(access, before, after) compares finding identity and available balance across two complete reviews. Use two independently attested snapshots of the same request. It does not establish causal attribution. It suppresses the delta if either calculation is blocked.
- search(access, load, query) ranks at most ten visible V1 sources by unique exact Unicode word overlap. Ties preserve source ID order. It supplies no mandate or accounting facts.
- checkSuggestion(access, load, candidate) accepts only a V1 citation in a single ref field and returns an unapproved suggestion for human review. It has no mutation port. The text of an instruction is inert. This is a validation boundary, not an LLM integration.

All calls are local. Do not connect to application storage or expose the synthetic access flag to a remote client. In particular, a verified boolean is not an authentication mechanism. V2 aggregate reconstruction scans earlier visible acts for each applicable clause. It is intended for small synthetic fixtures. A changed approval path needs a new review. No implicit carry-forward, contract interpretation or private trial data.

### Reproduce the preview

Use Node 24, Python Playwright with Chromium, TypeScript 5.9.3 and @types/node 22.19.19 as above. Run `sh check.sh` from this directory. It runs the lead tests, strict type checks on the two resolver entry points, browser regression and an exact manifest comparison. The dashboard includes six selectable scenarios. The manifest pins the contract files, example decision fingerprints and generated HTML. Inspect any drift before deliberately updating it. Do not regenerate expected output just to clear a failure.

To include the reviewed independent P1 snapshot, first fetch its branch, confirm ancestry and inspect the code. From the repository root:

```sh
ref=$(mktemp -d)
git archive 87a4cbf8ef304c646fef28edaa13f02de0e1e2d7:research/entitlement-v1/reference-balance | tar -x -C "$ref"
(cd "$ref" && node --test)
REFERENCE_BALANCE="$ref" sh research/entitlement-v1/check.sh
```

This imports executable reference code. Only use verified public snapshots. The comparison is deliberately outside the frozen Plus branches. Report classifications and successful step agreement separately from reason wording. Keep any independent evaluation freezes intact.
