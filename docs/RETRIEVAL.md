# Finding contractual evidence

Open **Evidence vault**, choose the project and select a published version. In **Find evidence**, enter a client request or a short phrase, then select **Search clauses**. Hybrid is the default. Keywords runs without a model. Meaning uses semantic search only. A linked request opens its historical version. Check the version and effective date before interpreting results, especially for scheduled or historical versions.

Each passage shows its reviewed category, exact text, contributing ranks, file revision and source anchor. Expand Source details to inspect clause and version IDs and the original file digest. Download the original to check context. A highly ranked exclusion can be just as relevant as a deliverable. A match does not give approval or prove contractual inclusion. No match is inconclusive.

## How retrieval works

1. Search operates on the selected published snapshot, limited to 150 terms and 60,000 characters. Ignore decisions, retired terms, other versions and drafts are outside that set.
2. Keyword ranking computes BM25 directly on that small corpus (k1 1.2, b 0.75). Unicode normalization, lowercasing and a short English stop list precede token matching. Term counts and document frequencies are local to one snapshot.
3. On first semantic use, a browser worker loads about 34 MiB of same-origin assets. Quantized all-MiniLM-L6-v2 embeds both query and passages. Chunks contain up to 254 WordPieces with 32 tokens of overlap. Pool token states, normalize to 384-dimensional unit vectors, then use maximum chunk-pair cosine. The 0.24 floor is a heuristic, not calibrated confidence.
4. For each distinct clause, sum 1/(60 + one-based rank) over the top 20 unique results of each method. Ties use clause ID. Show up to eight results. If the worker fails or exceeds 60 seconds, hybrid explicitly falls back to keywords. Semantic-only mode reports unavailability.
5. POST /api/retrieval?workspace=…&project=… accepts version and up to ten unique clause IDs. The Worker reauthorizes the organization and project, checks publication and snapshot membership, and verifies source ID, anchor and exact quotation against the ready extraction in D1. A mismatch rejects the entire result. The server returns fresh text, anchor, filename, revision and digest. It does not attest to the relevance score or legal meaning.

Search text and vectors stay on the device. The application already retrieves authorized source data from D1. Search submits selected IDs for verification. No third-party inference calls or persistent vector cache are required. A dedicated worker ends on leaving the version. A new version gets a new index. If access changes, subsequent verification must succeed before displaying new hits. Already displayed records are subject to the application's normal refresh behavior.

## Deployment notes

pnpm run dev and pnpm run build generate public/retrieval-v1 from pinned npm dependencies. scripts/retrieval-assets.mjs checks model and tokenizer SHA-256 values against the vendored manifest before copying. Serve the generated worker, module, ONNX file, license notices and WebAssembly binary from the application origin. Do not cache authenticated evidence responses. Check applicable content security policy, asset limits and cold-load latency on staging. Only local builds and Chromium have been verified.

The model package supplies static files. Its optional Transformers runtime is excluded to avoid a second inference engine and an older native image library. The selected WebAssembly runtime works without protobufjs postinstall scripts. Model provenance is documented in the package notice. English synthetic examples are the only evaluated language and domain. There is no hosted Vectorize binding or persistent FTS index. Revisit server indexing before raising pilot limits.
