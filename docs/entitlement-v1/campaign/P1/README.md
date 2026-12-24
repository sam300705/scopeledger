# ScopeLedger · manual balance rehearsal

The reviewer entry point is [index.html](index.html). Copy only index.html, sheet.css and sheet.js together to an isolated local viewer. No installation or external resources required. Open the HTML in a browser that permits local assets, or use a controlled local static origin limited to these files. Never serve the repository. Use a fresh disposable browser profile with autofill and session recovery disabled. No private inputs. Print only public rehearsal material to a trusted destination. Browser history, print spools and saved PDFs are outside application control.

## Demonstrate the worksheet

Expand Manual balance check and compare it with the original six items in ../../pilot/P1/BALANCE.md. After the separate authority and completeness checks, enter context and visible events manually. Tab through the labelled fields. Add event focuses a blank record. Removing any record asks for confirmation. After removing the last one use Add event to restart. Enter the determination manually. Print through the toolbar or browser. Without JavaScript, print the static blank sheet and duplicate the event page as needed. Reset requires confirmation. Closing or reloading discards work. No save, submission, calculations or timer.

## Integration and field map

The 41 CSV headers in ../../pilot/P1/WORKSHEET.csv match form control names verbatim. browser.py checks that correspondence, uniqueness, blank state and checklist text. Repeated controls belong to their containing event fieldset. Event numbers are display positions only, never trusted IDs or sequences.

| Worksheet columns (one-based) | Entry surface | Transcription rule |
|---|---|---|
| 1–11 | Review context | Repeat the frozen context per row. Scope includes tenant, client, obligation and baseline. Append the four local details project, contract, revision and service to scope when transcribing. Preserve event source revision separately. |
| 12–23 | Event identity, timestamps and movement | One visible occurrence per fieldset. Record signed amendments once. Preserve UTC precision and explicit nonmonetary marker. |
| 24–33 | Balance movement table | Match by measure and before/after heading. Target remaining refers to the linked hold or debit. |
| 34–36 | References and conflicts | Include both polarities, revision, UTF-8 byte span and exact quote. Keep conflicts visible to the authorized reviewer only. |
| 37–41 | Manual determination | Record status, review path or question and final demand split once. Never expose partial scratch balances in a blocked response. |

Use 0 for measured zero, NA for missing measurement, NULL for suppressed amounts. No row or hint for excluded evidence. Free text deliberately permits incomplete entries and preserves manual judgments. No automated validation or authority inference in this view.

B1 should package this candidate only for public A rehearsal with B2's aid, avoid repeating the checklist, and keep B's unchanged This request view separate. Use identical authorized source bytes, neutral response form and independent timing in both views. Never expose QA, event examples, schedules or operator tools to reviewers. Verify private storage isolation, capture fidelity, deadline handling, timing, staffing and owner ratification before study use. See ../../pilot/B1/INTEGRATION.md. No independent launch or deployment.

## Operator commands

From the repository root run the complete sequence:

```sh
sh docs/entitlement-v1/campaign/P1/check.sh
```

Individual commands are listed in [check.sh](check.sh) and run from this directory. Use Python 3.12 without optimization, Node 24 with built-in SQLite and TypeScript stripping, installed Python Playwright, /usr/bin/chromium and pdftotext. No package changes. The Node import hook supplies extensionless TS imports for the original suite only. For visual review on public blanks, python3 -B browser.py --visual writes desktop.png and mobile.png locally. Discard after inspection. Never commit images or completed worksheets.

Read [QA](QA.md), [audit and recovery](AUDIT.md) and [checkpoint status](STATUS.md) before integration.
