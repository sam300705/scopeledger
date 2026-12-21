# Goal 4 • ScopeChangeBench V2 design

Draft 1 • 2026-12-21 • Based on [reconstruction 06](reconstructed/06_Benchmark_and_Annotation_Protocol.md), [experiment matrix](reconstructed/07_Experiment_Matrix.csv) and the [manual comparison](../../research/baseline/PROTOCOL.md). This draft requires independent review before registration. No private study has run.

**Question.** When an agency receives a change request, does a structured evidence checklist reduce the number of covered units wrongly flagged as extra compared with the spreadsheet, without pushing more decisions into uncertainty? Compare A1 against A0 first. Either workflow can ask for clarification. Extra work always requires review.

## Study inventory

| Partition | Independent families planned | Decisions planned | Purpose |
|---|---:|---:|---|
| Development | 10 | 60 | Design methods and estimate variability |
| Validation | 6 | 36 | Choose operating points and freeze settings |
| Locked | 8 | 48 | One independently administered comparison |

All three currently contain **zero admitted families**. Use two additional practice families for training outside the study. The museum example below supplies one. All public examples, the published retrieval pilot, reconstructed D1–D8, Goals 1–3 and variants are permanently excluded from new scores.

One family is a connected group sharing a client, source, contract template, translation, paraphrase or revision. Group transitively before allocation. Use a canonical client and template lineage ID for each connected group and retain the alias map privately. For each family write three pairs with one change per pair, preserving the whole request and siblings while identifying one action per decision. Vary knowledge or effective dates, acceptance vs delivery, holds, corrections, exceptions, contradictory precedence and missing evidence across families. Include fully covered, exhausted, partial, ambiguous and insufficient examples in every partition. Include negation and non-countable warranty controls. Record distributions before opening scores. Never move a hard case after scoring.

## Public exercise

From repository root with Node 22.13+ run the following.

```sh
node research/benchmark-v2/design.mjs practice p1
node --test tests/benchmark-v2.test.mjs
```

Use p1 through p6 individually. The projector includes an event only when effective time ≤ T and recorded time ≤ K, both inclusive UTC. K may precede T for a prospective request. Review visible text manually for indirect disclosure. The projector handles the simple additive practice register only. Superseded or corrected records require a separately reviewed revision history before use.

| Pair | Changed fact | Author's rehearsal expectations |
|---|---|---|
| p1 → p2 | K reaches the recording of a cancellation | Six less four accepted less one hold leaves one. Partial 1/1 becomes in scope 2/0. Delivery alone consumes nothing. |
| p3 → p4 | T reaches the signed rider's effective date with K fixed | Two available becomes four. Partial 2/1 becomes in scope 3/0. |
| p5 → p6 | Track 12 becomes 13 | Verified repair is in scope outside pickup counts. Track 13 needs fault verification. Both splits remain null. |

These are training explanations. Do not give this page or the full source file to blinded participants.

## Private custody and admission

1. Obtain permission for minimized histories or use fresh fictional work. Keep permission records separate. A custodian checks source SHA-256 hashes against known public material, screens normalized five-word shingles for overlap (flag Jaccard ≥ 0.6), and manually reviews all lineage, including translations and shorter texts. Merge connected groups or replace prior exposure. Never upload private records.
2. Before scoring, stratify by unit and case complexity, shuffle within strata using a recorded seed and freeze the allocation. Save the source, events, assignment, preprocessing, prompts, software, model and scorer versions with checksums. Keep opaque assignment IDs separate from partition, sibling IDs, answers, privileged events and reviewer identity.
3. Run `node research/benchmark-v2/design.mjs /private/manifest.json /private/excluded.json` locally. Manifest is an array of 24 objects. The example below shows one row only. Use lower-case opaque IDs and real lowercase SHA-256 hashes of source bytes. The exclusion file is an object with nonempty arrays named `clients`, `templates` and `sources` covering all known public or exposed material.

