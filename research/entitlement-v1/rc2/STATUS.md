# RC2 captain log

Verified clean research/sl-engine-lead at 430b9d32007844572cfa287bf565610125328b5e. Output research/sl-rc2-lead. Only public synthetic material. Keep RC1 immutable. No Plus branches at kickoff.

## Audit

RC1 V2 repeatedly scans all events per cap. Priority checks root shape without validating winner issuer. A withdrawn replacement should use verified receipt timing. Unrelated target rules should not invalidate a different target. RC1 binds the contract but has no cross-party signature quorum. Its API trusts in-memory assertions, its word ranking omits clause localization and its offline demo is limited to six scenarios. RC2 retains V1 and V2 ports, adds a separate party protocol and independent release gates. No commercial execution.

## CAP-R2-01–18

Extended V2 in authority/v2.mjs with chronological BigInt cap accounting and explicit priority checks. V3 in contracts/index.d.ts and orchestration/joint.mjs binds actors and distinct signers to scoped, time-bound parties with cumulative quorum conditions. Reuse frozen RC1 admission, chain verification and replay. An initial exhaustion example overdrew before reversing. The engine correctly blocked it. Rebuilt with consumption after reversal. From rc2 run node --test authority/*.test.mjs (36 passed), node benchmarks/mutations.mjs (8/8 detected) and sh typecheck.sh (strict V2/V3 passed). Next evidence retrieval and API.

## CAP-R2-19–35

Checkpoint 4538f95079fc98802520e02640f6ff27e80c7a38 verified. Implemented exact UTF-8 clause anchors, constrained proposals, explicit opposing pairs, BM25, a local 16-dimensional latent semantic vocabulary and hybrid scoring. No pretrained weights were present. Offline model.py uses sklearn and NumPy only for regeneration. On 16 deliberately small public probes lexical top-1 was 13, semantic and hybrid 16. The vocabulary overlaps these examples. This is a development check only. A repeated-token test exposed token budgeting after deduplication. Moved the limit before deduplication. Session access rechecks the epoch after reading and links audit hashes in memory. Run node benchmarks/search.mjs and node --test authority/*.test.mjs security/*.test.mjs (70 passed). Next dashboard and independent integration.

## CAP-R2-36–44

Checkpoint 5526293fe6c061312b6fdb28489bda6e3e651348 verified. Built offline dashboard from 24 public cases. Timeline, selected actor and delegation paths, exact highlights, knowledge comparisons, follow-up questions and searchable scenarios. python dashboard/check.py passed across four widths including keyboard selection and suppression of balances on blocked cases. These are functional checks only. No accessibility certification or human testing.

## CAP-R2-45–47

Dashboard verified at be86d667c33a99b90c0e5211c711087119ccfec4. Imported Plus 1 snapshot 5316f24287cd1445fa5ba7d882efb4d5332e2709 and Plus 2 submission a8c03d24491fff5f4153153a8792d95f3364507c without editing either directory. Plus 1 passed 22 tests and 50,000 comparisons. Compared all 99 approved-for-review steps from 14 public histories with both reference and advanced FIFO allocation, including snapshot resumption. Ten blocked scenarios emitted no steps. Plus 2 historical reproduction passed. Its original V2 freeze e922cd26b09a2da029422c0b41734611c0e1e65f remains unchanged.

The first captain rerun flagged 5 normative and 6 exploratory cases. Required notice now precedes survival, controlling prohibitions remain operative, displacement checks the old root and interval, and a trusted within-contract applicability mismatch gives redacted clarification. The frozen rerun passed 350/351 normative and 37/40 exploratory with no P0, plus 20,000 pairs. Separate erratum and alternate-root probe passed. See release/assessment.json. Await final Plus 1 packaging review.

## CAP-R2-48–50

Integration verified at 8f7f8f67e972e77f862b418942eddb99d13a57ae. Added combined regression runner, technical review and reproducible synthetic candidate manifest. 134 combined tests passed. Release remains restricted pending the review items in README.md. The complete --full rerun was initiated separately.

## Captain 2 checkpoints 01–25

Inherited 1480a23ce3bd2776c752f6d81c008e106dfde141 passed bash check.sh. Verified RC1 ancestry and unmodified Plus 2 freeze. Integrated final Plus 1 32d84dff618836bfed90cae9970bb65cd6f35bd9 after its verification passed 23 focused and 136 baseline tests, 50,000 histories, 2,792 checkpoints and 36 mutations. Plus 2 stays at a8c03d24491fff5f4153153a8792d95f3364507c. Added precise redacted evidence requests and five regressions. Full gate now includes accounting mutations. Assessment expectations unchanged.

## Captain 2 checkpoints 26–30

Full acceptance exited zero at 9573a5a2b7e8a909d6836a47993a023d67d002d4. See release/REVIEW.md. RC3 contracts and captain plan are separate from RC2. Keep the three exploratory cases open for policy review.
