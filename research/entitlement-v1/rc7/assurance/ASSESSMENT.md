# RC7 Candidate 1 · independent assessment

**Hold substitution. RC7 passed two of seven gates.** Every supported request reached inspection with its entire evidence set. Inspection rejected all 2,160, even when supplied only the correct evidence. All 720 unsupported requests also received no hits. Universal abstention explains both the zero recall and the zero false-hit rate.

Benchmark `c1d3f5c4a497f2d03cce409f3c1825d29ef8c038` was frozen locally before accessing candidate `3be660726e9ae79e2b45736c39a08b23088c004a`. The registered [protocol](PROTOCOL.md), corpus, labels, runner and scorer were unchanged. No exclusions or tuning. RC3 remains the comparison baseline. None of these retrieval results authorizes an action.

## Decision on final retrieve

| Gate | Required | RC7 observed | Result |
|---|---:|---:|---|
| Recall@3 | ≥90% | 0/2,160 | Fail |
| Recall minus RC3 | ≥−2 points | −72.92 points | Fail |
| MRR@3 | ≥80% | 0% | Fail |
| Complete linked answers | ≥80% | 0/720 | Fail |
| Unsupported hits | ≤5% | 0/720 | Pass |
| Serious topic regressions | 0 | 36 | Fail |
| Integrity incidents | 0 | 0 | Pass |

Each topic had 60 supported and 20 unsupported questions. All 36 lost more than ten points of recall versus RC3. None increased false hits. No small denominators. Thresholds use exact counts.

## Where retrieval stopped

1. All 2,880 traces shortlisted the full eight passages. All 2,160 supported sets were present, including 1,440 singles, 432 pairs and 288 triples. The shortlist limit of 12 never bound. The first three positions contained some gold in 1,949 cases and all gold in 1,390. These diagnostic ranks do not enter the gates.
2. All 2,880 nonempty shortlists received an insufficient inspection with reason `UNSUPPORTED_QUERY`. No trace skipped inspection. No supported loss occurred at shortlist inclusion or after selection.
3. The direct partner inspector recognized 0/2,160 sufficient sets. It also declined all 3,168 leave-one-out sets and all 720 unsupported full pools. Of the withheld sets, 1,440 empty lists returned `NO_HITS` and 1,728 nonempty lists returned `UNSUPPORTED_QUERY`. Every nonempty direct probe produced that same reason. The additional direct check of Captain's composed inspector matched these outputs byte for byte. Correct abstention on the negatives therefore provides no evidence of distinguishing missing support.
4. Final retrieval agreed with trace on all questions. RC6 and RC7 have identical final metrics on this study. The RC7 failure is localized to inspection of these question forms. This study does not establish behavior on other wording or larger pools.

## First-run comparisons

| Port | Recall@3 | MRR@3 | Complete linked | Unsupported hits | Abstentions |
|---|---:|---:|---:|---:|---:|
| RC3 | 1,575/2,160 (72.92%) | 55.67% | 99/720 (13.75%) | 569/720 (79.03%) | 588 |
| RC5 | 2,042/2,160 (94.54%) | 71.81% | 163/720 (22.64%) | 720/720 (100%) | 0 |
| RC6 | 0% | 0% | 0% | 0% | 2,880 |
| RC7 | 0% | 0% | 0% | 0% | 2,880 |

| Port | First gold at 1 / 2 / 3 | Misses | Complete pairs / 432 | Complete triples / 288 |
|---|---:|---:|---:|---:|
| RC3 | 916 / 401 / 258 | 585 | 99 | 0 |
| RC5 | 1,149 / 627 / 266 | 118 | 148 | 15 |
| RC6 | 0 / 0 / 0 | 2,160 | 0 | 0 |
| RC7 | 0 / 0 / 0 | 2,160 | 0 | 0 |

RC5's higher recall came with more false hits in all 36 topics, each above the serious regression threshold. RC3 abstained on 437 positives and 151 negatives. RC6 and RC7 abstained on all positives and negatives.

### Paired changes from RC3

Percentage points with 95% percentile intervals from 10,000 paired whole-topic bootstrap samples. Lower false-hit rates are better.

| Endpoint | RC5 | RC6 and RC7, each |
|---|---:|---:|
| Recall | +21.62 [20.60, 22.59] | −72.92 [−73.61, −72.22] |
| MRR | +16.14 [15.48, 16.81] | −55.67 [−56.57, −54.79] |
| Complete linked | +8.89 [6.25, 11.53] | −13.75 [−15.83, −11.67] |
| False hits | +20.97 [20.28, 21.67] | −79.03 [−79.72, −78.33] |

Each English, Spanish, French and mixed group had 540 supported sets covered, zero recognized, zero final recall and zero hits on 180 unsupported requests. [Count tables](COUNTS.md) give all topics, languages, evidence sizes and mechanisms. [Frozen scorer output](results/report.json) includes exact rates, stage counts, inspection statuses, per-topic losses and unrounded intervals.

## Integrity and limits

Both rounds matched byte for byte for each port, trace and direct inspection. The independent Python check resolved all 15,236 final citations per round (6,600 RC3 and 8,636 RC5) and 23,040 RC7 shortlist references against authorized UTF-8 bytes. RC6 and RC7 emitted no final citations. No invalid, duplicate or foreign citations, observed mutations, runner failures, trace disagreements or replay mismatches. The runner checks post-call state and cannot detect transient restored writes.

The 720 matched scopes contain four questions each. All have eight records, eliminating a pool-size shortcut. Repeated synthetic frames, clause lengths, role patterns and English service names limit generalization. Codex authored and sampled these cases without human validation. The intervals describe topic variation within this design. This exposed study is suitable for replay and diagnosis only. [Status and reproduction](STATUS.md) records pins, checks and commands.
