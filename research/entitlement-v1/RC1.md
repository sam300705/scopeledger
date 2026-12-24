# ScopeLedger synthetic research candidate 1

**Scope.** Local read-only public examples only. The candidate is eligible for independent research review. It does not authorize a production release, automated commercial action, recruitment or data collection.

## Inputs and reproducibility

| Component | Pinned Git commit |
|---|---|
| Shared V1 protocol | c62d3d5b7a8430963e517517c70edaf5ac5bc244 |
| Historical lead evaluated by both accounts | e6d04969fc035a48d634f7ab4ae517445673fe5a |
| P1 reference package | 691eee981fc87423ce52eb7857a43d25517aba85 |
| P2 independent expectation freeze | 46398150807080b0b0e2a0d2afc6ddf8d23bb257 |
| P2 evaluation package | 2888816d19be1dd898dd91865777882c6f98d28d |
| Integrated engine under test | 51720306c150e842faa9e90432b34592574448b0 |

The two imported subtrees match their branches exactly. Original reports in reference-balance and reference-evaluation describe the historical lead. The independent scorer, cases and fixtures did not change after the expectation freeze. The lead team evaluated the revised engine using those assets. This is a post-fix regression run on known expectations, not a fresh blinded evaluation.

From research/entitlement-v1 in a full Git clone, run the following with Node 24, TypeScript 5.9.3 on PATH, Node declarations in TYPE_ROOTS, Python Playwright and /usr/bin/chromium. No application database, web server or credentials are required.

```sh
sh accept.sh
node dashboard/build.mjs > ScopeLedger-RC1.html
sha256sum ScopeLedger-RC1.html
```

Expected dashboard SHA-256 is 00fe20cb0b489b92b7fd2571d3747851c3085ea1a03ebfcb8aef6b27929a44d1. The script verifies the preview and current score against committed JSON. Preserve original evidence if any result differs. Use the old lead checkout for historical comparisons only. Retire any affected candidate and regenerate the preview from a reviewed fix on a fresh branch. No migration is involved.

## Decisions on independent findings

- **Scope-order P0.** A mismatched caller previously received distinguishable version diagnostics. Reject missing, malformed or foreign envelope scope before interpreting versions and before returning schema diagnostics. Check visible row boundaries before reporting competing validation errors. V2 checks the nested packet and scoped clauses. Reject denied access without opening the loader. A trusted caller still has to restrict retrieval before invoking a loader. The engine cannot enforce hosting isolation.
- **Mandate applicability.** A verified caller for the same tenant, client, contract, period and measurement basis can have an inapplicable mandate. If only the project, service, revision or obligation differs on that mandate, clarify without a digest, references, findings or quantities. This does not permit cross-project evidence retrieval. All event and source scopes still require exact matching. An explicit continuity bridge is available only on the separately versioned V2 path.
- **Clarification.** Group unresolved visible acts by actor, action, target and reason. The public March question now identifies both releases and dates. Raw loader exceptions, including internal error types, must not enter diagnostics. Do not compare different demands or protocol versions.
- **Accounting.** Preserved the earlier zero-unit and ambiguous sequence corrections. The P1 historical tool intentionally reproduces the old TIE-1 diagnostic. Current replay checks both permutations before arithmetic. Cross-check classifications and successful steps, not failure label spelling. The independent timeline also reconciles the public trace and blocks incomplete and refused branches.
- **Exploratory exceptions.** Four foreign-tenant row probes remain unavailable instead of clarify, preventing identifier and version disclosure. Repeated identical citations remain BAD_SPAN to prevent counting one reference twice. All five differences are explicit regression expectations. They are excluded from normative counts.

## Evidence boundaries

The V1 harness has 181 normative cases, three public anchors and eight exploratory probes. Aggregate limits, monetary conversion and cross-revision continuity are unsupported in that benchmark. V2 has lead-only tests for limited aggregate and continuity policies. No broader V2 validation or currency conversion is claimed. Synthetic assertions cannot establish real identity, contractual meaning, legal priority or business benefit. Concurrency evidence comes from an in-memory simulation. Any production adapter requires a separate security and authorization review.

## Acceptance record

Fresh local clone of the pinned integrated engine with the acceptance script supplied from the final packaging change. 95 lead, 41 P1 and 18 P2 Node tests passed. Zero failures or skips. Detected 11 of 11 isolated mutations. The 10,125 boundary comparisons and 10,000 seeded histories matched on classification and all successful steps. Strict resolver type checks passed.

The historical P2 results and report reproduced byte for byte. On the candidate, 181/181 normative and 3/3 anchor checks matched. Eight paired properties each completed 640 transformations with zero invalid bases and zero failures. Three of eight exploratory probes matched. The other five differences are retained above. The counts are overlapping test dimensions, not independent observations.

Offline Chromium passed the dashboard at four widths across six scenarios and the historical benchmark report at three widths. The manifest and score comparisons were byte-identical. See evaluation/acceptance.json and evaluation/preview.json.
