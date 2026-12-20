% ScopeLedger AI
% Can we find the evidence and still get the decision wrong?

## A request arrives

An agency promised shipment tracking. The agreement excludes SMS notifications.

**“Can you add SMS tracking?”**

Which obligation applies? Who can approve the cost?

## Follow the evidence

1. Agency reviews the extracted agreement and publishes a version.
2. A request retains that version and its evidence.
3. A reviewer confirms or corrects the recommendation.
4. An authorized client decides on an exact proposal version.

## Study design

- Ten fictional contracts, six clauses each.
- Three training, three development and four test families.
- Twenty test requests across five balanced classes.
- Sixteen with evidence and four without.
- Previously inspected test split. Exploratory results.

## What changed with ranking?

|Method|Recall@3|Macro-F1|
|---|---:|---:|
|BM25|0.6250|0.1562|
|MiniLM|0.9375|0.5346|
|Fusion|1.0000|0.5346|
|Reranked|1.0000|0.5346|

Source — comparison-test.json, M1 through M4. Semantic variants also supply scores to the rules.

## Where the decision failed

**11 of 20** hybrid decisions matched the label.

Three of four included requests became “insufficient evidence.” Only one of four mixed requests was correct.

Whole-request rankings and item-level decisions use different queries.

## Rehearse the fallback

- Trace the SMS exclusion to the reviewed source.
- Repeat after provider unavailability using manual review.
- Compare the authorized recipient and another identity.
- Replay approval. Only one decision should succeed.

## What can we conclude?

Fusion found every labelled clause within three results on these 16 cases. The reranker produced no aggregate classification gain.

Next, collect independent labels on unseen families and isolate item retrieval from reasoning.

Study sources and citations are in the accompanying paper.
