# First independent retrieval run

Frozen captain 8d3574910489d2f63be463bdb4e043c74591d854 against Plus 2 51cade40f319229e56f14314d385bad7358ea67d after checksum verification. Raw ordered results in first.json. Candidate code and constants frozen before opening the corpus. Run node release/score.mjs path/to/assurance/index.mjs for replication.

330 queries, 270 answerable. Mean recall@3 0.833333, MRR@3 0.710494. Zero invalid-hit queries. Thirty of 60 negatives returned hits. The six full-recall families plus literal cover roles, exceptions, amendments, dates, amounts and Unicode. Repeated templates are correlated. Do not infer general accuracy or safe abstention.

All 30 paraphrases missed. For example, send back and recover the purchase price did not match return and refund. Joint requests averaged half coverage because near-duplicate matches to one right displaced complementary passages. All absent-action negatives matched incidental actor and item names. All unrelated negatives abstained. Keep suggestions visibly provisional. Future work should separately evaluate predicate matching, phrase semantics and diversity with fresh unseen families. No post-score tuning in this candidate.
