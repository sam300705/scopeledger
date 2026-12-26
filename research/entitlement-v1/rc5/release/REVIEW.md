# ScopeLedger RC5 captain handoff

**Hold substitution. Keep RC3 as the comparison baseline.** RC5 improves retrieval but still suggests passages for 500 of 600 unsupported questions. Search results cannot authorize a grant, refund, payment or contract change. This branch is for offline synthetic research only.

## Integration record

Branch `research/sl-rc5-lead` in sam300705/scopeledger. All paths below are relative to `research/entitlement-v1/rc5`.

| Component | Git commit |
|---|---|
| Shared RC4 base | 2eaa9c4893111758b395d91c96e44a6f5b46fd3b |
| Lead plan and contracts | 2668bb6eebe4f1ebdec7dc6800a249723b348272 |
| Candidate 1 frozen before question access | 4d5f49319b569b01f8123e51ebc3a9f71e667cfa |
| Plus 1 knowledge | 3ac5be47908994b6ae81acd34bc9f01ab3f09aa6 |
| Plus 2 benchmark freeze | 0f9318b564cb02cc016ebdb22c01ccbab28a2d8e |
| Plus 2 assurance | 8f28bd59ed2896a4558c4a255c99c94000f12db2 |

Both partner trees are integrated unchanged. The independent evaluation covers the frozen retrieval port only. The resolver, graph integration, workspace and demonstration were built after exposure and have engineering tests only.

## Decision evidence

The live replay matched the stored results across 2,710 questions. Of 2,110 answerable questions, 600 require multiple passages. The other 600 questions lack sufficient evidence.

| Gate | Observed | Required |
|---|---:|---:|
| Recall@3 | 87.76% | ≥90% |
| Gain over RC3 using unrounded scores | 28.13 percentage points | ≥5 |
| MRR@3 | 71.27% | ≥80% |
| Complete multi-evidence retrieval | 55.17% | ≥80% |
| False hits on unsupported questions | 83.33% | ≤5% |
| Serious family regressions | 2 | 0 |

All 6,845 returned citations resolved to exact source bytes. Relevance remains uncertain even with exact citations. Unspecified cancellation and missing conversion rates each worsened from 40 to 60 false hits in 60 cases. See [the independent assessment](../assurance/ASSESSMENT.md) for matched differences and uncertainty.

The 66 families contain correlated examples. The 2,460 generated grid cases and 250 directly composed AI cases provide no human validation. Multilingual frames retain English asset labels. The older 716 development queries yielded 94.18% recall@3 and must stay separate from independent evidence.

## Demonstration and limits

Open the generated HTML offline. The default case grants eight rounds, adds two and consumes seven. Three of four requested rounds are covered. The fourth needs review. An email cannot increase the grant. Switch snapshots to inspect earlier states and a conflict that suppresses quantities.

* The dashboard offers four precomputed snapshots and preset questions. A CLI query changes search suggestions only. The entitlement calculation uses the reviewed scenario.
* Reviewed rules, facts and events use a controlled syntax. Arbitrary legal prose, ambiguous identities, unresolved dependencies and disputed amounts require review. Recomputing an answer checks consistency within the same implementation.
* Graph paths are provisional and bounded to three hops. The local SQLite prototype trusts its host and access callback. Concurrency and revocation tests do not establish hosted tenant security.
* MiniLM sees at most 4,096 characters and 256 WordPiece tokens. The quantized package is checksum pinned. Independent equivalence to upstream weights remains unverified.
* Local profiling measured 4.79 seconds cold and 129 ms warm for 716 queries. One cold 500-passage request took 14.9 seconds. Node peak RSS reached 101,396 KiB excluding the Python worker. These timings are machine specific.

## Reproduce

Use a full Git checkout with the pinned history, Linux x64, Node 24, Python 3.12, Playwright for both runtimes and Chromium at `/usr/bin/chromium`. Follow [model setup](../retrieval/README.md) once. Acquisition needs network access. Keep the model cache outside Git.

```sh
cd research/entitlement-v1/rc5
bash retrieval/setup.sh
bash check.sh
node lab/build.mjs > /tmp/ScopeLedger-RC5.html
node lab/build.mjs 'How many rounds remain?'
```

The check compares pinned trees, non-Markdown tracked file hashes excluding the manifest itself, the generated HTML digest and the development output. It runs the captain, knowledge, browser and assurance checks. For historical regressions use `bash check.sh --full` with the prior releases' TypeScript and Node typings installed. For a fresh independent replay, run `bash prepare.sh --install` then `LIVE_REPLAY=1 BROWSER_CHECK=1 bash verify.sh` inside assurance. A successful reproduction preserves the hold decision.

## Next integration requirements

1. Keep this benchmark frozen for diagnosis. Develop abstention for missing discriminators, conversion rates and incomplete evidence sets on separate examples.
2. Test actor direction, pasted instructions and multi-document completeness. Profile the entire process tree and reduce cold indexing time.
3. Freeze a new candidate and a separate blind corpus before measuring again. Independently evaluate end-to-end answers, citations and abstention before considering wider use. Human studies and production remain separate approval decisions.
