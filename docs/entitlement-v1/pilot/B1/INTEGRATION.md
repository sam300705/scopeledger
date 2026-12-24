# Pilot integration checkpoint — incomplete

Base 6d64b14d946a1dc6e0082121429220a084dbe150. Review branch only. No study launch.

- P1 70f8f0f68b30fb85d667f99c70650814e24a0d26 supplied the 214-word balance aid, empty worksheet and QA. Treat the worksheet as private A scratch work. If a later conflict blocks the calculation, withhold all numeric fields from the submitted answer, including partial totals. Do not show this form to B.
- P2 87ddfe4eaf599b7b2dfaa38b44b61c54b2dc463e supplied the 161-word neutral instructions, empty response and operations forms and QA. The reviewer text says “before” expiry while QA accepts exactly 600 seconds. Proposed operator rule for approval: accept a server-recorded submission at or before 600000 ms, reject later submissions before rounding. Align the reviewer wording before freezing. Keep timing penalties separate from active intervals.
- B2 pilot branch absent at inspection. Earlier policy documents do not substitute for AUTHORITY.md, EVIDENCE.csv and QA.md. Integrate only the verified pilot submission. Test the combined A checklist against the ten-minute limit before launch.

From repository root run:

```sh
python3 -B docs/entitlement-v1/pilot/B1/test_preflight.py
python3 -B docs/entitlement-v1/pilot/B1/preflight.py
```

Tests use disposable placeholders for missing B2 files. The second command checks the actual public materials and intentionally returns nonzero until all required components are present. It checks structure, not the truth of a policy, human independence or secure storage. Keep the public readiness template blank. The custodian records real approvals privately. Until access isolation, baseline capture, human staffing and protocol approval are verified, restrict activity to public rehearsal.
