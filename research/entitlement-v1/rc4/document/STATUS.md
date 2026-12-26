# RC4 document analysis
Verified base 0d3195726a860308987b5972bfe428d544df398b on research/sl-rc4-lead. Output research/sl-rc4-p1. Public synthetic research only.

01–05 — Validate RC3 identity and preserve ordered page evidence. python3 -B -m unittest -q passed.

06–10 — Reconstruct explicit headings, nested clauses and defined terms. python3 -B -m unittest -q passed.

11–15 — Map cells, repeated page margins and candidate references. python3 -B -m unittest -q passed.

16–20 — Identify literal revision, date, role and unit candidates and flag conflicts. python3 -B -m unittest -q passed.

21–25 — Audit UTF-8 citations, flag uncertainty and test multilingual and malformed inputs. python3 -B -m unittest -q passed.
