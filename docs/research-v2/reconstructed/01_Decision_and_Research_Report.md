# ScopeLedger AI | Decision and research report

**Reconstructed Deep Research V2 • Start here.** This is a new synthesis of the supplied eight-page PDF, the [16-section prompt](https://github.com/sam300705/scopeledger/blob/41594a5/ScopeLedger-Deep-Research-V2.txt) and [Phase 1](https://github.com/sam300705/scopeledger/tree/b3ac3963cfa32774e61be4f1932a801d7c72f572). The original 13 outputs were unavailable. The PDF supplies the thesis, pilot findings and broad design. The schedules, thresholds, schemas, examples and model assumptions here are reconstruction choices. The source PDF remains private.

## Decision

Proceed with one question. **For one more batch of revisions, how many rounds were still included, and what evidence was available when the agency quoted?** An agency could otherwise sell the same allowance twice or charge a client for something already purchased. The software should expose these risks to a human reviewer. It cannot authorize a fee.

The strongest reason to stop is that real disputes may turn on ambiguous quality expectations, not quantities. Before building a production ledger, independently review 30–40 permissioned changes across several agencies. Count the cases in which reviewers can recover a unit, applicable terms and consumption history, and where the balance could change the decision. Include failed reconstructions in the denominator. Compare time and errors against a spreadsheet. If coverage is thin, keep an evidence checklist and stop ledger expansion. See 08 for a proposed gate.

## What changed since the PDF

The report described an isolated SQLite experiment. The current application also contains a pure two-date verifier and an owner/reviewer preview. It calculates **fictional** balances and shows pinned evidence on actual requests. The latter always have unknown balances because the schema has no reviewed history adapter. No current path reserves units through this preview. Do not infer zero consumption from absent records. The old SQLite experiment permits weaker correction checks and is unsuitable as a production adapter.

At b3ac396, the reconstruction run passed four preview tests and 66 integration tests. The earlier 77-check record covers a different selection. Do not add those counts. The published benchmark values below were recalculated from stored predictions, without a fresh model run. No browser, hosted deployment, live customer or full build result is asserted for this reconstruction.

## What the pilot measures

Ten fictional agreements, five requests each, split by family. Four exposed test families have four instances of each class. Whole-request retrieval recall averages the fraction of gold IDs found in the first three results for the 16 requests with evidence. Classification uses provided item boundaries and predicted findings on 20 requests.

| Arm | Recall at 3 | Correct | Macro-F1 | Correct citations / cited |
|---|---:|---:|---:|---:|
| All terms and rules | — | 6/20 | .2133 | 6/6 |
| BM25 | .6250 | 5/20 | .1562 | 6/6 |
| MiniLM | .9375 | 11/20 | .5346 | 14/17 |
| Fusion | 1.0000 | 11/20 | .5346 | 14/16 |
| Logistic reranking | 1.0000 | 11/20 | .5346 | 14/16 |

Fusion cited 14 of 24 gold references. The separate classification runner allows six candidates per item rather than three and cites 14/17. Three of four included cases became insufficient evidence, not bills. The fusion pipeline got only one mixed case right. Whole-request recall cannot prove that the right clause reached each item, that its meaning was understood or that the record had enough facts to calculate a balance. M1 and M3 differ in semantic signals too. Evaluate segmentation, retrieval, interpretation and computation separately. The old pilot cannot establish that a ledger fixes its errors.

## Priorities under uncertainty

Illustrative judgments on a 1–5 scale. Weights are customer value 25%, costly-error reduction 25%, feasibility 15%, academic contribution 20%, evidence quality 10% and low privacy burden 5%. Scores are planning aids. Authorization or privacy failures veto a candidate.

| Candidate | Value | Error | Feasible | Academic | Evidence | Privacy | Weighted /5 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Reviewed two-date balances | 4 | 5 | 3 | 5 | 2 | 4 | 4.10 |
| Spreadsheet and checklist | 4 | 3 | 5 | 2 | 3 | 5 | 3.45 |
| Evidence challenge only | 4 | 4 | 4 | 3 | 2 | 3 | 3.55 |
| Larger hosted model only | 3 | 2 | 3 | 2 | 2 | 2 | 2.40 |

The ledger scores well because its arithmetic can be tested independently and replayed. Its data availability is unproven. If value and error reduction both fall to 2, its score drops to 2.85 and the challenge workflow leads. For a small firm with few changes, spreadsheet setup is likely cheaper. A general AI assistant may suffice for qualitative summaries, but require the same history and independent scoring. Ignition, ScopeStack and Productive offer stronger substitutes for existing billing, SOW preparation and operations respectively (PDF p.4). File 02 also documents closer technical prototypes. No exclusivity or verified market demand is claimed.

## Research contribution and use of this package

A testable contribution is a paired benchmark where a late amendment changes the justified allocation while the original request stays fixed. Require exact source links and measure both wrongful extra recommendations and missed extras. Add two supporting features only: a challenge view with charge-weakening evidence and a replay showing what changed. A coverage map should identify terms that are countable, countable after human definition, or qualitative. No new graph database is required.

Read 02–04 for competitors, prior art and code gaps. Use 05 for decisions, 06–07 for experiments, 08 for pilot economics and 09 for sequencing. Give 10 to the next engineering agent with the repository. File 11 contains citation leads. Files 12–13 evaluate export opportunities independently of treaty activation. The PDF cited sources are identified as such; their current legal status, prices, licensing and bibliographic details need independent checks. No new systematic search, patent clearance or participant research was conducted.

## Seven-minute defense

1. Minute 1. Ask why four extra rounds may be partly covered.
2. Minutes 2–3. Show an actual request with unknown history and the isolated March example. Switch the knowledge date, then the effective date.
3. Minute 4. Show why a warranty defect is a separate obligation. Demonstrate a rejected unsupported correction with a test.
4. Minute 5. Contrast 16 evidence-bearing retrieval cases with 11 correct decisions out of 20. Explain the small sample.
5. Minute 6. Show the manual approval path separately. The preview has no billing effect.
6. Minute 7. State what would falsify the thesis and ask an examiner to predict the next balance.
