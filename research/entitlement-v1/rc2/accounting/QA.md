# Verification record

Linux x64 Node v24.22.3. ./verify.sh exited 0. Reproduce from this directory. The five commands run in order.

~~~sh
node --test *.test.mjs
node --test ../../evaluation/*.test.mjs ../../reference-balance/*.test.mjs
node compatibility.mjs
node properties.mjs
node mutation.mjs
~~~

23 focused tests and 136 frozen captain/reference tests passed, zero failed, cancelled or skipped. Historical comparison needs the Git object specified in RC1-AUDIT.md. Corrected lead classification and successful steps matched all 20,125 vectors. Two historical acceptance differences and historical TIE-1 reproduced. No RC2 results included in RC1 agreement counts. Other accounts' separately reported campaigns are outside these totals.

## Independent calculation

Seed 6029825, 32-bit LCG multiplier 1664525, increment 1013904223. Reproduce from the beginning. 50,000 public template-based histories, 20,479 successful and 29,521 expected rejections. No disagreement. Deep comparison includes reasons, every published step and lot, final grant states and owned residuals. Recompute from principal minus outflow and residual claims in oracle.mjs. Closed unclaimed principal becomes expired. Stable arrays replace heaps. Shape, policy validation and retry canonicalization are shared. This oracle cannot independently certify those helpers. The generator attempts row deletion on mismatch.

306,305 step conservation checks with BigInt including expiry, additional prefix runs and repeated checks. For rejected rows the generator backs down to a successful prefix where available. Engine validates touched buckets and aggregate even before publication. 2,792 snapshot comparisons. 5,000 serial orders of competing submissions with randomized first owner, separate from actual SQLite locks. Fifty histories repeat 100 conversion and undo pairs against the same reservation. This is bounded evidence, with repeated templates and no claim of unique or exhaustive states.

## Mutations

36/36 detected on disposable copies after a passing clean copy. Require a failing test and assertion error. See mutation.mjs for each exact substitution. 21 allocation, residual, expiry, identity and snapshot changes, four precision and policy changes, five history changes, six storage changes. First run detected 34. Removing key uniqueness escaped because the previous duplicate also tied on sequence. Deferring writer acquisition escaped because both paths eventually produced lock errors. Added distinct sequence with repeated key and a stale contender while the lock is held. No final survivors.

## Recovery

A competing WAL reader saw 8 free while another connection held a pending reservation of 6. The writer conflict returned busy. After commit an old version failed stale and a fresh attempt at 6 failed capacity with 2 free. SQL unique constraints reject exact acts submitted under another token. Exact token replay returns its original end version even after subsequent appends.

Injected exceptions before insertion, after first insert, before commit and after commit before delivery. Reopen showed versions 0, 0, 0, 2 respectively. Repeated delivery followed by reservation reconciled to G=8, A=2, H=6, C=0. Missing, displaced and altered rows failed reads and retries. Snapshot cloning, changed policy or evidence, overlapping suffix and interrupted publication tested separately. All temporary directories cleaned on normal completion.

Run node --expose-gc --max-old-space-size=8192 benchmark.mjs for timing. See PERFORMANCE.md for separate measurements and methodology.
