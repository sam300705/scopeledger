# RC3 independent retrieval study

Which authorized clauses support a requested contractual entitlement, including clauses that deny it? Rank exact source identities, not answers. Each call is an independent synthetic contract with six passages. A negative asks about an absent topic. A joint request needs both specified clauses. No inference from silence.

Seed 73129. In declaration order generate 30 variants per family using five parties crossed with six goods. Shuffle each pool by descending Fisher-Yates with a continuous unsigned 32-bit LCG (1664525 x + 1013904223, modulo 2^32, remainder for index). No training split. Families literal, paraphrase, roles, exception, amendment, dates, amounts, unicode, joint, absent, unrelated. First eight have one gold each, joint two, last two zero. Total 330 including 60 negatives. Gold follows authored clause positions before shuffling. Preserve exact Unicode.

At k=3 average within-query gold coverage and first reciprocal rank over 270 answerables including misses. Count negatives with any returned hit even on invalid nonempty lists. Count invalid calls once with zero credit for exceptions, changed inputs or invalid lists. Leakage or any invalid call fails acceptance. Separate abstentions, incomplete support, wrong hits and negative false positives. No accuracy cutoff.

This is a deterministic stress sample with repeated templates, artificial identifiers and small pools. Cases are correlated. No human adjudication, real contracts, population estimates, legal conclusions or authorization claims.
