# RC6 Captain handoff · Hold for independent evidence

Candidate 1 is frozen at `951405045f0d46ccf28b0c87db0e108b776789b3` on research/sl-rc6-lead. Keep RC3 as the comparison baseline. RC4 and RC5 remain on hold. No RC6 independent data was accessed before this freeze. No substitution, live integration or deployment is approved.

## Plus 2 handoff

Communicate only the candidate SHA before the benchmark freeze. After recording the independent benchmark SHA, fetch research/sl-rc6-lead and read the exact candidate object, never the moving tip. Keep assurance work on its own branch. For an isolated runner, export the candidate to a new temporary directory from the repository root.

```bash
set -euo pipefail
pin=951405045f0d46ccf28b0c87db0e108b776789b3
git fetch origin research/sl-rc6-lead
git merge-base --is-ancestor "$pin" FETCH_HEAD
dest=$(mktemp -d)
git archive "$pin" research/entitlement-v1 | tar -x -C "$dest"
cd "$dest/research/entitlement-v1/rc6"
echo '463449a233a931d42c9908d3b1b55615d89c26c673ffa89b6b79df208fe5952e  release/manifest.json' | sha256sum -c -
node release/manifest.mjs | cmp - release/manifest.json
node release/development.mjs
```

Import the named synchronous retrieve export in retrieval/index.mjs using the RC3 Query contract. Run with Node v24.22.3 on Linux x64. Manifest comparison checks the exact Node binary and executable files. Report mismatches before interpreting results. RC6 uses no model files, package installs or network. RC5 has its own pinned model setup. Keep the full Git history available for historical checks.

## What was verified

In the full checkout run bash check.sh from research/entitlement-v1/rc6. It verifies file hashes and unchanged prior trees, runs Node tests, replays the inspector twice, checks the paired development set, verifies generated HTML, runs Python Playwright with /usr/bin/chromium and profiles the engine. To generate the offline demonstration run node lab/build.mjs redirected to a local HTML file. Six fixed scenarios illustrate citation display and holds. The UI reports evidence and never computes an authorized amount.

- 70 Captain tests and 23 Plus 1 tests passed. The exact Plus 1 tree is e3c383c05fe5e9947754cc99bdf8148fc7112441.
- The inspector replay covered 160 public pairs in 16 families. The retrieval development check reported 0 positive misses and 0 negative hits. For 50 inspector pairs with identical pools, the retrieval check removed intentionally withheld facts from the negative pool. It checks presence and ordering stability. It does not establish relevance, complete gold coverage or blind performance.
- The profile covers one local process, 500 short synthetic passages and 100 warm queries. Indexing and the first request exclude process launch. Costs depend on input grammar and hardware.
- Prior checks passed with bash ../rc5/check.sh using the pinned SL5_HOME, bash ../rc4/captain/check.sh and PATH="$PWD/../../../node_modules/.bin:$PATH" bash ../rc3/check.sh --full. These runs reproduce historical failures as well as successes.

## Remaining decision

All six independent gates are unmeasured for RC6. Obtain Plus 2's immutable corpus, scorer and result pins after both freezes. Verify ancestry, unmodified sources and exact byte provenance. Replay RC3, RC5 and RC6 twice on identical inputs. Compare paired family outcomes, label ambiguity, coverage and uncertainty. Document any exposure. Never use this benchmark to tune the frozen candidate.

For a second count, map each validated record into release/audit.mjs with unique id, family, pool of canonical JSON passage keys, gold as alternative complete key arrays (empty for unsupported), ordered candidate, baseline and replay key arrays, and independently checked scopeLeaks count. Preserve invalid references. The audit counts first relevant rank and full alternative sets, flags small strata and applies release/gate.mjs. Compare its counts to the independent scorer before issuing any decision. Raw trace conversion and scope validation require the partner format. Missing data, disagreement or unsafe behavior keeps the hold.

## Commercial integration plan

1. Keep research outside production. The controlled English grammar can reject valid paraphrases, non-English questions, long inputs and chains exceeding three passages. It cannot authenticate text or recognize every indirect conflict. No claim of general contract interpretation follows from these tests.
2. In a separate authorized staging task, have the server supply one tenant's authorized passages, trusted originals and an access epoch that changes on revocation. The workspace adapter checks source bytes and epoch changes. Bare retrieve assumes upstream isolation. Test cross-tenant IDs, role loss and revision replacement against real hosting identity and D1.
3. Offer read-only evidence suggestions with revision, exact source and reason for abstention. Require human confirmation through the existing approval workflow. No automatic ledger writes, payment, grants or amendments. Verify accessibility and user comprehension on realistic permitted examples.
4. Before rollout, independently test complete answers and abstention, audit data retention, backup recovery and monitoring, and rehearse disabling the feature. Require explicit owner approval for any audience or deployment change.
