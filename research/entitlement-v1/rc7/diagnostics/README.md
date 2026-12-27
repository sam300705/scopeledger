# RC7 Candidate 1 · Captain handoff

**Hold for independent evaluation.** The prior failure to send evidence to inspection is fixed on the historical replay. Most historical questions are still unsupported by the inspection grammar. No release, main merge or operational use.

## Exact pins

| Artifact | Pin |
|---|---|
| Common dispatch | 0217958b920eb1fe74969a24bdc1c1bca05589b5 |
| Unchanged Plus 1 evidence | 58a8cf9d37b197508c1074d4ba237e18695e1677 |
| Candidate 1 | 3be660726e9ae79e2b45736c39a08b23088c004a |
| SHA-256 of release/manifest.json | 8d39996a0e25482370273b3d265825edb1d2d6c7e6ff0c33a63ef57a60ff375b |

The candidate was pushed and verified before running the historical diagnostic. No Plus 2 RC7 content was accessed. Send only the candidate SHA before the benchmark freeze. After both freezes, use the exact candidate object and preserve the independent branch.

## Reproduction

From the repository root in a full Linux x64 checkout with the pinned Node 24.22.3 binary, export a clean candidate. The retrieval engine uses built-in modules, dictionary concepts and character overlap with no downloaded model. Keep the earlier releases in the export for shared input utilities and historical controls.

```bash
set -euo pipefail
pin=3be660726e9ae79e2b45736c39a08b23088c004a
git fetch --no-tags origin research/sl-rc7-lead
git merge-base --is-ancestor "$pin" FETCH_HEAD
dest=$(mktemp -d)
git archive "$pin" research/entitlement-v1 | tar -x -C "$dest"
cd "$dest/research/entitlement-v1/rc7"
echo '8d39996a0e25482370273b3d265825edb1d2d6c7e6ff0c33a63ef57a60ff375b  release/manifest.json' | sha256sum -c -
node release/manifest.mjs | cmp - release/manifest.json
node release/development.mjs | cmp - release/development.jsonl
```

In the full Captain checkout from research/entitlement-v1/rc7 run bash verify.sh with Python Playwright and /usr/bin/chromium. This additionally checks prior trees, partner replay, public controls and the generated HTML digest. Run node lab/build.mjs redirected to an HTML file for the offline review. From the handoff revision run node diagnostics/rc6.mjs and compare stdout to diagnostics/rc6.json. The latter script is post-freeze analysis and is not part of the candidate.

## Interfaces and interpretation

Use named exports retrieve(query) and trace(query) from retrieval/index.mjs. Only the final hits from retrieve are eligible for scoring. A shortlist has at most 12 distinct suggestions and does not establish support. Inspector selection must contain one to three of those hits. The pipeline checks membership and preserves rank order. An ambiguous or insufficient inspection suppresses every final hit. Bare queries assume upstream authorization. The workspace adapter also checks original UTF-8 bytes and authorization epochs. The trace includes candidate identifiers and must stay within that scope.

For the precommitted isolated inspector check use evidence/index.mjs as assigned. The end-to-end trace calls retrieval/inspection.mjs, which invokes that module on the original request and adds a Captain layer for unsupported question forms, including directional annual grants, billing and package terms. An equivalent French question prefix can be removed for a second partner pass on missing permission. The full scope and passage bytes remain unchanged. The two inspector stages can differ. Report partner-only and composed known-set outcomes separately. Do not replace the frozen scoring protocol.

## Evidence and limits

- 28 Captain and 18 Plus 1 tests passed. All four public recovery pairs passed. The direct partner replay passed, and public retrieval returned evidence on 160 partner positives with no returns on their matched negatives. Those are synthetic development examples.
- On the original second wording split only 11 of 32 supported requests returned hits. It became development material after inspection. The [final checks](../release/development.jsonl) found all 64 exact supported sets and no returns on 64 negatives across both splits. The lexical baseline included 63 complete sets in its shortlist. Hybrid ranking included 64. This is a small, correlated comparison.
- [Profile](../release/profile.json) on 500 short records measured 81.57 ms for indexing plus first query after imports, 8.54 ms median warm retrieval and 80,628 KiB peak process RSS. Retrieval spawned no children. Both fresh shortlist methods covered all 30 profile targets. Hybrid median was 12.42 ms versus 7.74 ms lexical. Timings are host-specific.
- Eight offline scenarios passed at 320, 390, 768 and 1280 pixels, including keyboard operation, stage labels, citation ranges and suppression. These are fixed demonstrations.

## Historical diagnostic after freeze

The [RC6 replay](rc6.json) used exactly 2,880 exposed synthetic requests. All reached inspection. All 2,160 answerable shortlists contained the required set. The pools contain only seven or eight passages, fewer than the 12 candidate limit, so this tests handoff coverage more than ranking.

| Historical metric | RC6 | RC7 Candidate 1 |
|---|---:|---:|
| Requests reaching inspection | 0 | 2,880 |
| Any relevant final citation | 0/2,160 | 174/2,160 (8.06%) |
| Complete multi-source support | 0/720 | 0/720 |
| False hits on unsupported queries | 0/720 | 0/720 |

Of 2,706 holds, 2,376 were unsupported wording, 281 lacked a recognized grant and 49 had unresolved terms. This is a substantial generalization gap. The controlled grammar cannot reliably recognize broad or indirect contract language. The public checks therefore cannot establish release readiness. Leave Candidate 1 unchanged. Evaluate the fresh blind cases and independently audit them at checkpoint 15. Any further language work needs separate development data and a new freeze.
