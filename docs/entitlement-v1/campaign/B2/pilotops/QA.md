# Public test report

## Reproduce

Run from this directory. Browser tests use installed Python Playwright and /usr/bin/chromium. Run without Python optimization so browser assertions remain enabled. The CLI, simulated custody and Python unit suites here have no third-party dependency.

```sh
python -B -m unittest discover -v
python -B custody.py
python -B browser.py
(cd ../../B1 && python -B -m unittest discover)
(cd ../../B1 && node --test baseline.test.mjs)
```

| Check | Observed final result |
|---|---|
| Packet tests | 19 passed |
| Simulated custody | 6 passed, also included in discovery |
| Local report service | 2 passed |
| Chromium 156.0.8078.79 | Browser exercise passed |
| Unchanged B1 Python suite | 25 passed |
| Unchanged B1 Node baseline | 3 passed |

55 distinct unit and integration tests passed, zero failed or skipped. Browser exercise reported separately. No independent human validation or production test.

## Integrity and privacy findings

- B1 public Editing vector reproduced the B1 source digest. Two distinct presentations with valid pins passed. Changing request or demand with a fresh matching pin still failed parity. Scope and tenant changes, invalid UTC precision, date offsets, non-day-end cutoffs, impossible dates, missing history, reordered or changed bytes and conflicting revisions are rejected by the checks. Date tests include leap day, UTC versus +05:30 and the first millisecond of the next day.
- Verified exact 20-record, 12,000-byte, eight-span, four-per-side, 2,000-highlight-byte and 1,000-summary-byte limits and overages. Tested accented, Devanagari, emoji, CRLF and combining sequences, split characters, invalid indices, repeated and opposing duplicate ranges. Modifying both history and visible text still failed the frozen pin.
- Hidden and omitted valid future records produced identical projected records, counts, source and packet digests and explanation. The paired CLI produced identical stdout. Advancing K required a late amendment. An oversized future source consumed no visible budget. Malformed private metadata stops preparation. No diagnostic echoes the dummy canary. Empty, malformed, duplicate-key and invalid UTF-8 files failed closed.
- Simulated authorized access succeeded. Unauthorized, unassigned, revoked, wrong-tenant, key, mapping, response and unreleased aggregate reads were denied. Widened file and directory modes blocked access. Deletion initially tested the wrong temporary vault. After correcting the test to use the deleted path, both missing-file denial and directory cleanup passed. This does not establish separate OS principals, encryption, secure erasure or revocation of copies.
- Inspected desktop and mobile screenshots. Chromium checked 1280, 768, 390 and 320 CSS pixels without horizontal overflow. Tab, visible focus, Enter, Escape, confirmed reset, invalid timestamp, stale count clearing and unavailable service behavior passed. Only loopback assets and result requests were observed. No cookies or web storage entries observed. Host, path and report header checks passed. No raw source or file picker in the page.

## Boundaries

The pin depends on an independently trusted holder. The tool cannot detect collusion, omitted facts in every trusted copy, mislabeled project provenance, hidden hints embedded in otherwise permitted prose, or differences in a live rendered capture. It checks decoded UTF-8 text, not source document extraction or authorship. It reads small public JSON files into memory. Do not use it as an untrusted upload service. File paths supplied on the command line can appear in shell history. No real data is permitted. Cross-browser, independent assistive technology, hosted access, session timing, institutional review and participant consent remain unverified.
