# Public verification report · operator only

Flight base 3826233892564a6101798b1a1a21a6aac36550ca. Linux x86_64, Python 3.12.14, Node 24.22.3, Playwright 1.62.0, Chromium 156.0.8078.79. Run sh check.sh here. The checked-in script gives exact commands and stops on failure.

| Executed group | Passed |
|---|---:|
| test_verify.py | 5 |
| assurance.py | 5 |
| B1 timing / pilot preflight unit tests | 5 / 6 |
| temporal.mjs / recovery.mjs | 10 / 1 |
| Existing SQLite / TS preview suites | 3 / 7 |
| Total unit and integration tests | 42 |

No final failures or skips. Separate public preparation check, browser assertions and verifier benchmark passed. No new families or observations. The initial fixture path was one directory short and was corrected. Direct Node invocation failed extensionless TS imports, resolved with the local hook. Neither baseline changed.

## Accounting

verify.py checks the fixed public REPLAY.csv only. Seven rows must match the ordered identities, targets, quantities, actions and paired April instants. Free units start at zero and move by +8, −5, +2, +1, 0, −3, +1. Each movement satisfies ΔG=ΔH+ΔC+ΔA. Check nonnegative safe totals, target residuals and all 56 before/after cells independently. Aggregate H=5−2−1−2=0, C=2+3−1=4, G=8 and A=4. Demand six yields min(4,6)=4 covered and 6−4=2 excess for review. A query spends nothing.

Tests corrupt every balance cell separately, then challenge shape, quoting, duplicate IDs/rows, conflicting quantities, sequence, precision, sign, overflow, target identity and release/conversion/reversal bounds. The CSV lacks unit and currency columns. Unit tests use an explicit parallel list fixed to revision-round. No currency or actor proof can be established from the file. Exact retry belongs outside this unique-row worksheet. SQLite receipt tests exercise actual retries. The checker cannot authorize an event or evaluate a new ledger.

## Boundary matrix

Run node --test temporal.mjs from this directory. March 2026 UTC. Panel calculate() at features/entitlements/panel.tsx:22–33 appends T23:59:59.999Z to each calendar day. Use this same instant in both arms, independent of local offsets and daylight saving. The existing test suite also probes midnight, which is distinct for intraday events. Baseline publication and organizational calendar zones require separate capture verification.

| Probe | Expected and observed |
|---|---|
| T/K days 5/5, 5/10, 5/11, 11/11 at day-end | Free and covered 0,2,2,3. Excess 4,2,2,1. Grant, consumption and hold support the limit. Grant also counters excess. Amendment enters counterevidence at K=10, cancellation only when both clocks reach 11. |
| T=5, K March 10 midnight −1/0/+1 ms | 0/2/2 free. Effective March 1 amendment enters inclusively. |
| K=12, T March 11 midnight −1/0/+1 ms | 2/3/3 free. A known cancellation cannot release units earlier. |
| Cancellation recorded March 12, T=11 | K one ms before midnight gives 2 with no cancellation evidence. At midnight gives 3. |
| T one ms before March, March start, last March ms, April start with K April 1 | Unknown, 7, 3, Unknown. Start inclusive, end exclusive. Cancellation effective April 1 excluded from March. |
| Future grant effective March 6 at T=K=5 | Identical result to omission including both evidence lists. |
| Date-only clock, stale review pair, absent history | Null quantities and empty evidence lists. |
| Trusted review conflicts contaminated with later text | Preview echoes supplied conflict text even though balance is null. Upstream filtering is essential. |

features/entitlements/preview.ts:37–64 validates canonical clocks and inspects recording times before effective dates. Invalid recording times can block evaluation, so never send hidden payloads to this function. Equality against omitted valid rows covers both evidence lists and full public result only. It does not prove privacy of the surrounding application, caches, logs or digest. Future decisions require separately frozen evidence and completeness at each T/K. Preserve the ordinary Unknown and existing adjustment behavior described in AUDIT.md.

## Independent statistics and timing

The 12 brief slots balance X and Y across six strata. The 24 unique reviewer-family pairs expand to 48 sessions, 24 per condition, maximum 28,800 reviewer seconds. Each reviewer receives six A and six B starts, two of each per block. First-period pairs use opposite reviewers on the same family. Both reverse arms in period two. Repeated order and alternating arms risk recognition, fatigue and transfer. Require a seven-day gap, fresh identifiers, no feedback and recognition recorded after lock. Report repeats, first-block sensitivity and reviewer effects separately. Structural checks cannot establish independence of authors or families.

