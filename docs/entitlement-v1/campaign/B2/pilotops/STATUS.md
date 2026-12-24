# B2 pilot operations

Verified research/sl-pilotops-v1 base e3878ac1b46a8f3f61618572750176cdb1049dbc. Clean checkout, new research/sl-pilotops-b2. Scope limited to this folder. No live inputs, participants, labels or authority decisions.

Acceptance requires a frozen packet format, visible/history checks, original byte citations, disposable custody tests, owner drafts, operator workflow, regressions and handoff. Use B1 budget.py unchanged. Require an independent visible snapshot pin. Keep chronology and approvals separate from the reviewer surface.

## M1–4 verified
Run `python -B -m unittest -v test_packet` here. 14 passed including B1 digest agreement and hidden/omitted equality. Decisions and limits in SPEC.md. No metadata authentication or completeness inference. Next test M5 custody, draft M6 controls, finish M7–9 operator checks and packaging.

## M5–6 verified for rehearsal
First remote checkpoint f8408be6415b9ec750a5475f95926c24448bcb7b. Run `python -B custody.py` (6 passed). Corrected a deletion test that checked the wrong temporary vault. Local file modes and logical denials do not demonstrate real isolation. Owner must complete PRIVACY.md blanks and arrange independent CUSTODY.md checks. From ../../B1, `python -B -m unittest discover` passed 25 and `node --test baseline.test.mjs` passed 3. Next M7–9 public operator interface, independent QA and final package.
