# ScopeLedger Captain · RC7 closed, RC8 prepared

**Checkpoint 15 is complete. Hold RC7.** The [Captain audit](research/entitlement-v1/rc7/audit/README.md) supersedes all pending notices below. The audit commit is `0d794d20e7b4b8fd44a6a01f42868d2bc8552130`. Plus 2 published results at `f81747d22bf9d5ddb2a28ca6317ee532d8ef3076`. Both partner trees and the frozen candidate remain unchanged. The study is exposed.

## Next action at RC8 launch

Use **`a6e5662cc00275ef522c6e51c9481c23210ec5a9`** as the immutable common starting commit for all three branches. It is reachable from research/sl-rc7-lead. This handoff prepares RC8 without activating branches. Check remote refs first. Preserve existing branches and local edits, never reset or overwrite. When launch is authorized, create only missing assigned refs from the common pin. Verify each remote SHA. No main changes.

| Branch | Assignment |
|---|---|
| research/sl-rc8-lead | [Captain · 70%](research/entitlement-v1/rc8/CAPTAIN.md) |
| research/sl-rc8-p1 | [Plus 1 · 15%](research/entitlement-v1/rc8/dispatch/PLUS-1.md) |
| research/sl-rc8-p2 | [Plus 2 · 15%](research/entitlement-v1/rc8/dispatch/PLUS-2.md) |

Send each partner only its assignment, pin and [shared interface and gates](research/entitlement-v1/rc8/README.md). Keep Plus 2 blind. Do not forward this handover or any development results. The dispatch includes structural contract checks only. No RC8 candidate or blind results exist. All prior release restrictions remain in force.

---

## Archived RC7 handover before checkpoint 15

**Resume RC7 at checkpoint 15 of 15.** The next Captain owns the independent audit, release decision, research direction and product engineering. Keep Candidate 1 frozen. The release is on hold. Do not restart prior work.

