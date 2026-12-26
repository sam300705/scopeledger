# RC5 shared ports · v1

The companion index.d.ts imports the frozen RC3 types. All interfaces are for public synthetic research. For partner work read the files with git show from the planning commit. Keep owner implementations self-contained at the common RC4 starting SHA.

## Knowledge graph

From rc5 run python3 knowledge/build_graph.py. One UTF-8 JSON GraphRequest on stdin, one GraphResponse on stdout. Use version rc5.knowledge.1. The captain authorizes the scope before the call. Each document is a successful RC3 Document with canonical text and ordered blocks. Require valid millisecond UTC timestamps ending in Z. Use only records effectiveAt <= T and recordedAt <= K. Withheld records must not contribute nodes, links, warnings or content. Preserve revisions separately. Reject conflicting duplicates. Use stable IDs and deterministic ordering.

Every node and edge needs exact citations. Each quote equals the original canonical UTF-8 slice [startByte,endByte) for the named sourceId and revision. Every edge endpoint must exist. Preserve unresolved references as warnings. Plus 1 documents kinds, attributes, warning and reason codes and budgets in its schema. Invalid input or exhausted resources return only version, ok false and reason. No partial graph. Set authority false on every success. Graph proposals cannot approve a term or establish a balance.

## Retrieval and evaluation

Use Node 24 ESM. The captain exports synchronous retrieve from retrieval/index.mjs. Plus 2 exports synchronous evaluate(retrieve) and detailed(retrieve) from assurance/index.mjs. Adopt the exact RC3 protocol in ../../rc3/contracts/README.md and index.d.ts relative to this directory. evaluate returns the original seven-field Report. detailed returns report, metrics, families and ordered details with raw valid hits and failure categories. Additional metrics belong in detailed only.

A callback receives only query, passages and k. Each preauthorized passage contains id, revision, startByte, endByte and text. Return at most k unique exact identities without text. Empty list means abstention. No mutation, hidden records, labels or network calls. Preserve RC3 limits including 512 query bytes, 500 passages, 1 MiB combined text and k in 1–10. Score at k=3. Treat malformed responses as failures. The captain may prepare embeddings separately before synchronous calls. Disclose preparation costs and never use withheld content to build an index.
