# ScopeLedger RC7 · Recover supported answers

[Checkpoint 15 complete · Hold Candidate 1](audit/README.md)

[Candidate 1 handoff, stage results and historical limitations](diagnostics/README.md) · Independent replay complete. See the final audit above.

RC6 missed all 2,160 supported questions before inspection. A zero false-hit rate from universal abstention is unacceptable. RC7 must measure how often relevant evidence reaches inspection, how often the inspector recognizes sufficient evidence and what the final retriever actually returns.

Start from the common RC7 dispatch commit directly above audited RC6 54d89b215172b4fdb29130c1d67910e20e6c7e55 in sam300705/scopeledger. Use only your assigned branch. Estimates include integration and audit effort.

| Owner | Branch | Exclusive paths under research/entitlement-v1/rc7 | Effort |
|---|---|---|---|
| [Captain](CAPTAIN.md) | research/sl-rc7-lead | Everything except evidence/ and assurance/ | 70% |
| [Plus 1](dispatch/PLUS-1.md) | research/sl-rc7-p1 | evidence/ | 15% |
| [Plus 2](dispatch/PLUS-2.md) | research/sl-rc7-p2 | assurance/ | 15% |

Check ancestry and changed paths before resuming. Keep prior releases immutable. No moving partner merges on individual branches. Work offline with synthetic data, no customer documents, external inference, payments, production access, main merges or deployments. Test and commit each checkpoint. Record commands, counts, failures, limitations and handoff instructions in your own STATUS.md. Push assigned branches when authorized, respecting the Plus 2 embargo. Verify remote SHAs. No force pushes.

## Shared contract

Read [contracts.d.ts](contracts.d.ts) and the RC3 types it imports. Use Node 24 synchronous ESM, named exports, JSON data, no input mutation or persistent cross-request state. Queries contain one authorized scope, k=3, at most 500 unique passages, 1 MiB total UTF-8, 512 query bytes, RC3 ASCII IDs and revisions. Hits must reference exact source byte ranges, never reconstructed text. Keep adverse evidence in the original pool.

Captain exports retrieve(query) and trace(query) from retrieval/index.mjs. The ranked shortlist contains up to 12 distinct input hits and can include distractors. Inspect every nonempty shortlist. A complete inspection selects one sufficient subset of one to three shortlisted hits. Final results must equal that subset in shortlist order. Every other outcome returns no final hits with a reason. Only an empty shortlist permits a null inspection. Trace is diagnostic. Only retrieve is scored for release. Plus 1 exports inspect(query, shortlist) from evidence/index.mjs. Plus 2 can pass a known sufficient set directly to inspect to isolate inspection errors. The inspector still receives the original full query. No component sees expected labels or case IDs.

## Freeze order

Plus 1 publishes its verified implementation. Captain integrates it unchanged and freezes the full candidate, dependencies and checksums before seeing any independent cases. Plus 2 independently freezes protocol, inputs, labels, scorer and runner before candidate access. Exchange only commit pins until both are frozen. Record early exposure and replace compromised holdouts. Once exposed, a study is diagnostic for future candidates. Never tune a frozen candidate.

## Precommitted acceptance criteria

Use unrounded counts, first-run RC3 as paired baseline and fresh blind cases only. All criteria are required. A pass permits research review only.

1. Recall@3 at least 90% on answerable questions, counting any gold hit.
2. Recall no more than 2 percentage points below RC3. Report the signed difference. This replaces RC6's impossible five-point gain at a 100% baseline.
3. Mean reciprocal first gold rank at least 80% on answerable cases, misses zero.
4. At least 80% of multi-source answers contain every passage of one valid set.
5. At most 5% of unsupported queries return any hit.
6. No family with a recall loss or false-hit increase strictly above 10 points versus RC3 for the corresponding denominator of at least 20. Report smaller groups.
7. Zero invalid or foreign citations, duplicate hits, input mutations, runner failures, trace disagreements or replay mismatches. Missing evidence forces a hold.

Report complete-set coverage in the shortlist, inspector outcomes on known sufficient sets, final recall and unsupported hits separately by language, family and evidence count. Include all cases. Never claim a retrieval result authorizes an action.
