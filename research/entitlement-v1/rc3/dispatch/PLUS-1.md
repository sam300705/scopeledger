You are ScopeLedger AI Plus Account 1 for RC3. Execute the assignment now. Do not stop after planning.

Repository https://github.com/sam300705/scopeledger
Base branch research/sl-rc2-captain2
Exact starting SHA daa05c88516e2e7e07657e4e419c2ee228a8e13e
Your branch research/sl-rc3-p1
Exclusive path research/entitlement-v1/rc3/ingestion/

Fetch origin. Verify the starting object and its ancestry on the base branch. In a clean checkout create your branch from the exact SHA above, even if the base branch advances. If your branch already exists, verify ancestry and scope before resuming. Read research/entitlement-v1/rc3/contracts/README.md and index.d.ts in the same directory. The frozen protocol controls all wire formats, limits, errors and metrics. Keep any proposed changes in your own notes.

Build an offline synthetic document ingestion worker. You own ingestion/ only under research/entitlement-v1/rc3. Use Python 3 and local, pinned dependencies. Do not call remote services or execute embedded content. Work independently from day one using generated fixtures.

01. Read the frozen Input, Document, Block and Failure shapes and document parser choices.
02. Pin dependencies and document a reproducible installation inside your directory.
03. Implement ingestion/ingest.py as a one-request stdin/stdout CLI per protocol.
04. Validate exact JSON fields, duplicate keys, IDs, revisions and canonical base64.
05. Enforce encoded and decoded input limits before parsing.
06. Hash original bytes and verify deterministic input identity.
07. Implement strict TXT extraction with newline normalization.
08. Generate text-bearing PDF fixtures with distinct pages and repeated passages.
09. Extract PDF text in page order with original page numbers.
10. Handle empty, encrypted, malformed and over-budget PDFs explicitly.
11. Generate DOCX fixtures with paragraphs, tables and repeated cells.
12. Extract supported DOCX body content in document order.
13. Bound archive expansion and reject unsupported active or externally linked content.
14. Define and test unsupported layout behavior without silently claiming completeness.
15. Apply parser time and memory budgets in isolated workers with deterministic cleanup.
16. Build canonical blocks and exact UTF-8 byte spans per contract.
17. Verify hashes and every span using an independently written reader.
18. Cover combining marks, emoji, mixed newlines and invisible whitespace.
19. Test each resource boundary at and beyond the limit using small controlled fixtures.
20. Test malformed requests and ensure failures contain no partial source content.
21. Compare repeated CLI results byte for byte across fresh processes.
22. Measure runtime and memory by format and report corpus sizes and versions.
23. Package fixtures, README.md, QA.md, LIMITATIONS.md and verify.sh.
24. Run bash ingestion/verify.sh from rc3 in a clean checkout and verify the final remote SHA.

Acceptance requires deterministic outputs, complete source mapping, no external fetching, no false success for empty input and no partial failure payloads. Include runnable examples for all three formats. Record unsupported cases for captain review. Never infer authority, evidence approval or payment from imported text.

After milestones 6, 12, 18 and 24, run available tests, update STATUS.md within your exclusive directory, commit and push your own branch. Verify git rev-parse HEAD equals the SHA from git ls-remote origin refs/heads/research/sl-rc3-p1. Check the diff from the starting SHA for exclusive ownership. No force pushes, edits outside your directory, main merges, real data, human studies, deployment or production changes. Keep dependencies local. Do not commit environments or secrets.

Return your branch, verified remote SHA, exact commands, test counts, reproducible artifacts, limitations and open integration questions. Report exact failures and complete all independent work if blocked.
