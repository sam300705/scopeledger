# Goal 12 • Which safeguards helped?

**Public fictional data with scripted answers.** Local retrieval and reasoning actually ran. No independent study, customer balance, financial consequence or release decision follows. Keep manual review. No arm is promoted.

## Ten new challenges, five paired families

| Arm | Submitted | Correct / scheduled | Definitive | Signed matches / emitted | Signed recall | Contrary misses |
|---|---:|---:|---:|---:|---:|---:|
| A3 original | 2 | 1/10 | 2 | 1/2 | 1/21 | 8 |
| A11 expanded rules | 9 | 7/10 | 8 | 13/16 | 13/21 | 5 |
| Roles only | 9 | 7/10 | 8 | 15/17 | 15/21 | 3 |
| Completeness only | 8 | 7/10 | 7 | 13/15 | 13/21 | 5 |
| Selective only | 7 | 5/10 | 6 | 10/11 | 10/21 | 5 |
| Combined | 6 | 5/10 | 5 | 11/11 | 11/21 | 4 |

A submitted uncertainty label counts as an answer. An explicit refusal has no submitted citations. Recall always uses all scheduled reference anchors. A signed hit requires the correct source and side. Full-record quotes made exact signed span matches equal signed hits here. An exact quote does not establish relevance. For example, A11 identified 16/21 anchors ignoring side but matched only 13/21 with side. Counts in the [JSON](GOAL-12-SIMULATED.json) include every decision, every lost correct answer, unsigned and exact span metrics, rankings and paired differences per family. Raw A3 suggestions on refused cases are excluded from submitted metrics.

### Unit consequences

The eligible denominators are three numeric pickup and four numeric page requests. Each deferred column shows reference covered / excess units on unanswered numeric requests. Wrongful and missed amounts concern the answered subset. No answered numeric case missed an extra unit in this sample. A3 answered none, so conditional rates are undefined. Cases with unknown quantities or warranty work have no numeric reference.

| Arm | Pickup answered | Wrongful pickups | Pickup deferred | Page answered | Wrongful pages | Page deferred |
|---|---:|---:|---:|---:|---:|---:|
| A3 | 0 | — | 8/1 | 0 | — | 5/3 |
| A11 | 3 | 1 | 0/0 | 4 | 2 | 0/0 |
| Roles | 3 | 1 | 0/0 | 4 | 2 | 0/0 |
| Completeness | 3 | 1 | 0/0 | 3 | 0 | 2/0 |
| Selective | 3 | 1 | 0/0 | 2 | 2 | 3/1 |
| Combined | 3 | 1 | 0/0 | 1 | 0 | 5/1 |

### What changed for reviewers

- **Relay q02.** Seven pickups less three accepted and two bookings leaves two. Releasing H7 restores one while H8 remains held. The second ranking omitted that release. All A11 variants proposed one wrongful extra pickup. A correct arithmetic engine cannot compensate for a missing input.
- **Field q06.** The later signed replacement expressly superseded the exclusion. A11 marked both pages extra. The completeness check deferred the request and prevented the unsupported exclusion. It did not establish the correct coverage.
- **Press q03–04.** The selective rule rejected both correct Polish decisions because another action was negated. Combined lost both as well. The page correction itself was effective only in q04.
- **Wave and Beacon.** Adding the other track as contrary evidence improved the explanation without changing warranty decisions. The incomplete Beacon history was already refused by A11. No incremental completeness benefit can be attributed to that example.

## Legacy replay, kept separate

| Arm | Submitted / 12 | Correct / 12 | Signed hits / emitted | Signed recall | Contrary misses |
|---|---:|---:|---:|---:|---:|
| A3 | 2 | 1 | 1/2 | 1/31 | 9 |
| A11 | 12 | 12 | 26/28 | 26/31 | 3 |
| Roles | 12 | 12 | 31/31 | 31/31 | 0 |
| Completeness | 12 | 12 | 26/28 | 26/31 | 3 |
| Selective | 6 | 6 | 10/11 | 10/31 | 7 |
| Combined | 6 | 6 | 14/14 | 14/31 | 5 |

The historical role discrepancies informed the experiment. Perfect legacy citation recovery measures repair of known examples. Broad refusal lost four aggregate pickup cases and two German cases with a cancelled sibling. These examples are permanently exposed. No independent family intervals, calibrated probabilities, reviewer timing or cost estimates are available.

## Reproduction and provenance

Start from 80b6bf5. See [protocol](../../research/challenge/PROTOCOL.md), [gap review](GOALS-11-12-GAPS.md) and [Goal 11](GOAL-11.md). Goal 11 was committed at e285aef. Variants were frozen in 3162196. Before new scores, f80e9e4 normalized in-memory objects to the frozen JSON serialization because undefined optional targets do not survive JSON. No rule or key changed. The runner compares full legacy predictions after removing coordinator audit metadata and timing. Each challenge uses its frozen projection. A3 uses the original query, A11 the expanded query. Other arms reuse A11 on identical inputs. Retrieval can supply positive evidence only from its first six hits. Visible facts may veto a decision. Structured arithmetic inputs from Goal 11 never enter the text arms.

~~~sh
sha256sum -c research/reasoning/FROZEN research/reasoning/RULES research/challenge/FREEZE research/challenge/EXPERIMENT
pnpm exec tsx research/challenge/goal12.mjs > /tmp/goal12.json
cmp /tmp/goal12.json docs/research-v2/GOAL-12-SIMULATED.json
pnpm run test:challenge
~~~

Use locked dependencies on Node 24.22.3 and pnpm 11.25.0. Both goals wrote byte-identical JSON in two runs. [Timing](GOAL-12-TIMING.json) is a separate sample. Startup took 1.38 seconds and the two retrieval passes across 22 actions took 7.32 seconds together, including per-query indexing and classification. Local rule and variant durations are separate. Single-run timing is machine dependent.

The [Goal 10 verification commands](GOAL-10.md) passed with 150 tests (10 reasoning, 35 annotation/evaluation/design, 3 browser, 22 reviewer/baseline/preview/retrieval, 6 pipeline and 74 extended). All 16 new tests passed including receipt isolation, hidden sources, cutoff enforcement, exact Unicode quotes, scope substitution, tally checks and guard perturbations. No skips or failures. March and Goal 10 report and manifest reproduced exactly, earlier release checksums and G19 passed. TypeScript and production build passed. No real deployment, customer access, migration or persistent entitlement change occurred.
