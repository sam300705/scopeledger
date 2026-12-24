# Business 1 | Public rehearsal kit

Run from docs/entitlement-v1/campaign/B1 with Python 3.11+, Python Playwright and /usr/bin/chromium.

```sh
python3 -B -m unittest discover -v
python3 -B ../../pilot/B1/test_preflight.py
python3 -B ../../pilot/B1/preflight.py
python3 -m http.server 8775 --bind 127.0.0.1 --directory ../..
```

Open /campaign/B1/ on port 8775 locally. Only use the public checkout. Never serve a directory containing study packets. Use the practice link, mark a reconciliation interval, enter fictional text and submit. Rehearse timeout separately. The operator index exposes the schedule and is unsuitable for participants.

The form uses a monotonic browser clock, rounds elapsed time up to integer milliseconds and locks through 600000 inclusive. It shows aggregate practice timing only. It has no server clock, identity, durable lock, answer storage or study export. A restart discards the session. It cannot establish study compliance. The timer begins at the practice button when local text is revealed. Test network-inclusive timing separately before actual research.

## Offline checks

- budget.compare takes two ordered lists of public record dictionaries and a trusted tenant, cutoff and known timestamp. Use test_budget.py for the schema. UTC milliseconds only. It rejects mixed tenants, future records, duplicate revisions and source budget violations. A matching digest checks source equality only. Manually preflight actual permissions, demand, capture, 8 highlights, 2000 highlight bytes and 1000 summary bytes.
- timing.measure validates integer lock and activity times. Unknown active duration differs from an explicitly empty interval list.
- screening.screen accepts synthetic Review objects with human adjudication already represented. Only use recurring codes for adjudicated consequential errors. Pass all available safety reports, including repeats. Time escalation is disabled by default. The helper checks primary completeness, ignores repeat effectiveness and treats triggers as design review only. NO_TRIGGER does not establish equivalence. Missing follow-up sessions cannot be inferred safe. This is a rule rehearsal, not a label generator or launch authorization.

## QA and rollback

Browser checks exercise 320, 390, 768 and 1280px overflow, keyboard focus, required fields, exact lock, expiry, recognition gating, restart, browser storage, external requests and PDF generation. They do not establish screen-reader compatibility or private storage isolation. No production routes, dependencies or database changes. To retire this experiment stop the loopback server and use the original shared campaign commit in a clean checkout.

## Review branch additions

On the integrated review branch, supply explicit integer load_ms in each synthetic Review. Missing load or zero usable response time prevents progression. Pre-load activity is invalid. The raw timing helper is arithmetic only. Use budget.matched_views for equal requests, demand, end-of-day timestamps, visible record parity and exact UTF-8 display limits. It enforces four excerpts maximum per polarity and rejects repeated spans. This cannot verify authorization or whether a summary adds facts.

## Reproduce the separated rehearsal packages

From B1 run `python3 -B bundle.py /tmp/scopeledger-new` with a fresh output directory. It prints each ZIP checksum and refuses overwrites. Extract each ZIP separately. From its extracted root serve with `python3 -m http.server 8775 --bind 127.0.0.1`. Use one archive at a time, or separate ports. No internet or credentials are needed.

| Package | Entry point | For |
|---|---|---|
| operator | campaign/B1/index.html | Facilitator only. Includes schedule and links to both tools. |
| practice | campaign/B1/rehearsal.html | Neutral public exercise only, no worksheet or operator files. |
| checklist | campaign/B2/index.html then campaign/P1/index.html | Manual aids only. Use the same opaque example ID. Never infer permission or copy an outcome automatically. |

The rehearsal is deliberately incomplete. It is not a capture of the unchanged application. Practice the unknown path without reporting balances. For a second, separate arithmetic rehearsal use the permitted public example from the architecture. Do not make up a permission grant for the first request. Follow the runbook for a timed human check and use independent, private materials only after approval. Do not serve an operator package to reviewers.

The preview echoes trusted conflict strings. For public rehearsal, budget.conflict_excerpts derives text exclusively from validated, visible opposing spans. Do not pass arbitrary review conflict prose or infer a clean history from absent spans. This check does not modify application behavior.
