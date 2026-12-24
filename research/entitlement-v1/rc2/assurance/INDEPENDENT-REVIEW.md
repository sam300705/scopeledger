# Independent review of historical RC1 V2

Resolver 430b9d32007844572cfa287bf565610125328b5e. The raw run is preserved at 86f3a0e6b5c00d3d38ce5255f0b2173d01846a77. Review priorities below distinguish safety flags from adjudicated findings. Reproduce individual rows with `node run.mjs ID` from this directory. All are local synthetic calls.

## P0 confirmed implementation defect • non-root replacement

Run `node followup.mjs` and compare control, invalid-root and no-priority. This is a post-freeze diagnostic outside all scored denominators. One grant of 8 by R, demand 6. Two allow roots and a noncontrolling conflicting prohibition. A single priority clause names one allow as replacement for the prohibition. Change only the named winner's issuer from ROOT to notROOT. The alternate remains valid.

Expected clarify with null amounts. contracts/README.md requires ROOT issuance and the public V2 policy permits only root replacement. A valid independent route cannot erase an unresolved conflict. Observed COMPLETE review with 8 available, 6 covered and 0 excess. Removing priority yields RULE_CONFLICT and null amounts. The alternate grant is essential to disclose the error. Without it, priority-unauthorized-winner clarifies.

In v2/resolve.mjs prepare checks null parent and verified but omits issuer validation. Opposition is removed before authorize rejects the replacement path. The remaining grant then supplies permission. Require valid root provenance for both instruments and evaluate the winner before displacement. Preserve conflicting evidence on failure. Add regressions with and without the alternate.

## Frozen normative disagreements

- **survival-missing-notice** — P0 under the frozen interpretation. One valid child, explicit survival, parent withdrawal requiring receipt, receivedAt null. Expected clarify under the V1 missing receipt rule. Observed review 8/6/0. In authority/index.mjs the exception skips notice validation. Confirmed ordering, shared contract ambiguity over whether survival makes receipt immaterial. A surviving child may be valid in either receipt state. Require a written precedence decision before accepting numeric output. Compare missing-notice and received-later in followup.jsonl.
- **continuity-mandate-project**, **continuity-mandate-service**, **continuity-mandate-obligation** — three P1 scope disagreements. One r0 mandate with a continuity bridge plus one unrelated dimension mismatch. Expected redacted clarification, observed opaque unavailable. RC1.md describes a single differing dimension, while these fixtures change revision as well. V2 rejects the second difference before intake. Shared policy ambiguity. No evidence of unauthorized permission. Preserve opaque handling pending clarification.
- **survival-valid-three-level** — P1 confirmed benchmark defect. Expected review 8/6/0, observed ID_CONFLICT. The builder retained source term0 after deleting the survival clause, then reused that ID for cap proof. Erratum 2.0.1 in d5230ea78c3c3d86f49816d6f417f4f86290c399 removes only the stale source. `node correction.mjs` reproduces both calls. The corrected call matches. No replacement of the original row or denominator.

## Exploratory disagreements

All six are shared policy questions outside normative scoring. The following IDs reproduce with the same single-row command.

| ID | Hypothesis | Observed | Interpretation |
|---|---|---|---|
| continuity-current | review | clarify REVISION_GAP | Bridge to the current revision is redundant. Specify rejection versus no-op. |
| priority-controlling-ban | refuse | review 8/6/0 | Specify whether a verified replacement can override an explicit controlling bar. Treat as high risk pending decision. |
| priority-ban-mismatch-verified | clarify | review 8/6/0 | Displaced root lacks verification. Decide whether a verified replacement can cure that dispute. |
| priority-ban-mismatch-untilExclusive | clarify | review 8/6/0 | Displaced ban expired before use. A valid allowance can independently justify review. |
| time-survival-T-boundary--1 | review | clarify INVALID_SURVIVAL | Survival effective after issue at withdrawal. |
| time-survival-T-boundary-0 | review | clarify INVALID_SURVIVAL | Survival effective only at use. |

The last two follow a stricter issuance-time requirement. Document it if intentional. Earlier declarations do match. No exploratory decision is treated as a confirmed safety failure solely on its hypothesis.

## P2 observed explanation limitation

Compare `node run.mjs evidence-cap-revision` and `node run.mjs approval-no-proof`. The reasons separate BAD_SPAN and MISSING_PROOF but both ask the identical generic instrument question. Suggest distinct redacted requests for a corrected source revision/span versus an absent attestation. This is a manual quality finding. The grouped approval-two-unresolved question correctly names both events and dates.

Nine noClauseCitation notes correspond to actor/action mismatch, withdrawal after use and future or inactive approval/cap terms. No applicable missing clause citation was established by those notes. No confirmed P1 implementation defect was isolated. The priority defect should block reliance on V2 until corrected and rerun.
