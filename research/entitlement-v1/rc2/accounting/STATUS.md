# RC2 accounting · synthetic only

Verified base 430b9d32007844572cfa287bf565610125328b5e, research/sl-rc2-p1. Only research/entitlement-v1/rc2/accounting/. Verify tip, scope and clean status before resuming.

01–02 and compatibility foundation complete. node compatibility.mjs passed 20,125 corrected comparisons, two old zero-unit differences and TIE-1 reproduced. node --test ../../evaluation/*.test.mjs ../../reference-balance/*.test.mjs passed 136. See MODEL-V2.md for explicit experimental assumptions. Next implement buckets, corrections, expiry and precision, then history, snapshots, storage, independent assurance, visualization and final integration review. No captain contract acceptance assumed.

03–05 and 10 implemented. node --test accounting.test.mjs passed 10. Two heaps manage open capacity and expiries. Conversion undo is separately gated. Precision requires explicit scale and exact time ratios. Next add snapshot and historical reconstruction with stale-prefix rejection.

06–07 and 15 complete. node --test *.test.mjs passed 14. Reviews must bind both cutoffs and source revisions. Incremental assumes a trusted suffix. Use resume for replaceable evidence. Next exercise local transaction failures.

08–09 passed with 22 focused tests total. Two WAL connections observed committed reads and writer lock conflict. Exceptions at four boundaries followed by reopen reproduced atomic publication and retry. Process death and power loss untested. Next build differential oracle and generated checks.

11–12 complete. node properties.mjs seed 6029825 passed 50,000 comparisons (20,479 accepted, 29,521 rejected), 2,792 checkpoint checks. No mismatches. Benchmark running. Next mutation checks and documentation.

13–17 complete. ./verify.sh passed 23 focused and 136 baseline tests, 20,125 compatible cases, 50,000 RC2 histories and 36/36 mutations. First two surviving mutations now covered. node --expose-gc --max-old-space-size=8192 benchmark.mjs completed 250,000 events. Trusted suffix median improved from 1865.57 to 290.85 ms after reducing checkpoint copying. See PERFORMANCE.md and INTEGRATION.md. Next finalize QA and review delivery scope.

18 complete. Acceptance met for the isolated campaign. 01–18 delivered including QA.md, LIMITATIONS.md, README.md and ./verify.sh. All checks above passed. No open corrected RC1 discrepancies or surviving mutations. Only historic baseline defects reproduced. No shared API, authority implementation or production release requested. Next action for the captain is to review explicit accounting policies, evidence binding and proposed local types before any integration. Verify the branch tip with git rev-parse HEAD and git ls-remote origin refs/heads/research/sl-rc2-p1. Earlier next actions above form the chronological work log.
