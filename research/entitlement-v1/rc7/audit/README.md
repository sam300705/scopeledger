# RC7 checkpoint 15 · Independent Captain audit

**Hold Candidate 1.** All 2,880 requests returned no hits. Every supported request reached inspection with all required citations. Both inspectors rejected even the correct sets in isolation. RC3 remains a comparator only. No version is approved for operational use.

## Provenance

| Artifact | Commit |
|---|---|
| Dispatch | 0217958b920eb1fe74969a24bdc1c1bca05589b5 |
| Plus 1 evidence | 58a8cf9d37b197508c1074d4ba237e18695e1677 |
| Plus 2 protocol | ac787e6fa883acd507b6d9cb5ef7da764065bf7f |
| Corpus | c55e4c887c69d09ea37c94238bb52a48733311ae |
| Blind freeze | c1d3f5c4a497f2d03cce409f3c1825d29ef8c038 |
| Candidate 1 | 3be660726e9ae79e2b45736c39a08b23088c004a |
| Results | f81747d22bf9d5ddb2a28ca6317ee532d8ef3076 |

The protocol precedes generation. The benchmark freeze predates the candidate commit. [Plus 2's log](../assurance/STATUS.md) records candidate access after both freezes. Git confirms ancestry and unchanged protocol, inputs, labels, runner and scorer. Only STATUS.md was appended among existing benchmark files. No evidence of early exposure was found. Git cannot independently establish private reading history. The study is now exposed.

## Decision on final retrieval only

| Gate | RC7 | Required | Result |
|---|---:|---:|---|
| Recall@3 | 0/2,160 | ≥90% | Fail |
| Recall difference from RC3 | −72.92 points | ≥−2 | Fail |
| MRR@3 | 0/2,160 | ≥80% | Fail |
| Complete linked | 0/720 | ≥80% | Fail |
| Unsupported hits | 0/720 | ≤5% | Pass |
| Serious regressions | 36/36 families | 0 | Fail |
| Integrity incidents | 0 | 0 | Pass |

The [Captain scorer](../release/score.mjs) used integer counts before rounding. Every family lost more than ten points of recall. No undersized families or excluded cases. Recomputed paired 95% intervals in percentage points for RC7 minus RC3 are [−73.61, −72.22] recall, [−56.57, −54.79] MRR, [−15.83, −11.67] linked completeness and [−79.72, −78.33] false hits. The last decrease follows from rejecting everything. These are descriptive percentiles from 10,000 matched whole-topic draws with seed 77004. Shared generated frames limit generalization.

| Port | Any gold / 2,160 | Reciprocal rank sixths / 12,960 | Linked / 720 | Unsupported hits / 720 |
|---|---:|---:|---:|---:|
| RC3 | 1,575 | 7,215 | 99 | 569 |
| RC5 | 2,042 | 9,307 | 163 | 720 |
| RC6 | 0 | 0 | 0 | 0 |
| RC7 | 0 | 0 | 0 | 0 |

## Where the evidence was lost

Each language had 540 positives and 180 negatives. All required sets reached the shortlist. For English, Spanish, French and mixed wording respectively, its first three positions contained complete sets on 362, 360, 360 and 308 positives. Those ranks contained 1,303/1,440 singles, 69/432 pairs and 18/288 triples in full. This leaves a ranking problem even if inspection improves.

Direct Plus 1 inspection and direct Captain-composed inspection each accepted 0/2,160 known sufficient sets, 0/3,168 leave-one-out probes and 0/720 unsupported pools. The composed trace returned UNSUPPORTED_QUERY on every request. No selections were lost during final filtering. [Captain counts](counts.json) break down every family, language and evidence size.

All 720 scopes have identical eight-passage pools and equal query byte lengths within each matched quartet of two singles, one linked and one unsupported request. Pool size cannot signal support. The 12-hit cap never bound. [Leakage diagnostics](../assurance/leakage.json) show variation in gold positions. Repeated frames, longer triple contexts, English asset terms and matched construction remain cues. There was no human validation. Post-call comparisons cannot detect mutations undone inside a call.

## Reproduce

Use a full checkout, Linux x64, Node 24.22.3 matching the manifest, Python Playwright and /usr/bin/chromium. From research/entitlement-v1/rc7 run the following.

```sh
bash audit/verify.sh
# Only if the pinned RC5 cache is absent
bash ../rc5/retrieval/setup.sh
LIVE_REPLAY=1 bash audit/verify.sh
```

The original public verifier prints its frozen pre-audit status. Use the final audit line for the decision. Fresh replay ran twice per port in separate processes from the candidate export. All 23,040 retrieval calls, 5,760 traces and both sets of 12,096 inspector calls matched [raw checksums](../assurance/results/SHA256SUMS) and [composed checksums](../assurance/diagnostic/SHA256SUMS). The independent recount validates byte slices, scope membership, duplicates, order, trace agreement, failure and mutation flags, probes and paired arithmetic against the [registered report](../assurance/results/report.json). Preserve this candidate and use a new holdout for RC8.
