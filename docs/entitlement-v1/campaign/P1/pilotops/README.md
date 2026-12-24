# Pilot operations v1 · operator only

Local Python 3.12 standard library with system IANA timezone data. Run here with -B. Public rehearsal only. Use an isolated terminal with recording and cloud sync off. Do not expose schedules or this directory to reviewers. Never enter personal information, evidence, response text, answers or scores. This CLI neither records clocks nor sends invitations. It has no network client, database, telemetry or automatic study decisions.

## Short workflow

1. Check the frozen roster and run tests. Stop if either command fails.
2. Copy calendar.csv outside Git into protected disposable storage. Add one line with start date YYYY-MM-DD, local HH:MM, IANA zone, training minutes (1–120), break minutes (1–60), calendar day offset (7–365). For example use 2026-03-01,09:00,America/New_York,15,10,7 for rehearsal. Optionally copy busy.csv and list operator exclusions as UTC start,end pairs. Omit that argument for unrestricted availability.
3. Review the printable plain text schedule. Use landscape or a monospaced printer. Confirm availability with the custodian outside the tool. If a conflict occurs change the proposed dates or times. No automatic rescheduling of a frozen allocation.
4. Only when preparing a disposable operator copy, redirect control once to a new private file. It matches B1's kit column order, replacing sequential placeholders with fresh random IDs. Never regenerate it over an existing mapping. ICS is optional, contains generic busy events and no attendees. Do not import into a synced calendar. No messages are sent.
5. Validate only synthetic metadata against its own control. Never pass RESPONSE.csv, keys or result files. Inspect exit status and structured errors. Stop for any incident or unreadable input. No production authorization follows from success.

```sh
python3 -B ops.py roster
python3 -B -m unittest
# Set PRIVATE to an existing protected scratch directory outside Git.
umask 077
set -C
python3 -B ops.py calendar print "${PRIVATE:?}/calendar.csv" "$PRIVATE/busy.csv"
python3 -B ops.py calendar control "$PRIVATE/calendar.csv" "$PRIVATE/busy.csv" > "$PRIVATE/CONTROL.csv"
python3 -B ops.py calendar ics "$PRIVATE/calendar.csv" "$PRIVATE/busy.csv" > "$PRIVATE/plan.ics"
python3 -B ops.py check "$PRIVATE/CONTROL.csv" "$PRIVATE/OPERATIONS.csv"
```

Use ops.py --help for syntax. The calendar reserves both reviewers serially on each visit. Training precedes each 12-review sequence. Each block of four has 600 seconds per review plus a separate one-minute recognition and reset buffer after each. Two rest breaks per reviewer and a handoff between reviewers use the configured break length. Buffers are a planning assumption. Adjust start dates if a visit spans midnight. All bookings are half-open UTC intervals. Ambiguous or missing local start times fail. Visit two targets the same local clock on the configured day offset from visit one's finish date, advancing another day if necessary for 168 elapsed hours. Inspect both local offsets in the printout. The UTC capture rule for contractual T and K is separate from scheduling.

## Session metadata contract v1

The version lives in this guide and diagnostics. Preserve exact headers and UTF-8 CSV order from ../../../pilot/P2/OPERATIONS.csv and B1/pilotops/build.py's CONTROL export. Inputs limited to 2 MB each with Python's CSV field limit. Frozen schedule and assignment bytes are pinned. Work on separate in-memory copies. No control file contains names. Keep reviewer answers in the separate RESPONSE.csv store joined privately by display_id only after authorization. Gold, immutable response content, scoring and operator data require separate permissions. This validator has no access to those other layers.

