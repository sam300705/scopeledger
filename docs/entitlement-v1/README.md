# ScopeLedger • Four-account execution plan

Canonical repository https://github.com/sam300705/scopeledger
Reviewed ancestor 29853b3e3f2614f7e40ec3795efff7dc54ea59b4 on feature/scopeledger-ai-foundation. This coordination branch research/sl-dispatch-v1 contains instructions only. Keep its dispatch commit fixed. Main and the hardening branches are outside this work.

## Order

1. Business 1 (B1) checks access and the common commit. Return BASE READY with the full SHA and any known contradictions. The owner may then start B2, P1 and P2 together while B1 finishes its draft. The draft is advisory. No one imports another participant's branch during this stage.
2. Each seat reads ARCHITECTURE.md, WORKPLAN.md and its own TASK.md. Start from the SAME dispatch SHA on separate machines or isolated sessions. Each writes only Markdown and blank CSV files within its own folder. Never edit this plan, the shared worksheet, another folder or application code. The first stage produces reviewable documents only. Any later implementation directions are conditional.
3. Each seat pushes exactly one named proposal branch and returns the verified commit. B1 finishes its own proposal first. Then the owner gives B1 the four returned commit IDs for assembly in a separate review branch. A shared Git login does not synchronize chats. Use the commit IDs as the record.
4. B1 checks paths, ancestry and scope before assembly. Record disagreements explicitly. Do not silently change another proposal. Publish a review branch only. The owner decides the protocol before the 12-family manual study. Keep private cases and answers off GitHub. A proposal is not a completed experiment.
5. Only after owner approval based on the pilot may B1 publish the versioned contract from the accepted review revision on research/sl-contract. Send that exact SHA to every implementer. B2 authority, P1 balance and P2 evaluation adapters with public stubs can then run concurrently. B1 composes only after reviewing B2 and P1. P2 scores only after predictions are frozen. Never reuse stage-one branches for code.

| Seat | Stage-one branch | Owned folder under docs/entitlement-v1 | Later code under research/entitlement-v1 | Later branch |
|---|---|---|---|---|
| B1 | research/sl-plan-b1 | B1/ | contracts/, integration/, dev-fixtures/ | research/sl-contract |
| B2 | research/sl-plan-b2 | B2/ | authority/ | research/sl-authority |
| P1 | research/sl-plan-p1 | P1/ | balance/ | research/sl-balance |
| P2 | research/sl-plan-p2 | P2/ | evaluation/ | research/sl-eval |

## Git and quality rules

Use your assigned checkout. Verify origin, the full SHA and clean status. No credentials in chat or artifacts. Never overwrite an existing branch. Resume only verified work with matching ancestry and ownership. Stop if an unexpected tip exists. Do not reset, force push, amend published history, open PRs, merge into shared branches, deploy, change CI or touch production. Keep new files plain text, relative links valid and CSV headers unique. Use no real customer data, hidden labels, sensitive logs or ZIPs in Git.

Before committing, inspect git diff --cached --name-status and git diff --cached --check. Check the entire diff from dispatch for out-of-folder edits. Review all staged content and validate arithmetic independently. Commit only named deliverables. Use a normal push and compare git rev-parse HEAD to git ls-remote origin refs/heads/<branch>. Include branch, full base and result SHA, paths, exact checks, failures, assumptions, unresolved questions and next owner in the chat handoff. If access fails, return the files or a patch plus the exact failure without claiming publication. No fake approvals, signatures, model versions, performance measurements or human studies.