Repository [sam300705/scopeledger](https://github.com/sam300705/scopeledger). Use the research lead branch for this work. The application on main and the commercial hardening branches have separate histories.

## State at handover

| Role or artifact | Git branch or location | Verified commit |
|---|---|---|
| Captain, checkpoints 1–14 and historical diagnostic | research/sl-rc7-lead before this documentation update | c3f689ce17b632aea13da76ae5cc3bb5182fc572 |
| Frozen RC7 Candidate 1 | Evaluate this exact object, regardless of the latest branch tip | 3be660726e9ae79e2b45736c39a08b23088c004a |
| Plus 1, completed and integrated unchanged | research/sl-rc7-p1 | 58a8cf9d37b197508c1074d4ba237e18695e1677 |
| Plus 2, latest visible tip still at common dispatch | research/sl-rc7-p2 | 0217958b920eb1fe74969a24bdc1c1bca05589b5 |
| RC6 final audit | research/sl-rc6-lead | 54d89b215172b4fdb29130c1d67910e20e6c7e55 |

Plus 2 was instructed to keep the benchmark local until both freezes. The remote tip does not establish local progress. No independent RC7 results were available at handover. If Plus 2 needs the candidate pin, send only `3be660726e9ae79e2b45736c39a08b23088c004a` before its benchmark freeze. Do not send development findings or this document to the blind evaluator before that freeze.

## First actions

From the existing repository root, check for work in progress and fetch the current lead. Preserve local edits and divergent commits. Switch and fast-forward only from a clean checkout.

```bash
git status -sb
git ls-remote origin 'refs/heads/research/sl-rc7-*'
git fetch --no-tags origin refs/heads/research/sl-rc7-lead:refs/remotes/origin/research/sl-rc7-lead
git switch research/sl-rc7-lead
git merge --ff-only origin/research/sl-rc7-lead
git merge-base --is-ancestor 3be660726e9ae79e2b45736c39a08b23088c004a HEAD
git diff --exit-code 58a8cf9d37b197508c1074d4ba237e18695e1677 HEAD -- research/entitlement-v1/rc7/evidence
```

If starting from a fresh checkout without a local lead branch, use `git switch --track origin/research/sl-rc7-lead` for the switch step. Check for a later audit before duplicating work. Report verified progress and any missing pins.

## Reading order

1. [RC7 scope, interfaces and acceptance criteria](research/entitlement-v1/rc7/README.md), [Captain queue](research/entitlement-v1/rc7/CAPTAIN.md), [checkpoint log](research/entitlement-v1/rc7/STATUS.md).
2. [Candidate reproduction and diagnostics](research/entitlement-v1/rc7/diagnostics/README.md), [typed contracts](research/entitlement-v1/rc7/contracts.d.ts), [Plus 1 assignment](research/entitlement-v1/rc7/dispatch/PLUS-1.md), [Plus 2 assignment](research/entitlement-v1/rc7/dispatch/PLUS-2.md).
3. [RC6 final audit](research/entitlement-v1/rc6/audit/README.md), [RC5 release review](research/entitlement-v1/rc5/release/REVIEW.md) and the [earlier research tree](research/entitlement-v1/). RC1–RC6 research milestones are complete. RC3 remains the comparison baseline. Historical holds still apply.
4. [Product documentation](README.md), [development brief](docs/BUILD_PROMPT.md), [buyer research](docs/RESEARCH.md) and [sales playbook](docs/SALES_PLAYBOOK.md).

## What the results establish

The previous Captain recorded 28 Captain and 18 partner tests passing, 128 public development cases and 160 matched partner pairs. Both public wording splits were exposed during iteration. They provide no blind accuracy estimate.

The frozen candidate replayed 2,880 previously exposed RC6 questions. Every request reached inspection. It returned a relevant citation for 174 of 2,160 answerable requests (8.06%), complete evidence for 0 of 720 linked requests and false hits on 0 of 720 unsupported requests. The shortlists included every required set because these pools fit within the 12-hit cap. The primary remaining gap is understanding unfamiliar wording and linking facts across documents. See [raw diagnostic counts](research/entitlement-v1/rc7/diagnostics/rc6.json).

## Checkpoint 15 checklist

- Check the Plus 2 ref again. If it remains at dispatch, obtain the local freeze status through the owner. Keep the hold in place. Do not reconstruct a replacement benchmark or infer completion.
- Once Plus 2 confirms its independent freeze and publishes results, fetch the precise ref. Record the protocol, benchmark and result SHAs. Verify ancestry from dispatch, changes confined to rc7/assurance, unchanged frozen inputs, labels, runner and scorer, and the order of candidate access. Record any contamination. Preserve partner files unchanged.
- Follow the candidate reproduction guide above. Use Linux x64, Node 24.22.3, Python Playwright and Chromium. The frozen release/manifest.json SHA-256 is `8d39996a0e25482370273b3d265825edb1d2d6c7e6ff0c33a63ef57a60ff375b`. Run bash verify.sh from research/entitlement-v1/rc7 in a full checkout. RC5 separately needs its pinned model and Python dependencies.
- Review the published Plus 2 verification scripts. Reproduce RC3, RC5, RC6 and RC7 twice each in fresh processes with identical cases. Compare raw runs and checksums. Verify source byte ranges, scope, ordering, duplicate hits, mutation, replay and trace agreement. Independently recount the frozen metrics with [the Captain scorer](research/entitlement-v1/rc7/release/score.mjs). Report unsupported returns, complete sets, family changes, language splits and paired uncertainty. Check pool size and other potential label cues.
- Score final retrieve hits only. Separate shortlist coverage, direct Plus 1 inspection on known sufficient sets, Captain-composed inspection and final results. The trace calls the composed inspector. The stage results can differ.
- Apply all [precommitted gates](research/entitlement-v1/rc7/README.md) without rounding. Require recall ≥90%, recall loss versus RC3 ≤2 percentage points, MRR ≥80%, complete multi-source support ≥80%, unsupported hits ≤5%, no serious family regressions and clean integrity. Missing evidence means hold. A pass permits further research review only.
- Integrate the verified assurance tree unchanged. Publish a separate final audit, reproduction commands, raw evidence references, limitations and decision. Update RC7 README and STATUS. Push only the lead branch and verify the remote SHA. Never change Candidate 1 or tune it on the blind study.

## RC8 and product direction

After closing RC7, assess whether the controlled grammar needs a fundamental redesign. Investigate semantic understanding, hybrid retrieval, multilingual generalization, exact source provenance, multi-document and temporal reasoning, contradiction detection, reliable abstention, performance and scalability. Use new development data and a separate independent holdout. Avoid adding narrow rules solely to pass exposed examples.

Plan 70% of engineering effort for Captain, 15% for Plus 1 and 15% for Plus 2. Publish separate assignments, branch ownership, interfaces, shared base and acceptance criteria. Keep Plus 2 blind until both freezes.

The commercial goal is to help service firms understand scope agreements, identify extra work, calculate entitlements, track amendments, preserve evidence and explain decisions. Keep research isolated from commercial production. A citation cannot authorize a grant, payment or contract change.

Proceed autonomously on reversible engineering work. Test each meaningful change, record actual failures and limitations, commit and push verified checkpoints, and verify remote hashes. Preserve prior releases and frozen evidence. Use synthetic data. Never expose credentials or customer data, force-push, merge to main or deploy without explicit authorization.