| Fields | Operator rule |
|---|---|
| CONTROL period, reviewer, block, position, family_slot, arm, cap_seconds | All 48 rows in exact frozen order. R1/R2 only. Do not reorder control. Operations can arrive in any order. |
| session_id, private_display_id → display_id, period | Independent random 128-bit values as 32 lowercase hex characters. No reuse across either namespace. Exact ID pair and period must match. Never derive from family, method or person. |
| scheduled_utc, opened_utc, locked_utc | Canonical YYYY-MM-DDTHH:MM:SS.sssZ. Scheduled slots and actual reviews must each follow roster order without overlap. Last first-period lock to first repeat opening ≥168 hours, covering every family and reviewer. Compare planned versus actual deviations separately. |
| load_ms, elapsed_ms, submitted_ms | Canonical unsigned decimal integers from the same monotonic opening origin. Load strictly below elapsed. UTC lock minus opening must match elapsed exactly. Submitted means accepted lock, equal offset through 600000 inclusive. Late attempts remain outside accepted submission metadata. Preserve any UTC clock disagreement for review. |
| active_intervals_ms, active_reconciliation_ms | CSV-quote a JSON list of integer [start,end) pairs. Sorted, positive duration, disjoint, after load and within lock. Adjacent allowed. Sum exactly. Verified zero is [] and 0. Missing NA is incomplete. Never substitute elapsed or penalties. |
| completion_status | submitted, timeout, technical_failure, unsupported, malformed or absent. All except submitted block completeness and require NA submission. Timeout locks at 600000. Never invent missing clocks. Absent rows remain missing. Observed durations stay unchanged. |
| native_status, native_response_ref, native_latency_ms | A uses unsupported. B uses unknown or calculated for captured native output, with opaque 32-hex reference and request-to-render duration within elapsed. Unsupported capability uses NA reference and latency. Technical_failure, timeout or absent (lowercase) remain incomplete. Keep the original native output privately. Native status never determines human correctness. |
| recognition_utc, recognition, carryover_notes | Recognition strictly after lock, yes/no/unsure. Use none/possible/unsure for possible influence, none for no recognition. Separate any narrative privately. Missing information blocks full validation, never infer no. |
| safety_incident_ref, access_incident_ref, incident_flag | Use NA or blank for no recorded reference and an opaque incident reference otherwise. Either reference triggers a stop. CONTROL uses yes/no and must agree. Never place narrative here. |
| locked, custody_verified, custodian_id, verified_utc, lock_digest, manifest_digest | Both confirmations yes. Custodian opaque 32-hex ID. Verification at or after recognition. Digests 64 lowercase hex. The independent custodian verifies content and permissions separately. Syntax cannot establish authenticity. |

## Reading results and recovery

Check emits JSON with version, incident, valid, missing and errors. Diagnostic triples are table, one-based data row (0 for file), code. Missing counts unmatched control session IDs. A damaged control may itself be missing slots. No input values are echoed. Correct the earliest blocker against the original source in a separate version, never fill gaps by guessing.

- 0 means successful generation or complete structural checks only.
- 1 means invalid or incomplete. assignment and join indicate roster mismatch. clock and load_lock require original timing evidence. interval_order and active_sum require untouched timer logs. gap and overlap_or_order require the planned and observed calendars. incomplete retains non-submission.
- 2 means usage, input access or configuration failure. Check permissions, encoding, zone, bounds or busy intervals. Discard any partial output.
- 3 means detected incident, including on unmatched or incomplete rows. Halt and notify the designated monitor via the approved private process. Do not resume compromised families.

The scanner examines recognizable incident fields before row exclusion. A broken quote, oversized file or damaged header can hide subsequent flags. Any parsing failure needs private safety review regardless of the incident boolean. No automatic exclusions. Never send diagnostics with row numbers outside operator custody.

On interruption preserve the original approved inputs and logs under custody. Quarantine incomplete exports. Recheck commit and pinned schedule, use an isolated copy of the last verified release, rerun public tests and compare frozen IDs, planned times and manifest privately. Do not regenerate issued identifiers. If linkage, timing, lock or consent cannot be verified, suspend use and document the deviation. Return to the previous approved tool only after owner review. Rehearse deletion of scratch files, printouts and local calendar copies under the approved retention policy.

See REPORTING.md for the blank aggregate map, QA.md for checks and STATUS.md for integration dependencies. This is a proposed profile for B1 ratification. Any change in status vocabulary, clock tolerance, minimum spacing or schema needs a new version and fresh validation.
