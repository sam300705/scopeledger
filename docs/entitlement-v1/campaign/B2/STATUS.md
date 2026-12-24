# B2 rehearsal status

Verified base 3826233892564a6101798b1a1a21a6aac36550ca on research/sl-flight-v1. Working branch research/sl-flight-b2. Clean start, no prior output ref.

Acceptance requires exact public cases and negative controls (A), unchanged worksheet wording and manual entry (B), strict operator spans (C), source-based privacy review (D), offline browser checks (E) and reproducible handoff (F). Only public rehearsal is authorized. No engine without owner go and frozen B1 contract SHA. No product work without separate approval and assigned paths.

## A passed
From this directory run `python -B audit.py` and `python -B -m unittest test_audit`. Both tests passed including 17 mutations. All labels agree with pilot QA (7 permitted, 10 denied, 10 unknown). No matrix edits. The oracle requires base Git history and checks drift, not general authority. B1 assumptions await ratification. Next build B and C, then D–F.

## B, C and browser portion of E passed
First remote checkpoint f831231326b28bbd776b91baa53f1efdd431f1c5 verified. Run `python -B -m unittest` (4 passed) and `python -B browser.py` (passed). Reviewed desktop and mobile renders. Made the keyboard skip link visible on narrow screens and retested. Chromium blocked file URLs by administrator policy, so tests fulfill only the three local files in memory while offline. A4 blank print passed with and without JS. No participant data or study use. Next document D, complete E and package F. Independent screen-reader and timed reviews remain external.

## A–F complete for public rehearsal
Second remote checkpoint eb1e4f91ee65b9f7135faf3423466fa961861306 verified. Final SHA is the published branch tip, verifiable without embedding a self-referential commit ID. Run from this directory:

```sh
git rev-parse HEAD
git ls-remote origin refs/heads/research/sl-flight-b2
git diff --name-status 3826233892564a6101798b1a1a21a6aac36550ca HEAD
python -B audit.py
python -B -m unittest -v
python -B browser.py
```

D documented in SECURITY.md with dummy-data checks, owners and priorities. E passed 5 Python and 82 existing Node tests, offline Chromium and a real loopback smoke check. Exact isolated setup and test commands, original missing dependency and fixture corrections, mobile fix and unverified checks are in QA.md. F includes the README handoff, field mapping, operator commands and rollback. The optional allowlisted server solves managed file navigation restrictions. No shared changes, deployment or private study.

Next B1 verifies the remote diff, assembles the blank aids separately, tests timing and access and seeks owner approval. B2 awaits anonymized harm categories after a locked human screen. Open risks include original-byte revision binding, hidden record indistinguishability, revocation of already visible content, retention, assistive technology and human timing. No release signoff. On resume inspect this file and remote history first. G requires a favorable owner decision and approved B1 contract SHA. H requires distinct product approval and assigned paths. Stop or inconclusive outcomes do not authorize engine work.
