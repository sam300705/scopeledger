# Goal 11 • Challenge design and extraction audit

**Public fictional diagnostics.** Five new paired families, ten views, zero independent reviewers or study admissions. The [gap review](GOALS-11-12-GAPS.md) and [protocol](../../research/challenge/PROTOCOL.md) explain the design. Protocol f56705f preceded fixture and code freeze 2c12826. [Coordinator inventory](../../research/challenge/inventory.json) pins family lineage, packet hashes, cutoffs, selected field spans, critical sources, signed sides and scripted decisions. Never issue this inventory to reviewers. English source material shares vocabulary with earlier exercises. All versions, paraphrases, translations and linked siblings remain excluded from study partitions.

| Family | Controlled change | Why it matters |
|---|---|---|
| Relay | Knowledge reaches a partial booking release | One of two reservations survives |
| Press | A Polish correction becomes effective | Romanian usage and a negated sibling must stay separate |
| Field | A superseding schedule becomes known | The old exclusion alone is misleading |
| Wave | The requested track changes | A verified fault cannot transfer |
| Beacon | A retraction becomes known | Relative dates and an unsigned conversion cannot repair the gap |

## Three separate results

1. On all visible text the literal field recognizer returned 39 exact matches out of 41 expected occurrences, with no unmatched detections. It missed “Since the last broadcast” and “unsigned exchange memo” in q10. This is an audit of selected English patterns authored alongside fixtures, including distractor text and repeated paired records. It measures neither general extraction nor A11's internal parse.
2. Actual expanded local fusion found 20/21 required record occurrences within the first six. It missed “Dispatch released H7 only” on q02 despite the full-text extractor locating the release. Ranking more candidates cannot help when a record never enters either list.
3. The separate Goal 9 calculation matched all five assisted splits (q01–04 and q09). Scripted facts and completeness assertions were supplied directly. This does not verify interpretation of raw text.

The historical audit found three omitted citations and two reversed sides, all already retrieved. [Report](GOAL-11-SIMULATED.json) includes the individual misses and separates selection from polarity. [Timing](GOAL-11-TIMING.json) separates MiniLM startup from each expanded pass including indexing and classification.

## Reproduce

Use the repository checkout and locked dependencies. Run from its root.

~~~sh
sha256sum -c research/challenge/FREEZE
node research/challenge/audit.mjs inventory | cmp - research/challenge/inventory.json
pnpm exec tsx research/challenge/goal11.mjs > /tmp/goal11.json
cmp /tmp/goal11.json docs/research-v2/GOAL-11-SIMULATED.json
pnpm run test:challenge
~~~

Two audit runs matched byte for byte excluding timings. Ten Goal 11 tests passed. [Annotation instructions](../../research/challenge/ANNOTATION.md) cover one-record distribution, both first passes, exact quotes, separate adjudication and immutable local receipts. Filesystem permissions and independent custody remain necessary. No actual participant opinions were collected.
