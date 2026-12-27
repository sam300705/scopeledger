# RC6 Captain final audit

**Hold Candidate 1.** All 2,880 requests returned empty results. RC6 avoided false hits by losing all 2,160 answerable requests. Keep RC3 as the research comparator only. Both older versions returned results for all 720 unsupported requests. No version qualifies for operational decisions.

## Independent comparison

| Metric | RC3 | RC5 | RC6 | RC6 minimum or limit |
|---|---:|---:|---:|---:|
| Recall at three | 100% | 99.77% | 0% | ≥90% |
| Gain over RC3, percentage points | — | −0.23 | −100 | ≥5 |
| Mean reciprocal rank at three | 82.22% | 80.26% | 0% | ≥80% |
| Complete multi-source sets | 576/720 | 542/720 | 0/720 | ≥80% |
| False hits on unsupported questions | 720/720 | 720/720 | 0/720 | ≤5% |
| Serious family regressions | — | 0 | 36 | 0 |

RC6 passed only the false-hit gate. Each topic lost all 60 answerable hits. The thresholds were applied before rounding. Since RC3 reached 100% recall, the five-point gain was mathematically impossible here. Removing that criterion would still leave four independent failures. The protocol stands.

## Why retrieval failed

I checked the frozen parser and fallback separately after exposure. The structured grammar matched zero questions and zero of 20,304 passage occurrences. The fallback returned no candidates. No passage contained all the normalized query terms under the lexical feature extraction, even on answerable questions. The fallback has exceptions for some query types, so this coverage count alone cannot attribute every rejection. The full replay independently reproduced the same no-complete-match reason on every request. No selected set reached evidence inspection. This study cannot measure the inspector's ability to reject incorrect evidence in isolation.

The 160 public development pairs exercised controlled language. The new study used different phrasing, including annual terms with named parties, alternate wording, linked documents and multilingual frames. Passing the development tests did not establish coverage of those inputs. The next development study should measure passage selection, inspection and final answerability separately. Include supported paraphrases and matched near misses in each stage. Do not train or tune against this exposed study.

## Audit evidence

- The common dispatch was 9b3707546d90759868dfd5c0910dca733babd8dd. The benchmark freeze 1309a2b36a9d79f1367594fdb65ebf32ac2b5ef8 and candidate 951405045f0d46ccf28b0c87db0e108b776789b3 descend separately. The recorded freeze predates the candidate. Git history documents the sequence and cannot independently establish who read which files.
- Plus 2 completed all four checkpoints. The assurance tree matches dc0a9a01dd13db2fe9bbe4cbd0461ebfd9889a6b unchanged. The benchmark generator, inputs, labels, protocol and scorer match the freeze. Candidate code and Plus 1 evidence match the frozen manifest.
- The [Captain recount](recount.mjs) uses the preregistered Captain audit and gate functions independently of Plus 2's scorer. It checks all raw results, exact source bytes, authorized pool membership, complete gold sets, replay order, family differences and thresholds. [Counts](counts.json) agree with the [Plus 2 report](../assurance/results/report.json). The first runs returned 8,640 RC3 citations and 8,635 RC5 citations. RC6 returned none, so its citation accuracy remains unmeasured. Scope membership here is a synthetic check, with no hosted access-control claims.
- I reran RC3, RC5 and RC6 twice each from the pinned export. The six outputs across 17,280 query executions and the regenerated report matched the stored checksums. The independent Python cross-check and the reason replay passed.
- The full development check passed 70 Captain tests, 23 partner tests and six offline scenarios at four widths. Those checks and the blind evaluation measure different things.

## Study limits and corrections

The corpus has 2,160 distinct scopes and 15,264 source records. Contrary to the uniform passage count stated in the partner status log, 2,736 questions have seven passages and 144 have eight. Every eight-passage question requires three sources and every three-source case has eight passages. This leaks task structure. There is no evidence that exploiting that cue explains RC6's empty outputs. Keep the original files and scores intact. For a future holdout, balance pool sizes across label classes and test for these correlations before freezing.

All cases are synthetic. Shared templates and reused contexts limit independence. The [paired intervals](../assurance/ASSESSMENT.md) resample topics. Their zero width for RC6 versus RC3 recall reflects identical losses across topics, without establishing how often this will happen in customer use. No human validation, live sign-in, end-to-end answers or legal authority were assessed.

## Reproduce

From research/entitlement-v1/rc6 in a full checkout with the pinned Linux Node 24.22.3 runtime, run these commands.

```sh
bash check.sh
bash audit/verify.sh
```

For a fresh replay, provision the checksum-pinned RC5 model and its Python dependencies with bash ../rc5/retrieval/setup.sh. If using a custom cache, export SL5_HOME consistently. Then run the following command.

```sh
LIVE_REPLAY=1 bash audit/verify.sh
```

Keep the [commercial plan](../release/REVIEW.md) deferred. Future evaluation requires a separately frozen candidate and new blind cases. Choose a ceiling-aware comparison rule before evaluation. Do not change the RC6 criteria retrospectively.
