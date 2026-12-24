# Pilot integration checkpoint — assembled for owner review

Base 6d64b14d946a1dc6e0082121429220a084dbe150. Review branch only. No study launch.

- P1 70f8f0f68b30fb85d667f99c70650814e24a0d26 supplied the 214-word balance aid, empty worksheet and QA. Treat the worksheet as private A scratch work. If a later conflict blocks the calculation, withhold all numeric fields from the submitted answer, including partial totals. Do not show this form to B.
- P2 87ddfe4eaf599b7b2dfaa38b44b61c54b2dc463e supplied the 161-word neutral instructions, empty response and operations forms and QA. The reviewer text says “before” expiry while QA accepts exactly 600 seconds. B1 proposes the following rule for owner approval. accept a server-recorded submission at or before 600000 ms, reject later submissions before rounding. Use B1/REVIEWER-CANDIDATE.md for rehearsal, pending approval. Keep timing penalties separate from active intervals.
- B2 5c2c10270ed61f2cee50fd0ac64bc74e9ce61206 supplied the 214-word authority aid, empty evidence form and audit. All 27 public audit labels match the original matrix (7 permitted, 10 denied, 10 unknown). This checks consistency only.

## B1 rulings for public rehearsal, pending owner ratification

| Cases | Interpretation |
|---|---|
| D10, D11, D27 | For D10 and D11 the fictional root makes G the sole route for H7 across projects and services, including any valid delegation under G. Neither delegation nor G can widen P/Design. Deny Q and Print respectively. D27 explicitly removes exclusivity. Clarify whether another Q mandate exists. A mismatch alone never proves exclusive authority. |
| D03 | Signed attribution supplies no operative grant. The file lacks proof, with no certified finding that a mandate never existed. Clarify which instrument empowered Mira at the act. |
| D18 | For this example the controlling ban overrides the default delegation permission at issuance on June 5. No exception or independent Ivo mandate exists. Deny. If controlling priority cannot be verified, clarify instead. |
| D26 | Proposed fictional clause requires verified receipt by the representative before withdrawal takes effect. Use the later of stated effective time and verified receipt, inclusive at the act instant (June 15 2026, 12:00 UTC). Only proof known by K counts. Receipt timing is disputed, so clarify and suppress amounts. If confirmed effective by the act, deny under the exclusive route. If later, preserve otherwise valid authority at the act. Do not apply this rule to X or other contracts. |
| Mixed outcomes | Partition genuinely independent requests by obligation and target. Refuse a decisively barred request and clarify an uncertain one separately, both with null amounts. Never aggregate across unresolved items. For a shared pool or inseparable request, refuse only if the denial controls regardless of the unknown. Otherwise clarify. Never drop a disputed event to compute excess. |

## Operator handoff

Give both groups B1/REVIEWER-CANDIDATE.md and P2/RESPONSE.csv. Give only A the combined B1/MANUAL-A.md with B2/EVIDENCE.csv and P1/WORKSHEET.csv. Keep the schedule, QA, operator forms and this review away from reviewers. Preserve the original submissions. The combined 428-word aid and two worksheets still need a timed public rehearsal. Confirm neutral display, end-of-day UTC cutoffs, native Unknown behavior and submission locking before any private study.

From repository root run:

```sh
python3 -B docs/entitlement-v1/pilot/B1/test_preflight.py
python3 -B docs/entitlement-v1/pilot/B1/preflight.py
```

Tests mutate disposable copies of the integrated public files. The second command checks the actual public materials and intentionally returns nonzero until all required components are present. It checks structure, not the truth of a policy, human independence or secure storage. Keep the public readiness template blank. The custodian records real approvals privately. Until access isolation, baseline capture, human staffing and protocol approval are verified, restrict activity to public rehearsal.
