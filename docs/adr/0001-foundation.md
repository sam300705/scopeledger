# Foundation decisions

1. Retain React, Vinext and a modular Worker with D1. Local CI and D1 reads passed. Separate services would split transactional state. Revisit parsing isolation after resource and format tests.
2. Keep hosted identity private. Select managed OIDC over password storage for independent access. Map issuer and subject to immutable users. Never join accounts automatically on matching email. Selection awaits recovery, cost, region and retention review.
3. Use keyset pages over offsets so inserting new events leaves older page boundaries stable. Keep the #2 cursor tuple. Defer its schema changes until reviewed.
4. Keep D1 authoritative over private R2 and derived lexical/vector indexes. Benchmark FTS5 availability and Vectorize isolation before selection. A vector hit alone cannot establish scope. Defer graph infrastructure until measured benefit.
