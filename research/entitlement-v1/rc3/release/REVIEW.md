# RC3 synthetic technical review

**Recommendation** — Continue isolated research. Hold pilot and production use. The parser, scoped storage, controlled term interpretation, RC2 checks and offline review now form a reproducible synthetic workflow. The independent search failures make automatic interpretation unsafe.

## Evidence and independent checks

| Check | Observed |
|---|---|
| Captain suite | 36 tests including three document journeys and 1,000 seeded replay histories |
| Plus 1 | 30 worker tests including supported layouts, malformed files and limits |
| Plus 2 | 24 harness tests, 15 detected mutations, byte-identical frozen replay |
| Retrieval | 330 queries, 83.33% mean recall@3, 0.71049 MRR@3, 30/60 negative queries returned hits, zero invalid calls |
| Browser | Chromium offline at widths 320, 390, 768 and 1280, keyboard selection, exact passage highlighting, redacted export digest and blocked quantities |
| RC2 | 140 combined tests and historical regression, with four inherited scoring exceptions documented in ../rc2/release/REVIEW.md from the RC3 root |

The frozen corpus is separate from the small captain probes. See RETRIEVAL.md for failed families. The offline demo joins two Atlas knowledge states only after building each under its own review. Atlas r2 and Beacon r1 are separate synthetic inventories. A revised agreement is an independent example, not an inferred supersession of r1.

## Performance observations

Node 24.22.3 on Linux. Run node release/profile.mjs from rc3. One warmup per workload. Retrieval measured 11 calls over 500 repetitive 1,920-byte passages. The local median was 18.42 ms and maximum 19.26 ms. Five runs per format included synthetic file generation, worker startup, parsing, in-memory SQLite, review and allocation. Median times were TXT 72.82 ms, PDF 254.75 ms and DOCX 96.07 ms. Node process high-water RSS rose from 58,188 to 63,004 KiB across the combined run. It excludes child processes. See ingestion/measure.py for worker measurements. Results are hardware and workload dependent. These small samples do not establish service capacity.

## Decisions and boundaries

- The frozen public document protocol limits file and extraction sizes. Review additionally caps visible documents at 64, blocks at 500 and contradiction pairs at 1,000. Cite extracted UTF-8 text, not binary byte positions. Parser success cannot establish layout fidelity. OCR, complex Word features, invisible PDF overlays and visual order require further review.
- Accept only the fixture grammar exemplified in lab/examples.mjs. Rule, precedence and inventory statements are mandatory. Allow and Deny clauses are root assertions in the explicitly reviewed synthetic fixture. Unsupported clauses, repeated source identities, ambiguous dates, disconnected supplements, missing predecessors and cycles block calculation. A supplement adds terms. It never silently displaces an earlier one. Determining actual signing authority and general amendment precedence remains open.
- Both date cutoffs filter document visibility. Recorded acts use distinct calendar dates at noon UTC inside the admitted period. The resolver requires a compatible explicit policy. This adapter supports round grants within a single period. It displays expired units from lot state but does not infer expiry, carry or conversion rights across periods. Authority and allocation must agree at every prefix.
- The editor attests the whole supplied snapshot, not individual natural-language interpretations. Approval is represented by a stored hash of inventory, policy, scope, cutoffs and generation. Any inventory change invalidates the current review. A pending import conservatively prevents approval even when investigating earlier history. Editor metadata can reveal import counts. Treat it as privileged.
- The access provider, filesystem, rendering callbacks and process are trusted. The epoch is rechecked before publication or response. No persistent search cache. The ledger experiment uses SQLite WAL and controlled interleaving. Atomic rollback and reopen do not establish resistance to coordinated edits, process death, disk failure or distributed writers. Reset is a synthetic test operation only.
- Failure or abstention never produces a zero balance in place of missing evidence. The export contains hashes and review metadata, not a restorable database. Hashes can still enable linkage. Only use synthetic sources. Browser checks are functional, not accessibility certification.

## Requirements before any human pilot

1. Resolve the inherited continuity and survival questions and specify authority to approve evidence, allocate lots and supersede terms.
2. Evaluate predicate matching, paraphrase handling and multi-source retrieval on a new independently frozen sample. Define acceptable error and abstention limits before measurement.
3. Independently check parsing fidelity, citation accuracy and interpretation against reviewed reference documents. Define unsupported-layout escalation.
4. Establish identity, access, data handling, deletion, incident response and audit procedures. Validate recovery and deployment isolation separately.
5. Obtain explicit pilot authorization, study protocol, consent and privacy review before recruiting or collecting data. No study or operational deployment was performed.
