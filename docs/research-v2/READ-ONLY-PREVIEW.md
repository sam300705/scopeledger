# Phase 1 • Read-only revision preview

Base commit `a831e3d0f84fef588a49b9496475accf0c216daa`. This implements the first bounded task in [NEXT-ACCOUNT.md](NEXT-ACCOUNT.md). The example is a design assumption for review. It has no independent annotations or agency validation.

## Rehearse the two dates

As an owner or reviewer, open a change, choose **Analyze scope** and expand **Revision round preview**. Leave the evidence set on **This request** first. No reviewed event stream exists in the current application schema. The preview must say **Unknown**, even if the agreement contains a numerical cap. It can show relevant verified clauses from the pinned version. Review quantity and revision limits, exclusions, warranty and maintenance terms manually. A category match alone does not establish applicability or contractual precedence.

Choose **Fictional March example**. One consolidated feedback batch counts as one revision round for the fictional brochure project. The illustrative agreement grants five in March 2026. Four were consumed and one held. A signed amendment adds two effective March 1, recorded March 10. The client withdraws the hold on March 11. The example assumes complete records at each selected horizon. Use four additional rounds of demand.

| Effective through | Known through | Balance before request | Covered | Excess for review |
|---|---|---:|---:|---:|
| March 5 | March 5 | 0 | 0 | 4 |
| March 5 | March 10 | 2 | 2 | 2 |
| March 5 | March 11 | 2 | 2 | 2 |
| March 11 | March 11 | 3 | 3 | 1 |

A warranty defect is a separate review. Exclude it from round demand. Nothing here decides whether a defect is covered by warranty. Mixed or ambiguous units require a reviewer. The example introduces no database records and cannot change actual project evidence.

## Contract and boundaries

`POST /api/entitlements/preview?workspace=W&project=P&change=C` accepts only the following JSON fields. POST keeps demand and cutoffs out of query strings. Authorization is checked again for every call, including the fictional example. The response is noncacheable. There is no portal endpoint.

```json
{"mode":"example","effective":"2026-03-05T23:59:59.999Z","known":"2026-03-10T23:59:59.999Z","demand":4}
```

Use `request` for the actual request. UI dates mean end of UTC day. The API accepts canonical millisecond UTC instants. Baseline effective dates use the organization's current calendar zone. Historical time zone changes are not reconstructed. The pinned version must have been published by the knowledge cutoff and effective by the evaluation cutoff. If unavailable, do not fall forward to the latest version or show future text. Published clauses are checked against stored source ID, anchor and text. This does not independently verify extraction accuracy or legal interpretation.

The pure function accepts a trusted history, never a client-supplied balance. The review must assert completeness for the exact cutoff pair and identify any unresolved conflicts. Each visible event must match workspace, project, baseline, obligation, revision unit and period. Effective and recorded cutoffs are inclusive. Period end is exclusive. Event ordering in storage is immaterial. Exclude future evidence before calculating or displaying it.

- Allowance equals one grant plus signed amendments.
- Consumption and reservations are reduced only by linked reversals and releases. At most one correction per original event is accepted in this phase. Even a second partial correction requires review. Incorrect targets, scope, ordering and oversized corrections produce unknown.
- Balance is the nonnegative remainder after consumption and reservations. A pre-existing shortfall appears separately. Covered units are limited to the lesser of demand and balance. Excess is the rest of this request only.
- The grant both establishes a limit and supports inclusion. Consumption and holds support potential excess. Additions, reversals and releases challenge it. Each displayed event includes its source, anchor, effective date and recorded date. This is arithmetic attribution, not automated entailment.
- Unknown results carry null quantities and an explanation. The preview never generates a price, approval, reservation, payment, audit entry or data migration. The original manual workflow remains available without inference.

## Verification and next gate

The unchanged SQLite experiment at the planning commit reproduced 0/4 and 2/2 covered/excess. It accepted a one-unit reversal without a target, increasing coverage to three. The new calculation abstains. The historical experiment remains untouched for reproduction.

Run `pnpm exec tsx --test tests/entitlement-preview.test.ts` and `node --test tests/integration.cjs`. For browser verification run `CHROMIUM_PATH=/usr/bin/chromium node --test tests/contracts-browser.cjs` with Playwright available and a disposable portable server on localhost port 5173. This workflow creates fictional data, exercises both cutoffs and continues through ordinary review. Only the preview itself is read-only.

Before introducing persistence, reconcile the missing V2 results, confirm the counting and correction rules with reviewers, decide how to attest to complete evidence as of a historical cutoff, and collect permissioned evidence that the use case merits a ledger. No hosted database, live identity, human review, pilot or financial outcomes are claimed.
