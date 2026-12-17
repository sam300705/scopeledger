# ScopeChangeBench 0.1.0

This is a synthetic retrieval pilot. Ten fictional software agreements contain six clauses each. Each has five requests, one for each target class. Cases preserve request text, atomic items, expected evidence IDs, rationale, ambiguity type and a class label. Constraints remain in source text. Labels are provisional and have no independent annotator agreement.

## Reproduce

Run from the repository root with Node 22.13+ and the pinned pnpm.

```sh
pnpm install --frozen-lockfile
pnpm exec tsx --test tests/retrieval-bench.test.ts
pnpm run bench dev
pnpm run bench test
```

The runner also accepts train. New reports go to outputs/scopechangebench. Reference runs are in results. Each stores runtime, lockfile and dataset hashes, retrieval configuration, baseline hashes, embedding times, per-case rankings and query latencies. Repeatability applies to rankings. Machine timings vary. The same MiniLM encoder, ranking code and parameters power browser and benchmark. E0 counts unique overlapping tokens, E1 uses BM25, E2 uses dense cosine and E3 applies reciprocal rank fusion. Cases are ranked against their own agreement only.

The split is by contract family. Train contains store, dispatch and learning. Development contains appointments, reporting and support. Test contains identity, property, inventory and publishing. No model training occurs. CI runs development only. The dataset validator checks IDs, evidence references and identical normalized clauses across splits. The SHA-256 manifest fixes the dataset before evaluation. To extend, version the data, review near-duplicates and splits manually, freeze a new manifest and preserve prior runs. Do not tune on the published test cases.

## Reference test results

|Method|Recall@1|Recall@3|MRR|nDCG@3|Empty on missing evidence|
|---|---:|---:|---:|---:|---:|
|E0 overlap|0.531|0.625|0.750|0.648|4/4|
|E1 BM25|0.531|0.625|0.750|0.648|4/4|
|E2 MiniLM|0.688|0.938|0.969|0.924|3/4|
|E3 fusion|0.688|1.000|0.969|0.967|3/4|

For each of 16 cases with evidence, recall is the fraction of gold clause IDs present at the cutoff. Average across cases. MRR uses the first relevant rank, scoring zero for no hit. nDCG uses binary relevance and logarithmic discount. The four missing-evidence cases are scored separately by whether retrieval returned zero candidates. This measures silence, not classification accuracy. Query latencies exclude model and index creation, UI, network and D1 verification.

The conflict in identity-4 requires both the security appendix and the sign-in schedule. MiniLM placed one clause fifth. Fusion brought it to third. On property-1 the hybrid result ranked a photograph count limit ahead of the gallery deliverable. On inventory-5 both semantic methods returned the barcode clause for a shelf-label printing request. No gold clause covered printing. These examples show why a reviewer needs original terms and why ranking alone cannot decide scope.

Only four test families and six clauses per family make this an engineering smoke test. Similar case structures, fixed clause ordering, synthetic language and provisional labels limit generalization. The dataset is below the 250–500 case research target. Independent annotation, larger realistic agreements, leakage review, calibrated abstention, E4 reranking/NLI, E5 classification, cost and human correction studies remain future work. No accuracy or commercial benefit is established by these results.

## Scope classification

Run `pnpm run bench:classify dev` or `pnpm run bench:classify test`. Reports under outputs/scopechangebench include per-case predictions, cited IDs, five-class macro-F1 and pooled citation precision and recall. Reference runs are in results/classification-*.json. Input uses supplied item splits and heuristic clause categories. This evaluates local rules and retrieval together, excluding decomposition, human review and hosted inference.

## Controlled retrieval and classification comparison

Run `pnpm run bench:compare dev` or `pnpm run bench:compare test`. The fixed training families supplied 37 candidate examples. M0 uses every term and deterministic rules. M1 uses BM25, M2 uses MiniLM, M3 uses reciprocal rank fusion and M4 reranks the same fused pool with logistic regression. The features are an intercept, reciprocal keyword and semantic ranks, cosine score and presence in both rankings. Training uses 800 full-batch steps, learning rate 0.4 and L2 coefficient 0.01 excluding the intercept. This is relevance scoring. Natural-language inference and generative model comparisons remain open.

Recall@3 uses the original request and excludes cases without gold evidence. Classification uses supplied atomic items with up to three candidates per item in M1–M4. M0 and M1 omit cosine signals in the reasoning rules. Categories are approximate. The app can inspect six candidates per item. M3 and M4 both achieved 0.600 development and 0.535 test macro-F1. Both retrieved all gold references within three ranks on the 20-case test split while recognizing only one of four in-scope requests. The split has been examined previously and is exploratory. Reranking remains experimental.
