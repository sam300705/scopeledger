# RC4 document analysis
Verified base 0d3195726a860308987b5972bfe428d544df398b on research/sl-rc4-lead. Output research/sl-rc4-p1. Public synthetic research only.

01–05 — Validate RC3 identity and preserve ordered page evidence. python3 -B -m unittest -q passed.

06–10 — Reconstruct explicit headings, nested clauses and defined terms. python3 -B -m unittest -q passed.

11–15 — Map cells, repeated page margins and candidate references. python3 -B -m unittest -q passed.

16–20 — Identify literal revision, date, role and unit candidates and flag conflicts. python3 -B -m unittest -q passed.

21–25 — Audit UTF-8 citations, flag uncertainty and test multilingual and malformed inputs. python3 -B -m unittest -q passed.

Milestone checkpoints 05, 10, 15, 20 and 25 passed 2, 5, 8, 11 and 16 focused tests respectively. Remote tips verified at 2ed97dc, 456963c, 6314ec5, 39fb13e and 2f8a43d.

Final bash document/verify.sh from rc4 passed 19 focused tests, 320 generated pairs, schema and citation checks, offline report regeneration and 21 timed CLI calls. See QA.md. All milestones complete for experimental review. Next captain decision covers uncertainty escalation and optional original-file sidecar acceptance. No shared contract changes.

26–30 — Verify 320 deterministic cases and publish the offline inspection report. python3 -B -m unittest -q passed.
