# Finding the clause is only half the decision

## Evidence retrieval and scope classification in fictional software agreements

**Exploratory paper • ScopeLedger AI • ScopeChangeBench 0.1.0**

### Abstract

Can an agency infer contractual coverage when a search system surfaces every relevant clause? In four previously inspected synthetic test agreements, hybrid ranking returned all labelled evidence within three results for all 16 evidence-bearing requests. Yet the corresponding item-based pipeline classified only 11 of 20 requests correctly. A fitted reranker gave the same aggregate scores. These observations motivate measuring retrieval, citation and decision quality separately before letting a recommendation affect pricing.

### Setting and prior work

An agency may receive a request that combines a promised feature and an excluded addition. A reviewer needs the governing version and supporting language for each part. BM25 [1] can match exact contractual terminology. MiniLM [2] is the basis of the sentence encoder used here [3]. Reciprocal rank fusion [4] combines ranked lists without putting lexical and cosine scores on a common scale. We ask whether higher evidence coverage accompanies better five-class decisions in this specific workflow.

### Design

At feature branch commit 415ca97, ten fictional families each supply six clauses and five requests, one per label. Three families train the experimental reranker (37 candidate examples), three support development, and four supply 20 test requests. Test families are identity, property, inventory and publishing. Each request searches its own agreement. The runner checks the frozen data digest before inference. Test labels enter scoring only. Earlier inspection rules out a confirmatory interpretation.

**Figure 1. Two measurements share a contract but use different query units.**

    Reviewed contract ──► six eligible clauses
                           ├─ whole request → ranks → Recall@3
                           └─ supplied items → candidates per item
                                 → rule findings → combined decision
                                 → cited IDs and five-class scores

Whole-request recall averages the fraction of gold IDs found in the top three per evidence-bearing request. Four empty-gold cases are evaluated separately. The decision experiment uses supplied item boundaries and categories approximated from text. M0 sees every term. M1 uses lexical candidates. M2–M4 also provide semantic signals to the rules, so M1 versus M3 changes more than ranking. M4 reorders fusion candidates with logistic weights fitted on training families. Macro-F1 averages five class F1 values equally. The comparison runner counts distinct cited IDs per request against the gold set.

### Results

**Table 1. Test comparison from bench/results/comparison-test.json.**

|Method|Recall@3|Accuracy|Macro-F1|Citation precision|
|---|---:|---:|---:|---:|
|M0 All terms|—|0.30|0.2133|1.000|
|M1 BM25|0.6250|0.25|0.1562|1.000|
|M2 MiniLM|0.9375|0.55|0.5346|0.824|
|M3 Fusion|1.0000|0.55|0.5346|0.875|
|M4 Reranked|1.0000|0.55|0.5346|0.875|

Fusion increased mean retrieval recall by 6.25 percentage points over dense search. Both returned no candidate on three of four empty-gold requests. M1's perfect citation precision accompanied citation recall of just 0.2083. M3 cited 14 of 24 gold references across cases, with 16 citations in total. The separate classification runner reports 0.8235 precision using up to six candidates per item instead of three. Keep that result separate from M3.

**Figure 2. Correct M3 decisions out of four per class. Each filled square is one case.**

    In scope                ■□□□   1
    Out of scope            ■■■□   3
    Partially in scope      ■□□□   1
    Ambiguous               ■■□□   2
    Insufficient evidence   ■■■■   4

### Failure analysis and implications

Property-1, inventory-1 and publishing-1 were labelled in scope but predicted insufficient evidence. Two mixed requests became ambiguous and one became insufficient evidence. A search hit alone cannot establish whether an obligation applies. Whole-request retrieval success also cannot establish that the same clause reached every item. Inspect item rankings before attributing an error to reasoning. Keep the human review gate and show original clauses before issuing a proposal.

### Limitations and next experiment

One changed case moves class recall by 25 percentage points. Four test families provide little basis for estimating cross-agency variation. Synthetic balance, provisional labels, short agreements and supplied segmentation limit external validity. No independent agreement, time saving, willingness to pay or legal effect was measured. Freeze fresh families and two independent reviews before comparing fixed candidates with and without an entailment model. Report disagreement, adjudication, per-family paired effects and citation errors. Evaluate automatic decomposition separately.

### References and reproducibility

1. Robertson and Zaragoza (2009). The Probabilistic Relevance Framework: BM25 and Beyond. https://doi.org/10.1561/1500000019
2. Wang et al. (2020). MiniLM: Deep Self-Attention Distillation for Task-Agnostic Compression of Pre-Trained Transformers. https://arxiv.org/abs/2002.10957
3. Model card for the ONNX conversion. https://huggingface.co/Xenova/all-MiniLM-L6-v2
4. Cormack, Clarke and Buettcher (2009). Reciprocal rank fusion outperforms Condorcet and individual rank learning methods. https://doi.org/10.1145/1571941.1572114

Study inputs and code are in bench/. See the accompanying recovery guide for commands and the distinction between the two citation reports. Diagrams are original. No customer screenshots or signatures are included.
