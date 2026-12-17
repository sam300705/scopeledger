# ScopeChangeBench protocol

Test whether hybrid evidence retrieval plus inference improves macro-F1 and citation accuracy over simpler methods. Target 250–500 labelled synthetic cases. Store contract family, baseline hash, source anchors, message, atomic items, constraints, gold labels, supporting and conflicting clauses, ambiguity type and rationale. Require consent for de-identified real examples. Split by project and near-duplicate family before tuning. Two independent annotators label the evaluation subset. Preserve disagreement, Cohen’s kappa and adjudication. Freeze held-out hashes before final runs.

Use in_scope for evidenced inclusion, out_of_scope for exclusion or exceeded limits, partially_in_scope for mixed components, ambiguous for unresolved conflicts and insufficient_evidence for missing support. Never infer exclusion from omission. Evaluate E0 rules, E1 BM25, E2 embeddings, E3 reciprocal rank fusion (sum 1/(60+rank)), E4 rerank/NLI and E5 constrained LLM. Hold classifier fixed for retrieval comparisons. Ablate numerical constraints and reranking separately.

Authorize candidates against published versions. Check exact quotation and anchor before display. Reject unsupported outputs. Save run ID, baseline, summary, item and overall labels, evidence both ways, constraints, rationale, questions, missing facts, review flag, confidence score/status, candidates, provider/model, prompt/retrieval versions, latency and estimated cost separately from review. Use adapters with timeouts, bounded retries and manual fallback.

Record preprocessing, seed, thresholds, versions and raw predictions. Report per-class P/R/F1, macro-F1, Recall@K, MRR, nDCG, citation precision, unsupported claims, invented clauses, abstention coverage/error, calibration curves, correction frequency, p50/p95 latency and cost. Bootstrap by contract. Publish failure analysis and negative results. The first synthetic retrieval experiments are recorded in [ScopeChangeBench](../bench/README.md).

## Phase 5 · Scope analysis

The synthetic pilot uses provided item boundaries and approximated clause categories. Rules were adjusted on development data. The test families were used previously for retrieval evaluation. Treat results as exploratory. See bench/README.md for reproduction.

## Exploratory comparison

See bench/compare.ts and bench/results/comparison-{dev,test}.json. A logistic reranker fitted on training candidates tied hybrid fusion at macro-F1 0.600 on development and 0.535 on the previously inspected 20-case synthetic test split. Both achieved Recall@3 of 1.0 for cases with gold evidence on that split, yet in-scope recall was only 25%. The comparison uses three candidates per pre-split item. Treat these as pilot results. Fresh independent annotations and unseen families are needed before drawing generalization claims. The reranker remains experimental.
