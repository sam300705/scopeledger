# RC2 captain log

Verified clean research/sl-engine-lead at 430b9d32007844572cfa287bf565610125328b5e. Output research/sl-rc2-lead. Only public synthetic material. Keep RC1 immutable. No Plus branches at kickoff.

## Audit

RC1 V2 repeatedly scans all events per cap. Priority checks root shape without validating winner issuer. A withdrawn replacement should use verified receipt timing. Unrelated target rules should not invalidate a different target. RC1 binds the contract but has no cross-party signature quorum. Its API trusts in-memory assertions, its word ranking omits clause localization and its offline demo is limited to six scenarios. RC2 retains V1 and V2 ports, adds a separate party protocol and independent release gates. No commercial execution.

## CAP-R2-01–18

Extended V2 in authority/v2.mjs with chronological BigInt cap accounting and explicit priority checks. V3 in contracts/index.d.ts and orchestration/joint.mjs binds actors and distinct signers to scoped, time-bound parties with cumulative quorum conditions. Reuse frozen RC1 admission, chain verification and replay. An initial exhaustion example overdrew before reversing. The engine correctly blocked it. Rebuilt with consumption after reversal. From rc2 run node --test authority/*.test.mjs (36 passed), node benchmarks/mutations.mjs (8/8 detected) and sh typecheck.sh (strict V2/V3 passed). Next evidence retrieval and API.
