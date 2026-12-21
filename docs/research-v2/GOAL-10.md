# Goal 10 • Local evidence-backed decisions

**SIMULATED references. Public exercises only.** Local retrieval, classification and accounting ran on 12 known decisions in two families. Neither family is independent study evidence. No model training, admissions, external inference, financial operation or product changes. Manual review remains mandatory.

## What a reviewer sees

“Record two new pickups.” At June 6 effective time, with records known June 7, the signed schedule allows six. Four accepted pickups and one booking leave one available. The pending delivery is excluded. One pickup is covered and one needs additional review. At the same effective time with knowledge advanced to June 8, a documented cancellation effective June 5 releases that booking. Two pickups are covered. This is a reconstruction using later knowledge, not evidence that an earlier reviewer saw the cancellation.

For the separate repair request, the clause covers verified faults. Verification of clipping on track 12 cannot establish a fault on track 13. The combined candidate asks for verification and leaves quantities null. The original classifier transferred coverage to track 13 even though its citation text was exact.

## Method

Start 7a9c561. Protocol and source inventory 0b0eb7c, structured diagnostic 66cc178, frozen rules and controls 32c3208, comparison software 3ef4c34. See research/reasoning. Run from a checkout with the locked dependencies, Node 24.22.3 and pnpm 11.25.0.

```sh
sha256sum -c research/reasoning/FROZEN
sha256sum -c research/reasoning/RULES
pnpm run reasoning:march
pnpm run reasoning:compare
pnpm run test:reasoning
```

The comparison prints a fresh outputs/SIMULATED-reasoning-* directory. report.json and manifest.json reproduced byte for byte in two runs. timing.json varies. The March CLI separately reproduced identical JSON. For exact comparisons use `pnpm exec tsx research/reasoning/march.ts` redirected to a fresh file. Compare the outputs with GOAL-9-SIMULATED.json, GOAL-10-SIMULATED.json and GOALS-9-10-MANIFEST.json respectively. GOAL-10-TIMING.json records one run. Check package integrity from docs/research-v2 using `sha256sum -c GOALS-9-10-SHA256SUMS`.

The runner verifies frozen files, model and tokenizer hashes, canonical packet digests, original A3 rankings and citations, raw classifications and reference digest. References enter scoring only after all inferences. The evaluator validates each arm against the same Goal 6 schedule using the unchanged scripted A0 for schema compatibility. Differences are computed separately against A3 by matched family. A0 and A1 keep their previous definitions. No private assignments are accepted by these CLIs.

- A3 uses frozen BM25, quantized MiniLM and reciprocal rank fusion with the original action.
- A9 changes only retrieval, appending the visible rule and domain terms for signed usage, exclusions, holds, changes or verified repairs. Classification still uses the atomic action.
- A10 uses visible English rules with first-pass candidates.
- A11 uses the same rules with expanded candidates. The second pass is a separate ranking. It does not silently union either set with reference evidence.

Both rankings appear under A3 and A9 in predictions. The reasoning arms take the respective first six fused hits. The full permitted projection can veto a conclusion when a potentially applicable source was omitted. Only retrieved records can supply positive facts. Both retrieval passes index the visible projection independently. The validator checks exact record identity and half-open Unicode code-point quotes. Source integrity alone cannot certify factual relevance. An unsupported form yields adapter refusal. Missing facts with an explicit gap or conflicting signed schedules can support an uncertainty label. The legacy response uses low as a schema marker, zero as a placeholder duration and export time for the submission field. These fields are excluded from research measures. Confidence, calibrated probabilities and monetary cost remain unavailable.

## Supported forms and limits

The adapter receives the same existing structured public packet as the classifier including action boundaries, contract, rule, demand, unit, period, clocks and evidence. It does not infer the entire contract from a PDF. It checks simple positive English recording and translation actions, spelled small integers or digits, English June 2026 studio pickups, pages per target language, exclusions with explicit equal rank, and specific recording faults. It parses authoritative acceptance and booking totals, single booking cancellation, signed additive riders, signed page IDs, recovered or certified registers and explicit linked duplicate corrections. Countable records are mapped into the Goal 9 engine only after a textual authority check. Its fictional digest binds the interpreted register. A source claiming completeness is an assumption, not a custodian certification. Aggregate pickup identities are derived positions. Individual acceptance cannot be independently verified from that aggregate.

Period, register and precedence language is deliberately narrow. Arbitrary prose, implicit dates, overlapping terms, competing authorities, additional correction forms, nested negation and multilingual contracts are unvalidated. Full-record matches can overlook qualifications. The separate controls supply crafted candidate lists to the reasoning function without model retrieval. They check behavior and isolation, not new retrieval performance. Do not infer generalization from the observed agreement. No experiment changes the production preview.

## Verification

All 150 local tests passed with zero failures or skips. In addition to the ten reasoning tests above, run the following from repository root. Chromium, Playwright, Python and openpyxl must be available. The local worker dry run prepares the extended test bundle. No deployment is needed.

```sh
export CHROMIUM_PATH=/usr/bin/chromium WRANGLER_SEND_METRICS=false
pnpm run reviewer generate
node --test tests/annotation-*.test.mjs tests/evaluation-*.test.mjs tests/benchmark-v2.test.mjs
node --test tests/annotation-browser.cjs tests/evaluation-dashboard.cjs tests/reviewer-browser.cjs
pnpm exec tsx --test tests/reviewer*.test.mjs tests/baseline.test.mjs tests/entitlement-preview.test.ts tests/retrieval-bench.test.ts
pnpm run test:pipeline
pnpm exec wrangler deploy --dry-run --config workers/wrangler.documents.jsonc --outdir "$PWD/outputs/docworker"
node --test tests/integration.cjs tests/entitlements.test.mjs tests/pilot-browser.cjs tests/restore.cjs tests/document-worker.cjs tests/release-config.mjs
node scripts/check-study.mjs
pnpm exec tsc --noEmit
pnpm run build
```

Counts in command order were 35, 3, 22, 6 and 74. TypeScript and build succeeded with the existing vinext static classification limitation. G19 remained 53680a0625616cd3eeceb270fd3323efd8e86f0ca8c9926066c886689536bd30. Earlier archive checks passed. Frozen Goal 7 JSON SHA-256 is 6145af4fdb420e95bf7e34c67f64c54eee1fdaf2d6692742e4336bf4b6120d3e and Goal 8 is 4a4ef8442d435163c618424d1263f7962b85d922bd5f44e7eb383a6499df0fa0.
