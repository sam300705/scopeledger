# B2 rehearsal status

Verified base 3826233892564a6101798b1a1a21a6aac36550ca on research/sl-flight-v1. Working branch research/sl-flight-b2. Clean start, no prior output ref.

Acceptance requires exact public cases and negative controls (A), unchanged worksheet wording and manual entry (B), strict operator spans (C), source-based privacy review (D), offline browser checks (E) and reproducible handoff (F). Only public rehearsal is authorized. No engine without owner go and frozen B1 contract SHA. No product work without separate approval and assigned paths.

## A passed
From this directory run `python -B audit.py` and `python -B -m unittest test_audit`. Both tests passed including 17 mutations. All labels agree with pilot QA (7 permitted, 10 denied, 10 unknown). No matrix edits. The oracle requires base Git history and checks drift, not general authority. B1 assumptions await ratification. Next build B and C, then D–F.

## B, C and browser portion of E passed
First remote checkpoint f831231326b28bbd776b91baa53f1efdd431f1c5 verified. Run `python -B -m unittest` (4 passed) and `python -B browser.py` (passed). Reviewed desktop and mobile renders. Made the keyboard skip link visible on narrow screens and retested. Chromium blocked file URLs by administrator policy, so tests fulfill only the three local files in memory while offline. A4 blank print passed with and without JS. No participant data or study use. Next document D, complete E and package F. Independent screen-reader and timed reviews remain external.