Count one primary vote per family over 12, never per session. Retain absent, unsupported, malformed, timeout and incomplete outcomes in the roster without success credit. Separate native capability from human decisions. Preserve actual elapsed and use the codebook's 600-second analysis penalty for missing or incomplete human tasks. Do not manufacture active time. Missing required pairs prevent a pass. Conditional rates use the same eligible families in both arms, zero denominator NA. For h observed harms and u distinct unassessable remaining families among n, report [h/n,(h+u)/n]. assurance.py checks every feasible count through n=12. Deduplicate incidents by family across layers and periods for safety.

| Boundary in milliseconds | −1000, −1 | Exact | +1, +1000 |
|---|---|---|---|
| 300000 elapsed, cheap | yes | no | no |
| 480000 active, costly | no | yes | yes |
| 600000 lock, accepted | yes | yes | no |

B1 timing.py treats exact acknowledged deadline as accepted. Missing or late lock uses 600000 analysis ms and cannot trigger costly status. Empty intervals mean observed zero, None means missing. Adjacent half-open pairs pass. Overlapping, duplicate, reversed, unordered, noninteger and beyond-lock pairs fail. Follow the stricter rejection rule in pilot/P2/QA.md over earlier P1 union guidance. Preserve invalid logs privately and mark timing inconclusive. B1 must validate load ≤ first activity, positive elapsed, complete response and custody separately. measure(0) currently returns under_five even though the codebook treats a zero clock as missing. No timer alone establishes a safe correct answer.

Safety stops precede interpretation. With complete primary data, require two distinct families sharing a consequential B failure or two distinct families each costly in both arms. Never combine one of each. Retain the checklist if every flagged A answer is safe, correct and under 300 elapsed seconds. Active cannot exceed elapsed, so this override cannot hold for the costly pair. Escalation means design review only.

## Precision

For independent paired families and zero discordances in one direction, solve (1−p)^N=α. Upper magnitude is 1−α^(1/N). With zero in both directions, subtract opposite directional endpoints for a symmetric difference interval. A standalone one-sided 95% failure ceiling uses α=.05. Ordinary paired bounds use two 97.5% two-sided components, α=.0125 per tail, yielding at least 95% joint coverage by Bonferroni. For two alternative benefit routes use 98.75% components, α=.00625 per tail, giving at least 97.5% per contrast. Keep ordinary deterioration checks separate. This does not adjust every endpoint simultaneously.

| Independent N | Ordinary | Route-adjusted |
|---:|---:|---:|
| 24 | 16.69% | 19.06% |
| 30 | 13.59% | 15.56% |
| 36 | 11.46% | 13.15% |

Strictly below 15% requires N > log(α)/log(.85). Exact rational powers verify the first qualifying integers 27 and 32 respectively. Of the proposed sizes only 36 clears both in this scenario. Use actual eligible N. Shared reviewers, dependence, missing pairs or nonzero discordance require fresh analysis. Zero discordance establishes no positive benefit. No power or release claim.

## Reliability, performance and accessibility

The disposable recovery.mjs run held a writer lock, observed a busy second handle, injected a failing receipt insert, reopened to unchanged rows, then committed and retried after reopening. One two-unit reservation, one receipt, revision one, two conflict rows and integrity_check ok. This demonstrates controlled lock contention and rollback, without proving process-kill durability, true concurrent throughput or production isolation. See AUDIT.md for backup and recovery steps.

verify.py benchmarked the 866-byte seven-row CSV in memory with 100 warmups and 2,000 individual monotonic perf_counter_ns samples. Representative median 37.47 µs, nearest-rank p95 104.22 µs. Includes CSV parsing and checks. Excludes file read, startup, DB, browser and network. Shared host scheduling and tiny fixed inputs limit interpretation. No production throughput estimate.

Managed Chromium denied file navigation. Playwright fulfilled the three local assets in memory and rejected unexpected page requests. Desktop and mobile screenshots inspected. An expanded checklist overflowed at 320 px until long formulas were allowed to wrap. Retest passed 320, 390, 768 and 1280 px. Verified tab focus, keyboard expansion and addition, accessible names, blank new rows, removal to empty, confirmation cancellation and reset, literal markup handling, no computed values, reload clearing, no observed web storage, cookies, IndexedDB or Cache Storage. A4 PDF text checks passed with two events and long evidence over three pages and script-free blank output over two. No unexpected page requests or page errors. No screen reader, physical printer, other browser, direct file-origin or private storage isolation certification. Long arbitrary entries may paginate differently. Check actual captures before use.
