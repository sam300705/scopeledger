# Pilot operations checkpoint

Base e3878ac1b46a8f3f61618572750176cdb1049dbc on research/sl-pilotops-v1. Work only in docs/entitlement-v1/campaign/P1/pilotops/ on research/sl-pilotops-p1. Verify remote tip, ancestry and status before resuming. Existing flight artifacts unchanged.

Context reviewed. B1's S01-style control placeholders need private replacement. Use in-memory public metadata only. Next build and exercise the v1 roster and clock checks, calendar, statistical audit, operator guide and regression package. No scoring or private launch. Human authorization, independent staffing, controls and a frozen contract remain external.

M1–3, M5 and CLI foundation complete. python3 -B -m unittest -v test_ops passed 14 tests with in-memory placeholders. Calendar crosses US spring offset change and rejects ambiguous wall times. Next cross-check timing and screening, paired statistics, reporting and reliability. Draft v1 uses canonical Z timestamps, finalized CONTROL plus operations metadata, and nonzero exit for incomplete records.

M4, M6 and M7 checkpoint. python3 -B -m unittest test_assurance passed 11 tests. python3 -B precision.py matched both tails and minima 27/32. B1 screening checks load and primary completeness while raw measure allows zero. Keep validation of the full roster separate from first-period decision logic. Next harden CLI, benchmark, regress and document.
