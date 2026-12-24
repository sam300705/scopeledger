# Pilot operations v1 · public rehearsal report

Run sh docs/entitlement-v1/campaign/P1/pilotops/check.sh from the repository root. Commands below run from pilotops. Python standard library for all new work. Existing worksheet regression additionally needs Node 24, Chromium, Playwright and pdftotext. No dependencies changed.

| Command | Evidence |
|---|---|
| python3 -B ops.py roster | Frozen 48 slots validated against SCHEDULE and SESSIONS, pinned bytes and crossover constraints |
| python3 -B -m unittest | 31 passed, including 20 operator/calendar tests and 11 timing, screening and statistical tests |
| python3 -B precision.py | Both tails and first qualifying sample sizes reproduced |
| python3 -B benchmark.py | In-memory checks and generation timed |
| (cd ../../B1 && python3 -B -m unittest test_timing test_screening test_budget) | 14 passed |
| (cd .. && sh check.sh) | 42 passed including the same five B1 timing tests. Public preflight and worksheet browser checks also passed |

87 unit/integration executions, 82 distinct tests, no final failures or skips. No operator HTML was introduced. The CLI prints plain text or JSON without color dependency, supports help, and needs no browser. No new UI accessibility certification. No private records, calendar import, invitation, capture, human timing, eligibility judgment or scoring took place.

## Coverage and B1 differences

- 12 F slots × two reviewers × two exposures. Each reviewer starts six per arm with two per block. Independent slot identity and blinded assignment still require humans. Tests change reviewer, arm, period, order, block, family, cap, key and row count. Slot changes fail even when row counts match.
- Compare exact operations and response headers. Reject repeated/missing records, incomplete telemetry, unsafe native timing, malformed timestamps, nonpositive usable time, status mismatches, early recognition and missing custody. In-memory redaction checks include incident on an invalid join, corrupted file, broken roster and hidden canary text. Identical metadata gives identical JSON. Generated IDs and ICS generation timestamps intentionally vary.
- Calendar includes 48 ten-minute bookings, 48 one-minute wrap periods, four trainings, eight rests and two handoffs. Conflict checks include training and wrap time. The initial design lacked room for post-lock recognition, so a separate buffer was added. Check the duration with B1. Validate actual lock-to-open gap at exactly 168 hours and reject one millisecond less. New York spring-forward shifts UTC while local visit time stays fixed. Reject nonexistent spring and repeated autumn local starts. Operations require canonical UTC, even equivalent numeric offsets are rejected. Review the first and last actual timestamps against authorized visit changes separately. The control schema has no training or break logs. The planner checks them, the session validator cannot prove they occurred.
- Vectors at −1000, −1, 0, +1, +1000 ms around 300000 elapsed, 480000 active and 600000 submission agree with B1 for usable records. Cheap is strictly below, costly includes equality, accepted lock includes equality. Adjacent half-open intervals count once. Reject overlaps, duplicates, pre-load, reverse order, beyond-lock, negative, boolean and fractional values. Missing telemetry differs from verified empty activity. A late lock carries the analysis cap only. Never impute active time.
- Raw timing.measure allows zero lock, lacks load context and returns an analysis penalty for missing or late lock. screening.screen now protects primary comparisons against zero usable time and pre-load activity. It can evaluate complete first visits without repeats. P1 requires both periods for complete operational validation and a single global 168-hour gap, which implies the per-reviewer and per-family minimum. Safety flags precede completeness. No screening result is emitted by the CLI. Exact clock agreement is conservative. B1 must predefine treatment of drift and align actual server locking before use.
- P1 checks digest syntax, slot identity and clock consistency only. B2 and the custodian must verify actual access, incident handling, response content binding, independent storage, time origin, deletion and authority. No signature, entropy or human identity verification is implied. Disallow unsafe sharing of even a private roster. Any damaged file requires independent incident review. Use README recovery steps.

## Performance

Linux x86_64, Python 3.12.14. On a shared host with 10 warmups and 200 timed invocations per operation, perf_counter_ns, median and nearest-rank p95. Rehearsal control 5,801 bytes, operations 20,706 bytes, config 119 bytes. Representative complete-suite run:

| Operation | Median ms | p95 ms |
|---|---:|---:|
| Validate 48 metadata rows | 1.895 | 2.507 |
| Generate two-visit plan | 0.566 | 0.832 |

Includes frozen roster reads and checks. Excludes process startup, private file I/O, random ID generation, rendering, external calendars, participant load and human work. Temporary metadata stays in memory. Small fixed sizes and warm filesystem caches limit extrapolation. These measurements cannot establish live reliability or staffing capacity.