```json
{"family":"f01","client":"c01","template":"t01","partition":"development",
 "sources":["0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"],
 "items":[{"id":"i1","pair":"q1","variant":"a"},{"id":"i2","pair":"q1","variant":"b"},
          {"id":"i3","pair":"q2","variant":"a"},{"id":"i4","pair":"q2","variant":"b"},
          {"id":"i5","pair":"q3","variant":"a"},{"id":"i6","pair":"q3","variant":"b"}]}
```

The checker verifies counts, unique IDs, declared exclusions, sources and pair grouping. Its digest tracks the parsed inputs in their supplied order. It cannot authenticate a source, find hidden relationships, establish scenario quality or enforce custody. Freeze the private files independently. A custodian must sign off before admission. Record leaks and retire the entire affected family. After unblinding, report contamination and require a fresh locked study for confirmation.

## Independent annotation and adjudication

Two qualified readers independently label every decision using only permitted evidence. Use two competent readers of the original language for multilingual items. No suggestions, peer answers or feedback. Blind related variants across sessions and counterbalance order. Lock each first pass. A third reviewer resolves disagreements with citations, keeping both original responses and a separate dated rationale. Reference reviewers must be independent of the evaluated arms.

Record item ID, language, full request and action offsets, baseline version, obligation, period, T, K, unit, counting rule, demand, visible anchors, supporting and opposing quotes with zero-based half-open Unicode code point offsets, completeness, exception, work type, label, covered, excess, confidence, rationale and next action. For missing information require a specific question. Keep timestamps and elapsed seconds separately. Example question for p6: “Can the engineer confirm a recording fault on track 13?”

- Require affirmative coverage for in scope, explicit exclusion or documented exhaustion for out of scope, and both components for partial.
- Use ambiguous for conflicting plausible interpretations and insufficient evidence for missing facts. Unknown and non-countable quantities stay null. Separate defects from new requests. Negated actions carry no positive demand.
- For a numeric answer require nonnegative integer quantities summing to demand. Keep prior deficits separate. Reject invalid units, unsupported anchors and impossible splits. Report invalid and missing separately before matching.
- Publish pre-adjudication label confusion, raw agreement, Cohen’s kappa, exact splits when both answer, abstention disagreement and span intersection over union per anchor. Undefined denominators stay unavailable. Budget 28.8 hours for two six-minute passes per item before training and adjudication.

## Evaluation and decision

Match identical visible evidence, action, T and K across arms. Assign different people to the same case across workflows. Balance workflow order by family. Freeze answers before releasing further evidence. Include setup, capture, review and corrections in effort. Keep onboarding separate. Reserve model comparisons for later experiments. Adjudicated evidence is diagnostic only.

Apply [Goal 2 definitions](GOAL-2.md) on matched valid cases by unit type. Report wrongful units max(0, proposed excess − reference excess) divided by reference covered units for eligible and answered sets separately. Report missed units in the reverse direction over answered reference excess. Show exact splits over eligible and answered, coverage, deferred reference excess, unsupported answers, fully covered cases marked extra, wrong-time errors and duplicate effects. Abstentions never imply zero. Report macro-F1, evidence precision and recall, exact quotes, overrides, effort and cost. Show both-correct pair rates and changed conclusions in the expected direction.

Estimate A1 minus A0 differences with 10,000 paired whole-family bootstrap draws using seed 4104. Recompute ratios within each draw, report undefined draws, percentile 95% intervals, raw family differences and leave-one-family-out sensitivity. Eight clusters give fragile intervals. Estimate power from development discordance before locking. Expand independent families or report inconclusive if underpowered.

Predeclare margins with participants before validation. Proposed screen requires an upper interval bound below zero for wrongful rate difference, coverage loss and missed-rate increase each ≤5 percentage points and median time increase ≤10%. Review deferrals and missingness at matched coverage. Block on fabricated citations or tenant leakage. Prefer the spreadsheet if equivalent and cheaper. No simulated result clears independent review, real demand or migration approval.
