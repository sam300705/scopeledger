# Contractual entitlement and temporal design

**Reconstructed V2 • PDF pp. 1–4, Phase 1 at b3ac396.** The current read model and proposed persistence are separate.

## Existing boundary

POST /api/entitlements/preview?workspace=W&project=P&change=C

    {"mode":"example","effective":"2026-03-05T23:59:59.999Z","known":"2026-03-10T23:59:59.999Z","demand":4}

Only owner and reviewer can use the strict route. It resolves the request inside both tenant and project before choosing a mode. The example result includes allowance 7, consumed 4, reserved 1, balance 2, covered 2, excess 2 and deficit 0. In request mode the published baseline must have been known and effective. Verified clauses may be returned, but result.status stays unknown and quantities are null. A published cap alone cannot prove a balance. Cutoffs use UTC instants; baseline dates use the current workspace zone. Freeze the governing zone per version before promising historical zone reconstruction.

## Counting rule

One round is one consolidated feedback batch accepted for revision on one named deliverable during a reviewed period. Define who accepts, what starts consumption, what counts as a duplicate and how warranty work is handled. This is a proposed example, not a default legal interpretation. Store governing language, unit, period, rollover policy, exclusions, applicable amendment sequence, acceptance trigger and precise source spans. Shared caps, competing grants, substitutions, fractional hours and carryovers require distinct reviewed rules. Never silently convert hours, pages and batches.

For effective cutoff T and knowledge cutoff K, filter both dimensions inclusively. Use [start,end) for the obligation period. An attestation must cover the exact scope, T, K and visible evidence revision. Store when review occurred separately from K. A retrospective reconstruction must be marked as such. It cannot establish that a reviewer actually saw a term earlier. Preserve prior decisions and their source sets. In Phase 1 the term must already have been reviewed by K.

    authorize(actor, workspace, project, change)
    resolve pinned published baseline, never substitute latest
    require reviewed counting rule and complete history for T,K
    select events whose effective <= T and recorded <= K
    reject incompatible scope, duplicate IDs, invalid evidence or unresolved precedence
    require one grant and validate links to eligible earlier originals
    A = grant + signed changes in allowance
    C = consumed - reversals targeting consumption
    R = reserved - releases targeting reservations
    reject negative totals, unsafe integer arithmetic or ambiguous units
    B = max(0, A-C-R), deficit = max(0, C+R-A)
    covered = min(demand,B), excess = demand-covered

The current implementation allows at most one correction per original, even if partial. Preserve that constraint initially. A second partial correction requires review. Never fold a pre-existing deficit into a new quote. Trace both evidence supporting excess and evidence weakening it. These traces state arithmetic contributions. They do not prove legal entailment.

## March reconstruction

Fictional evidence. Grant G on March 1 supplies five rounds. Consumption U accounts for four. Hold H reserves one. Amendment M supplies two more from March 1, entered March 10. Release L targets H effective and entered March 11. Assume complete records at each displayed horizon. Demand remains four.

| T | K | A | C | R | B | Covered | Excess | Why |
|---|---|---:|---:|---:|---:|---:|---:|---|
| Mar 5 | Mar 5 | 5 | 4 | 1 | 0 | 0 | 4 | M invisible |
| Mar 5 | Mar 10 | 7 | 4 | 1 | 2 | 2 | 2 | M visible |
| Mar 5 | Mar 11 | 7 | 4 | 1 | 2 | 2 | 2 | L not yet effective |
| Mar 11 | Mar 11 | 7 | 4 | 0 | 3 | 3 | 1 | H released |

Change only one cutoff per comparison. A known missing source makes the result unknown, even if an optimistic arithmetic answer is available. Any change to a material term should open a new assessment. Never overwrite a prior approval.

## Proposed records after review gates

| Record | Minimum fields and invariants |
|---|---|
| obligation version | tenant, project, baseline, stable obligation ID, version, unit, rule, zone, period, actor, review time, source and anchor. Immutable version and unique scoped key |
| event | scoped version, event ID, kind, positive units except signed amendments, effective and server-recorded timestamps, actor, source, original target. Append only. Unique target for a Phase 1 correction |
| evidence review | scope, T, K, event-set revision, source IDs, complete flag, conflict reasons, reviewer, review timestamp. Re-review on any relevant change |
| assessment | request item, rule version, evidence revision, T, K, demand, result, explanation and superseded ID. Save only on explicit confirmation |
| command receipt | scoped actor, operation, unique retry key, canonical payload, expected revision, result and audit reference. Denied actors cannot read prior results |

Use composite constraints or equivalent scoped validation for every relationship. Keep amounts in the existing commercial ledger. Add migrations only after accepting the design. No inferred backfill. Historical customer requests start unknown.

## Proposed command behavior, not a deployed API

An authorized reviewer may eventually submit a reservation referencing the reviewed assessment, quantity, expected revision and unique retry key. Reject stale, mismatched or unsupported input. Recheck identity, scope, evidence completeness, current cutoff and available capacity at commit. Replaying the identical authorized command returns its prior receipt. The same key with different input conflicts. A full conversion releases the hold and consumes the matching quantity atomically. For partial fulfillment, require explicit review of remaining units. Corrections append evidence; they do not delete activity.

D1 implementation gate: prove conditional claims and dependent writes in a disposable emulator before a hosted trial. A batch can succeed when an UPDATE changes zero rows. Use one unique successful command marker from a guarded write and make each subsequent effect conditional on that exact winning attempt. Require constraint failure to abort the batch on missing required effects, and verify that a losing retry cannot reuse a winner's marker. Test audit failure rollback, one winner for the last unit and no duplicate event on replay. A read after commit cannot repair an unguarded write. If these invariants cannot be demonstrated, retain read-only behavior. Do not transplant BEGIN IMMEDIATE into a Worker binding.

## Acceptance scenarios beyond the calculator

1. Forward the same email to Jira. Flag similarity for review; a shared external ID should be idempotent, while similar wording alone must not merge distinct work.
2. Two reviewers request the last round. One accepted mutation, one conflict, no negative balance or orphan audit.
3. A broken checkout covered by warranty and a new gateway appear together. Separate the obligations and retrieve the warranty exception before pricing.
4. A client supplies a missing term. Preserve the disputed version, pause affected work and require reviewed replacement and renewed consent.
5. If inference fails, retain manual review and ordinary client decisions. No automatic charge.
6. Deny foreign, revoked and unrelated project access in both example and actual modes. Hide internal notes from the client.

Rollback by disabling new reads and commands while preserving existing evidence. Reconcile receipts before any re-enable. Never replay old decisions as new charges.
