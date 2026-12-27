# ScopeLedger RC6 · Evidence sufficiency

**Final decision — hold RC6.** [Captain audit and reproduction](audit/README.md) · [Independent assessment](assurance/ASSESSMENT.md)

[Historical candidate freeze and handoff](release/REVIEW.md)


Start from the dispatch commit on research/sl-rc6-lead, directly above RC5 6f787480b1444e8fff0fa200f7d3bd9e4c829ee2. Use sam300705/scopeledger. Keep RC3 as the comparison baseline and RC5 on hold. Research only, offline synthetic inputs. No customer data, real decisions, external inference, main merges or deployment. Never edit prior releases.

| Owner | Branch | Exclusive RC6 paths | Planned effort |
|---|---|---|---|
| Captain | research/sl-rc6-lead | All except partner directories | 60% |
| [Plus 1](dispatch/PLUS-1.md) | research/sl-rc6-p1 | evidence/ | 20% |
| [Plus 2](dispatch/PLUS-2.md) | research/sl-rc6-p2 | assurance/ | 20% |

Effort shares are estimates. Each role can start independently. Use the assigned branch at the dispatch commit, verify ancestry and path ownership before resuming. Never pull another role's moving branch. Commit tested checkpoints, record commands, actual counts, failures and limitations in your directory's STATUS.md. Push only your assigned branch when authorized, verify its SHA with git ls-remote and return the SHA and reproduction commands. Never force push.

## Interfaces and sequence

Node 24 ESM, synchronous, no network. Use Query, Passage and Hit from ../rc3/contracts/index.d.ts. Valid queries have nonempty text, unique passage keys with exact UTF-8 ranges and k=3. Each input contains only one authorized scope. Do not mutate inputs. Captain exports retrieve(query) from retrieval/index.mjs returning zero to three unique exact Hit objects in rank order. Empty array means abstain. Plus 1 exports inspect(query, rankedHits) from evidence/index.mjs returning {status, reasons}, where status is complete, insufficient or ambiguous and reasons is a sorted unique array of stable string codes. Complete requires at least one hit. Invalid or unknown inputs must never yield complete. Use doubles until dependencies arrive.

Captain imports the reviewed Plus 1 tree unchanged, tests on separate development examples and pins the entire executable tree, dependencies and model checksums before any blind data access. Plus 2 freezes benchmark, labels and scoring independently before viewing candidate code. Exchange only pins until both freezes. Keep benchmark material private to the Plus 2 session until candidate freeze. If either side sees the other's work early, mark results diagnostic and replace the affected holdout. Never tune against the frozen study.

## Decision

Use the six RC5 thresholds in ../rc5/release/REVIEW.md on fresh cases, using unrounded scores and RC3 for paired comparisons. A serious regression is an absolute loss greater than 10 percentage points in family recall or increase greater than 10 points in family false hits, with at least 20 relevant cases per denominator. Flag smaller groups separately. Require zero invalid citations, scope leaks or replay mismatches. Missing evidence means hold. Passing only permits further research review. Retrieval cannot authorize a grant or financial action.
